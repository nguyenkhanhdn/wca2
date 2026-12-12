import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const db = new PGlite();
await db.exec(
  `create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz default now(),deleted_at timestamptz,banned_until timestamptz);create function auth.uid() returns uuid language sql as $$select current_setting('test.uid',true)::uuid$$;grant usage on schema auth to authenticated;create publication supabase_realtime;`,
);
for (const file of ['202612120001_ward_sync', '202612120002_support'])
  await db.exec(fs.readFileSync('supabase/migrations/' + file + '.sql', 'utf8'));
const uid = (n) => '00000000-0000-0000-0000-00000000000' + n;
const user = (n) => db.exec(`set role authenticated;set test.uid='${uid(n)}'`);
const rows = async (q) => (await db.query(q)).rows;
const list = () => rows('select * from wca_support_list()');
for (let i = 1; i <= 6; i++)
  await db.exec(`insert into auth.users(id,email) values('${uid(i)}','${i}@example.org')`);
await db.exec(`insert into wca_admins values('${uid(1)}')`);
await user(1);
for (const [i, g, d] of [
  [2, 'tdp-st-01', 'leader'],
  [3, 'tdp-st-01', 'digital'],
  [4, 'tdp-st-02', 'leader'],
  [5, '*', 'ward'],
]) {
  await rows(`select wca_support_assign('ward-sontra','${g}','${d}','${i}@example.org')`);
}
await rows("select wca_support_assign('ward-hue-thuanhoa','*','ward','6@example.org')");
await db.exec('set role anon');
const send = "select wca_support_send('ward-sontra','tdp-st-01','0900000001','Test','" + uid(9) + "')";
await assert.rejects(rows(send.replace('tdp-st-01', 'tdp-qn-01')));
await rows(send);
await rows(send);
await assert.rejects(list());
await assert.rejects(rows('select * from wca_support_events'));
for (const i of [1, 2, 3, 5]) {
  await user(i);
  assert.equal((await list()).length, 1);
  assert.equal((await list())[0].unread, true);
}
const act = (a, n = '') => rows(`select wca_support_act('${uid(9)}','${a}','${n}')`);
for (const i of [4, 6]) {
  await user(i);
  assert.equal((await list()).length, 0);
  await assert.rejects(act('working'));
  assert.equal((await rows("select * from wca_support_events where team='tdp-st-01'")).length, 0);
}
await user(2);
await assert.rejects(rows("select * from wca_support_staff('ward-sontra')"));
await act('working');
assert.equal((await list())[0].unread, false);
await user(3);
assert.equal((await list())[0].unread, true);
await assert.rejects(act('working'));
await assert.rejects(act('done'));
await act('done', 'Completed');
await user(5);
assert.equal((await list())[0].result, 'Completed');
assert.equal((await list())[0].history.length, 2);
await user(1);
await rows(`select wca_support_assign('ward-sontra','tdp-st-01','digital','','${uid(3)}')`);
await user(3);
assert.equal((await list()).length, 0);
await db.close();
console.log('Support isolation, routing, read state, assignment and processing OK');
