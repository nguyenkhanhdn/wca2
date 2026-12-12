import {PGlite} from '@electric-sql/pglite';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const db=new PGlite();
await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$select current_setting('test.uid',true)::uuid$$;grant usage on schema auth to authenticated;create publication supabase_realtime;`);
await db.exec(fs.readFileSync('supabase/migrations/202612120001_ward_sync.sql','utf8'));
const uid='00000000-0000-0000-0000-000000000012'
await db.exec(`insert into auth.users values('${uid}');insert into wca_admins values('${uid}');set role anon;`)
const input={title:'Test',transcript:'private',locationLabel:'location',category:'rac',urgency:'uu_tien',routeTarget:'tdp_xu_ly',wardId:'ward-sontra',status:'da_hoan_thanh'};
const submit=report=>db.query('select wca_submit($1::jsonb) id',[JSON.stringify(report)]);
const id=(await submit(input)).rows[0].id;
const read=async table=>(await db.query('select * from '+table)).rows;
assert.equal((await read('wca_feed'))[0].status,'tdp_dang_xu_ly');
assert(!JSON.stringify(await read('wca_feed')).includes('private'));
await assert.rejects(read('wca_reports'));
await assert.rejects(submit({...input,title:{}}));
await assert.rejects(db.exec("insert into wca_groups values('g',null)"));
await db.exec('set role authenticated');
assert.equal((await read('wca_reports')).length,0);
await db.exec(`set test.uid='${uid}';insert into wca_groups values('g','{"id":"g","wardId":"ward-sontra","leaderPhone":"0900000001"}'); update wca_reports set status='da_hoan_thanh' where id='${id}'`);
assert.equal((await read('wca_reports'))[0].payload.statusLogs.length,2);
await db.exec('set role anon');
assert.equal((await read('wca_groups'))[0].payload.leaderPhone,'0900000001');
assert.equal((await read('wca_feed'))[0].status,'da_hoan_thanh');
await db.exec('set role authenticated;delete from wca_reports');
assert.equal((await read('wca_feed')).length,0);
console.log('database OK');await db.close()
