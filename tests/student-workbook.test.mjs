import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { normalizeWorkbookDate } from '../src/lib/studentWorkbook.mjs';

test('Excel serials and Croatian dates parse without losing the day', () => {
  assert.equal(normalizeWorkbookDate('42078', true), '2015-03-15');
  assert.equal(normalizeWorkbookDate('15.3.2015.', false), '2015-03-15');
  assert.equal(normalizeWorkbookDate('60', true), null);
  assert.equal(normalizeWorkbookDate('31.2.2015', false), null);
});

test('workbook uses active scoped registrations and imports missing values atomically', async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  const id = (n) => '10000000-0000-4000-8000-' + String(n).padStart(12, '0');
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create function auth.uid() returns uuid language sql as $$ select '${id(100)}'::uuid $$;
    create function public.is_ematica_school_admin(text) returns boolean language sql as $$ select $1='school' $$;
    create table schools(id text, name text, is_active boolean);
    create table programs(is_active boolean);
    create table ednevnik_sync_logs(status text);
    create table classes(id text,name text,school_id text,school_year_id int,is_active boolean,school_year text);
    create table school_years(id int, school_id text, label text, is_active boolean);
    create table registry_students(id uuid,first_name text,last_name text,date_of_birth date,gender text,ednevnik_student_id uuid);
    create table student_class_enrollments(class_id text,registry_student_id uuid,student_id uuid,status text);
    insert into schools values ('school','Škola'),('other','Druga škola');
    insert into school_years values (1,'school','2026',true),(2,'other','2026',true);
    insert into classes values ('1A','1.A','school',1,true,'2026'),('1B','1.B','other',2,true,'2026');
    insert into registry_students values ('${id(1)}','Test','A',null,null,'${id(101)}'),
      ('${id(2)}','Test','B','2014-06-01',null,null),('${id(3)}','Test','C',null,null,null);
    insert into student_class_enrollments values ('1A',null,'${id(101)}','ACTIVE'),('1A','${id(2)}',null,'ACTIVE'),('1B','${id(3)}',null,'ACTIVE');
    grant usage on schema auth to authenticated;
    grant select on all tables in schema public to authenticated;
    grant update on registry_students to authenticated;
  `);
  await db.exec(await readFile(new URL('../supabase/migrations/20261205000101_student_demographics_workbook.sql', import.meta.url), 'utf8'));
  await db.exec(await readFile(new URL('../supabase/migrations/20261206000100_all_classes_student_workbook.sql', import.meta.url), 'utf8'));
  await db.exec(await readFile(new URL('../supabase/migrations/20261206000101_optimize_registry_workbook_import.sql', import.meta.url), 'utf8'));
  await db.exec("alter table registry_students add column status text default 'ACTIVE'");
  await db.exec(await readFile(new URL('../supabase/migrations/20261206000102_limit_workbook_import_to_requested_students.sql', import.meta.url), 'utf8'));
  await db.exec(await readFile(new URL('../supabase/migrations/20261206000103_allow_workbook_birth_date_corrections.sql', import.meta.url), 'utf8'));
  assert.deepEqual((await db.query('select total_students_count::int as total, active_students_count::int as active, linked_to_ednevnik_count::int as linked from v_ematica_dashboard_stats')).rows, [{ total: 3, active: 3, linked: 1 }]);
  await db.exec('set role authenticated');
  assert.deepEqual((await db.query('select id from registry_workbook_classes()')).rows, [{ id: '1A' }]);
  assert.equal((await db.query("select * from registry_workbook_students('1A')")).rows.length, 2);
  await assert.rejects(db.query("select * from registry_workbook_students('1B')"), /Razred nije dostupan/);
  const input = (n) => ({ ucenik_id: id(n), datum_rodenja: '2015-03-15', spol: 'Ž' });
  const call = async (rows, preview) =>
    (await db.query("select import_registry_workbook('1A',$1,$2) as result", [rows,preview])).rows[0].result;
  const readGender = async () => (await db.query('select gender from registry_students where id=$1', [id(1)])).rows[0].gender;
  assert.deepEqual(await call([input(1)], true), { dates: 1, genders: 1 });
  assert.equal(await readGender(), null);
  await assert.rejects(call([input(1),input(2)], false), /drugačiji datum/);
  assert.equal(await readGender(), null);
  await assert.rejects(call([input(3)], false), /nije na popisu/);
  assert.deepEqual(await call([input(1)], false), { dates: 1, genders: 1 });
  assert.equal(await readGender(), 'Ž');
  assert.deepEqual(await call([input(1)], false), { dates: 0, genders: 0 });
  const correct = async (rows, preview, replaceBirthDates = true) =>
    (await db.query("select import_registry_workbook('1A',$1,$2,$3) as result", [rows,preview,replaceBirthDates])).rows[0].result;
  const readBirthDate = async () =>
    (await db.query('select date_of_birth::text from registry_students where id=$1', [id(2)])).rows[0].date_of_birth;
  await assert.rejects(correct([input(2)], false, false), /drugačiji datum/);
  await assert.rejects(correct([input(3)], false), /nije na popisu/);
  await assert.rejects(correct([{ ...input(1), spol: 'M' }], false), /drugačija oznaka/);
  assert.deepEqual(await correct([input(2)], true), { dates: 1, genders: 1 });
  assert.equal(await readBirthDate(), '2014-06-01');
  assert.deepEqual(await correct([input(2)], false), { dates: 1, genders: 1 });
  assert.equal(await readBirthDate(), '2015-03-15');
  assert.deepEqual(await correct([input(2)], false), { dates: 0, genders: 0 });
  assert.deepEqual(await correct([{ ...input(2), datum_rodenja: '' }], false), { dates: 0, genders: 0 });
  assert.equal(await readBirthDate(), '2015-03-15');
  await db.exec('reset role');
  await db.query("insert into classes values ('2A','2.A','school',1,true,'2026')");
  await db.query("insert into registry_students values ($1,'Test','D',null,null,null)", [id(4)]);
  await db.query("insert into student_class_enrollments values ('2A',$1,null,'ACTIVE'),('2A',$2,null,'ACTIVE')", [id(4),id(1)]);
  await db.exec('set role authenticated');
  const all = (await db.query('select ucenik_id from registry_workbook_students(null)')).rows.map((row) => row.ucenik_id);
  assert.deepEqual(all, [id(1),id(2),id(4)]);
  const allImport = async (rows, preview) =>
    (await db.query('select import_registry_workbook(null,$1,$2) as result', [rows,preview])).rows[0].result;
  await assert.rejects(allImport([input(3)], false), /nije na popisu/);
  assert.deepEqual(await allImport([input(4), input(1)], true), { dates: 1, genders: 1 });
  assert.deepEqual(await allImport([input(4), input(1)], false), { dates: 1, genders: 1 });
  assert.deepEqual(await allImport([input(4), input(1)], false), { dates: 0, genders: 0 });
  await db.exec('reset role');
  const batch = Array.from({ length: 240 }, (_, index) => input(1000 + index));
  await db.query(`insert into registry_students
    select ucenik_id::uuid,'Test',ucenik_id,null,null,null,'ACTIVE'
    from jsonb_to_recordset($1) as r(ucenik_id text)`, [batch]);
  await db.query(`insert into student_class_enrollments
    select '2A',ucenik_id::uuid,null,'ACTIVE'
    from jsonb_to_recordset($1) as r(ucenik_id text)`, [batch]);
  await db.exec('set role authenticated');
  assert.deepEqual(await allImport(batch, true), { dates: 240, genders: 240 });
  assert.deepEqual(await allImport(batch, false), { dates: 240, genders: 240 });
  assert.deepEqual(await allImport(batch, false), { dates: 0, genders: 0 });


});
