import React, { useState } from 'react';
import { readStudentWorkbook } from '../../lib/studentWorkbook.mjs';
import { downloadRows } from '../../lib/exportData.mjs';
import { supabase } from '../../lib/supabase';

export default function StudentWorkbook({ onSaved }) {
  const [classes, setClasses] = useState(null);
  const [classId, setClassId] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run(action) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function rpc(name, args) {
    const result = await supabase.rpc(name, args);
    if (result.error?.code === '57014' || /statement timeout/i.test(result.error?.message ?? '')) {
      throw new Error('Baza je prekinula radnju zbog isteka vremena. Podaci iz ovog zahtjeva nisu spremljeni.');
    }
    if (result.error) throw new Error(result.error.message);
    return result.data;
  }

  const allClasses = classId === 'all-classes';
  const targetClass = allClasses ? null : classId;
  const maxRows = allClasses ? 2000 : 200;

  async function download() {
    const rows = await rpc('registry_workbook_students', { class_id: targetClass });
    if (!rows.length || rows.length > maxRows) throw new Error(`Predložak mora imati od 1 do ${maxRows} aktivnih učenika povezanih s e-Maticom.`);
    const ordered = rows.map(({ ucenik_id, ime, prezime, datum_rodenja, spol }) => ({ ucenik_id, ime, prezime, datum_rodenja, spol }));
    const name = allClasses ? 'svi-razredi' : classes.find((item) => item.id === classId)?.name ?? 'razred';
    downloadRows(ordered, `ucenici-${name.replace(/[^\p{L}\p{N}.-]+/gu, '-')}.xlsx`, 'xlsx');
  }

  async function review() {
    if (!file) return;
    if (file.size > 1024 * 1024) throw new Error('Excel datoteka smije imati najviše 1 MB.');
    const rows = readStudentWorkbook(new Uint8Array(await file.arrayBuffer()), maxRows);
    const counts = await rpc('import_registry_workbook', { class_id: targetClass, rows, preview: true });
    setPreview({ rows, ...counts });
  }

  async function save() {
    const counts = await rpc('import_registry_workbook', { class_id: targetClass, rows: preview.rows, preview: false });
    setPreview(null);
    setFile(null);
    onSaved(`Upisani datumi rođenja: ${counts.dates}. Upisane oznake spola: ${counts.genders}.`);
  }

  return (
    <section>
      {error && <p role="alert" className="error-row">{error}</p>}
      {!classes ? (
        <button className="small-button" type="button" disabled={busy}
          onClick={() => void run(async () => setClasses(await rpc('registry_workbook_classes', {})))}>
          Excel unos podataka učenika
        </button>
      ) : (
        <>
          <h3>Excel unos podataka učenika</h3>
          <p>Preuzmite jedan ili sve razrede, popunite stupce datum_rodenja i spol (M ili Ž) pa vratite istu .xlsx datoteku. Prazne ćelije ostavljaju postojeću vrijednost.</p>
          <label>Razred <select value={classId} disabled={busy} onChange={(event) => {
            setClassId(event.target.value);
            setFile(null);
            setPreview(null);
            setError('');
          }}>
            <option value="">Odaberite razred</option>
            {!!classes.length && <option value="all-classes">Svi razredi</option>}
            {classes.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.school} · {item.school_year}</option>)}
          </select></label>
          {!classes.length && <p>Nema dostupnih aktivnih razreda.</p>}
          <button type="button" className="small-button" disabled={!classId || busy} onClick={() => void run(download)}>Preuzmi Excel</button>
          {classId && (preview ? (
            <div>
              <p>Za upis: datumi rođenja {preview.dates}, oznake spola {preview.genders}.</p>
              <div className="row-actions">
                <button type="button" className="small-button" disabled={busy} onClick={() => { setPreview(null); setFile(null); setError(''); }}>Natrag</button>
                <button type="button" className="primary" disabled={busy || !(preview.dates || preview.genders)} onClick={() => void run(save)}>Potvrdi unos</button>
              </div>
            </div>
          ) : (
            <form key={classId} className="inline-form" onSubmit={(event) => { event.preventDefault(); void run(review); }}>
              <label>Popunjeni Excel <input type="file" accept=".xlsx" required disabled={busy} onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
                setError('');
              }} /></label>
              <button type="submit" className="primary" disabled={busy || !file}>Provjeri Excel</button>
            </form>
          ))}
        </>
      )}
    </section>
  );
}
