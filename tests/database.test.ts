import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { make } from "../lib/model";
import { seed } from "../lib/seed";
test("migration, writes, RLS, hierarchy, isolation, revision conflicts and storage paths", async () => {
  const db = new PGlite();
  const a = crypto.randomUUID(),
    b = crypto.randomUUID();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
create schema auth;create schema storage; create table auth.mfa_factors(user_id uuid,status text);create function auth.jwt() returns jsonb language sql stable as $$select jsonb_build_object('aal',current_setting('app.aal',true))$$;create table auth.users(id uuid primary key);
insert into auth.users values ('${a}'),('${b}');
create function auth.uid() returns uuid language sql stable as $$select current_setting('app.user_id')::uuid$$;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(bucket_id text,name text);
alter table storage.objects enable row level security;
create function storage.foldername(text) returns text[] language sql as $$select string_to_array($1,'/')$$;
grant usage on schema storage,auth to authenticated;grant select on storage.objects to authenticated;
insert into storage.objects values ('evidence','${a}/a.txt'),('evidence','${b}/b.txt');`);
    await db.exec(
      readFileSync("supabase/migrations/202612290001_workspace.sql", "utf8"),
    );
    await db.exec(
      readFileSync("supabase/migrations/202612290002_assurance.sql", "utf8"),
    );
    const write = (owner: string, v: number, items: unknown[]) =>
      db.query("select public.commit_workspace($1,$2,$3)", [
        owner,
        v,
        JSON.stringify(items),
      ]);
    const rows = seed().rows;
    await write(a, 0, rows);
    await assert.rejects(write(a, 0, rows.slice(0, 1)));
    const c = make("Subtopic", "Child"),
      d = make("Subtopic", "Nested", { parent: c.id });
    await write(b, 0, [c, d]);
    await assert.rejects(write(b, 1, [{ ...c, parent: d.id }]));
    await assert.rejects(write(b, 1, [{ ...c, parent: rows[0].id }]));
    await write(b, 1, [{ ...d, status: "Completed" }]);
    await db.exec(`set role authenticated;set app.user_id='${b}';`);
    assert.equal((await db.query("select * from public.items")).rows.length, 2);
    assert.equal(
      (await db.query("select * from storage.objects")).rows.length,
      1,
    );
    assert.equal(
      (await db.query("select * from public.items where owner=$1", [a])).rows
        .length,
      0,
    );
    await assert.rejects(write(a, 1, [c]));
    await assert.rejects(db.exec("delete from public.items"));
    const state = await db.query<{
      doc: { revision: number; rows: unknown[] };
    }>("select public.read_workspace() doc");
    assert.equal(state.rows[0].doc.revision, 2);
    await db.exec(
      `reset role;insert into auth.mfa_factors values ('${b}','verified');set role authenticated;`,
    );
    assert.equal((await db.query("select * from public.items")).rows.length, 0);
    assert.equal(
      (await db.query("select * from storage.objects")).rows.length,
      0,
    );
    await db.exec("set app.aal='aal2'");
    assert.equal((await db.query("select * from public.items")).rows.length, 2);
    await db.exec("set role anon");
    await assert.rejects(db.exec("select public.read_workspace()"));
  } finally {
    await db.close();
  }
});
