import { strFromU8, unzipSync } from 'fflate';

const columns = ['ucenik_id', 'ime', 'prezime', 'datum_rodenja', 'spol'];
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export function normalizeWorkbookDate(raw, numeric, date1904 = false) {
  if (!raw) return '';
  let date = raw;
  if (numeric && /^\d+$/.test(raw)) {
    const days = Number(raw);
    if (!Number.isSafeInteger(days) || days < 1 || days > 100000 || (!date1904 && days === 60)) return null;
    const base = date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, days < 60 ? 31 : 30);
    date = new Date(base + days * 86400000).toISOString().slice(0, 10);
  } else {
    const parts = /^(\d{1,2})\.(\d{1,2})\.(\d{4})\.?$/.exec(raw);
    if (parts) date = [parts[3], parts[2].padStart(2, '0'), parts[1].padStart(2, '0')].join('-');
  }
  const parsed = new Date(date);
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date ? date : null;
}

export function readStudentWorkbook(bytes, maxRows = 200) {
  const members = new Set(['xl/workbook.xml', 'xl/worksheets/sheet1.xml', 'xl/sharedStrings.xml']);
  const files = unzipSync(bytes, { filter: (entry) => {
    if (!members.has(entry.name)) return false;
    if (entry.originalSize > 4 * 1024 * 1024) throw new Error('Excel datoteka je prevelika.');
    return true;
  } });
  const parser = new DOMParser();
  const elements = (node, tag) => Array.from(node.getElementsByTagNameNS('*', tag));
  function xml(name) {
    if (!files[name]) return null;
    const doc = parser.parseFromString(strFromU8(files[name]), 'application/xml');
    if (elements(doc, 'parsererror').length || doc.doctype) throw new Error('Excel datoteka nije valjana.');
    return doc;
  }
  const book = xml('xl/workbook.xml');
  const sheet = xml('xl/worksheets/sheet1.xml');
  if (!book || !sheet || elements(book, 'sheet').length !== 1)
    throw new Error('Upotrijebite list Evidencija iz preuzetog predloška.');
  const date1904 = ['1', 'true'].includes(elements(book, 'workbookPr')[0]?.getAttribute('date1904'));
  const strings = xml('xl/sharedStrings.xml');
  const readText = (node) => elements(node, 't').map((part) => part.textContent).join('');
  const shared = strings ? elements(strings, 'si').map(readText) : [];
  const [header, ...data] = elements(sheet, 'row');

  function cellValues(row) {
    return Object.fromEntries(elements(row, 'c').map((cell) => {
      const col = cell.getAttribute('r')?.match(/^[A-Z]+/)?.[0];
      const type = cell.getAttribute('t');
      const value = elements(cell, 'v')[0]?.textContent ?? '';
      if (elements(cell, 'f').length) throw new Error('U predlošku se ne mogu koristiti formule.');
      const text = type === 'inlineStr' ? readText(cell) : type === 's' ? shared[Number(value)] ?? '' : value;
      return [col, { text: text.trim(), numeric: type === null || type === 'n' }];
    }));
  }

  if (!header) throw new Error('Excel predložak je prazan.');
  const keys = ['A', 'B', 'C', 'D', 'E'];
  const heading = cellValues(header);
  if (!keys.every((key, index) => heading[key]?.text === columns[index]))
    throw new Error('Zaglavlje je promijenjeno. Preuzmite novi predložak.');
  const seen = new Set();
  const rows = [];
  for (const row of data) {
    const cells = cellValues(row);
    if (!keys.some((key) => cells[key]?.text)) continue;
    const rowNumber = row.getAttribute('r');
    const id = cells.A?.text.toLowerCase();
    if (!id || !uuid.test(id) || seen.has(id)) throw new Error(`Redak ${rowNumber}: ID učenika nedostaje, izmijenjen je ili se ponavlja.`);
    seen.add(id);
    const date = normalizeWorkbookDate(cells.D?.text, cells.D?.numeric, date1904);
    if (date === null) throw new Error(`Redak ${rowNumber}: datum rođenja nije valjan.`);
    const gender = cells.E?.text.toUpperCase() ?? '';
    if (gender && gender !== 'M' && gender !== 'Ž') throw new Error(`Redak ${rowNumber}: spol mora biti M ili Ž.`);
    rows.push({ ucenik_id: id, datum_rodenja: date, spol: gender });
  }
  if (!rows.length || rows.length > maxRows) throw new Error(`Predložak mora sadržavati od 1 do ${maxRows} učenika.`);
  return rows;
}
