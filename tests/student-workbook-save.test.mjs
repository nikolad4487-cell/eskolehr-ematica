import assert from 'node:assert/strict';
import { test } from 'node:test';
import { saveStudentWorkbook } from '../src/lib/saveStudentWorkbook.mjs';

const timeout = Object.assign(new Error('canceling statement due to statement timeout'), { code: '57014' });
const empty = { processed: 0, dates: 0, genders: 0 };

test('240 rows are saved in smaller batches after a statement timeout', async () => {
  const rows = Array.from({ length: 240 }, (_, index) => index);
  const committed = [];
  const attempts = [];
  const result = await saveStudentWorkbook(rows, async (batch) => {
    attempts.push(batch.length);
    if (batch.length > 10) throw timeout;
    committed.push(...batch);
    return { dates: batch.length, genders: batch.length };
  }, empty, () => {});
  assert.deepEqual(attempts.slice(0, 3), [20, 10, 10]);
  assert.deepEqual(committed, rows);
  assert.deepEqual(result, { processed: 240, dates: 240, genders: 240 });
});

test('a stopped import resumes after the last committed batch', async () => {
  const rows = Array.from({ length: 35 }, (_, index) => index);
  let progress = empty;
  const report = (next) => { progress = next; };
  await assert.rejects(saveStudentWorkbook(rows, async (batch) => {
    if (batch[0] === 20) throw new Error('Zapis je izmijenjen.');
    return { dates: 20, genders: 0 };
  }, progress, report), /izmijenjen/);
  assert.equal(progress.processed, 20);
  await saveStudentWorkbook(rows, async (batch) => {
    assert.deepEqual(batch, rows.slice(20));
    return { dates: batch.length, genders: batch.length };
  }, progress, report);
  assert.deepEqual(progress, { processed: 35, dates: 35, genders: 15 });
});
