import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const db = new PGlite();
await db.exec(
  `create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz default now(),deleted_at timestamptz,banned_until timestamptz);create function auth.uid() returns uuid language sql as $$select current_setting('test.uid',true)::uuid$$;grant usage on schema auth to authenticated;create publication supabase_realtime;`,
);
for (const file of [
  '202612120001_ward_sync',
  '202612120002_support',
  '202612130003_sos',
  '202612130004_sontra_directory',
])
  await db.exec(
    fs.readFileSync('supabase/migrations/' + file + '.sql', 'utf8'),
  );
const uid = (n) => '00000000-0000-0000-0000-00000000000' + n;
const user = (n) => db.exec(`set role authenticated;set test.uid='${uid(n)}'`);
const rows = async (q) => (await db.query(q)).rows;
const list = () => rows('select * from wca_support_list()');
for (let i = 1; i <= 6; i++)
  await db.exec(
    `insert into auth.users(id,email) values('${uid(i)}','${i}@example.org')`,
  );
await db.exec(`insert into wca_admins values('${uid(1)}')`);
await user(1);
const inbox = async () =>
  (await rows('select wca_sos_list() c')).map((r) => r.c);
await db.exec(`select wca_support_assign('ward-sontra','*','ward','2@example.org');
select wca_support_assign('ward-sontra','st26-01','leader','3@example.org');
select wca_support_assign('ward-sontra','st26-02','leader','4@example.org');
select wca_support_assign('ward-sontra','st26-01','digital','5@example.org');
select wca_support_assign('ward-hue-thuanhoa','*','ward','6@example.org');
select wca_sos_zone('ward-sontra','st26-01','[[108,16],[109,16],[109,17],[108,17],[108,16]]');
set role anon;`);
const send = async (data) =>
  (
    await db.query("select wca_sos_send('ward-sontra','y_te',$1) code", [
      JSON.stringify(data),
    ])
  ).rows[0].code;
const receipt = await send({
  lat: 16.5,
  lng: 108.5,
  accuracy: 10,
  name: 'private',
});
await send({ lat: 16.00001, lng: 108.5, accuracy: 10 });
await send({});
await assert.rejects(inbox());
await assert.rejects(db.query("select wca_sos_send('unknown','y_te','{}')"));
assert(
  !JSON.stringify(await rows(`select wca_sos_track('${receipt}')`)).includes(
    'private',
  ),
);
for (const n of [1, 4, 5, 6]) {
  await user(n);
  assert.equal((await inbox()).length, 0);
}
await user(3);
assert.equal((await rows('select * from wca_sos_signal')).length, 1);
assert.equal((await inbox()).length, 1);
const id = (await inbox())[0].id;
const act = (i, op, w = 'ward-sontra', g = 'st26-02') =>
  db.query("select wca_sos_act($1,$2,$3,'note',$4,$5)", [id, i, op, w, g]);
await act(0, 'accept');
await assert.rejects(act(1, 'transfer'));
await user(2);
assert.equal((await inbox()).length, 3);
await act(1, 'transfer');
await user(3);
assert.equal((await inbox()).length, 0);
await user(4);
assert.equal((await inbox()).length, 1);
await user(2);
await act(2, 'transfer', 'ward-hue-thuanhoa', null);
assert.equal((await inbox()).length, 2);
await user(6);
await act(3, 'accept');
await act(4, 'dispatch');
await act(5, 'arrive');
await act(6, 'finish');
assert.equal((await inbox())[0].stage, 'done');
console.log('SOS OK');
await db.exec('set role anon');
const groups=await rows("select id,payload from wca_groups where id like 'st26-%' order by id");
assert.equal(new Set(groups.map(g=>g.payload.name)).size,41);
if(process.env.SONTRA_FIXTURE)fs.writeFileSync(process.env.SONTRA_FIXTURE,JSON.stringify(groups));
await assert.rejects(send({homeTeam:'tdp-st-01'}));
await send({homeTeam:'st26-02',lat:16.5,lng:108.5,accuracy:10});
await user(3);assert.equal((await inbox()).length,0);
await user(4);
const declared=(await inbox())[0];
assert.equal(declared.team,'st26-02');
assert.equal(declared.info.basis,'declared');
assert.equal(declared.info.lat,16.5);
await user(2);
assert((await inbox()).some(c=>c.id===declared.id));
console.log('41 teams and residence routing OK');
