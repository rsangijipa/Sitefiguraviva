// Somente PostgreSQL em memória (PGlite). Valida inscrições, cobranças e permissões.
// Uso: node supabase/tests/signups-finance-pglite.mjs [caminho do módulo pglite]
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const modulePath = process.argv[2]
  ? pathToFileURL(process.argv[2]).href
  : new URL(
      "../../.next-v2-tools/node_modules/@electric-sql/pglite/dist/index.js",
      import.meta.url,
    ).href;
const { PGlite } = await import(modulePath);
const read = (file) =>
  readFileSync(new URL(`../migrations/${file}`, import.meta.url), "utf8");
const admin = "00000000-0000-4000-8000-000000000001";
const student = "00000000-0000-4000-8000-000000000002";
const db = new PGlite();
let checks = 0;
const rows = async (sql, args) => (await db.query(sql, args)).rows;
const fails = async (promise, pattern) => {
  await assert.rejects(promise, pattern);
  checks++;
};
const same = (actual, expected) => {
  assert.deepEqual(actual, expected);
  checks++;
};
const submit = (course, name = "Ana Souza", phone = "+5569999998888") =>
  db.query("select public.submit_course_signup($1,$2,$3,'','','','')", [
    course,
    name,
    phone,
  ]);
const parts = (...amounts) =>
  JSON.stringify(
    amounts.map((amountCents, i) => ({
      amountCents,
      dueDate: `2027-0${i + 1}-10`,
    })),
  );
const confirm = (actor, id, total, items) =>
  db.query("select public.confirm_course_signup($1,$2,$3,$4::jsonb) as n", [
    actor,
    id,
    total,
    items,
  ]);
const charge = (actor, id, command, extra = [null, null, null, null]) =>
  db.query("select public.set_finance_charge($1,$2,$3,$4,$5,$6,$7)", [
    actor,
    id,
    command,
    ...extra,
  ]);
const status = (actor, id, value) =>
  db.query("select public.set_course_signup_status($1,$2,$3)", [
    actor,
    id,
    value,
  ]);

try {
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create type public.course_status as enum ('draft','open','closed','archived');
    create table public.profiles(id uuid primary key, role text not null, is_active boolean not null);
    create table public.courses(id text primary key, title text, description text, cover_image_url text, image_url text,
      is_published boolean not null default false, status public.course_status not null default 'draft', content_revision integer not null default 1,
      pix_price_cents integer, total_price_cents integer, updated_at timestamptz);
    alter default privileges in schema public grant all on tables to anon, authenticated;
    grant usage on schema public to anon, authenticated, service_role;
    grant select, update on public.courses, public.profiles to service_role;
    create function public.set_course_commercial_state(p_actor uuid,p_course text,p_command text) returns jsonb language sql as 'select null::jsonb';
    revoke all on function public.set_course_commercial_state(uuid,text,text) from public;
    grant execute on function public.set_course_commercial_state(uuid,text,text) to service_role;`);
  await db.exec(read("20261223000830_signups_finance_messages.sql"));
  await db.exec(read("20261223020000_signup_custom_fields.sql"));
  await db.query(
    "insert into public.profiles values ($1,'admin',true),($2,'student',true)",
    [admin, student],
  );
  await db.exec(`insert into public.courses(id,title,description,cover_image_url,is_published,status,total_price_cents) values
    ('aberto','Formação','d','c',true,'open',60000),('fechado','Outro','d','c',true,'closed',null),('oculto','X','d','c',false,'open',100)`);

  // Tudo abaixo roda com o papel que o servidor usa.
  await db.exec("set role service_role");
  await submit("aberto");
  await submit("aberto", "ana souza");
  same(
    (await rows("select count(*)::int n from public.course_signups"))[0].n,
    1,
  );
  await submit("aberto", "Bruno Lima");
  await db.query(
    "select public.submit_course_signup($1,$2,$3,'','','','',$4)",
    [
      "aberto",
      "Carla Reis",
      "+5569999990000",
      JSON.stringify([{ label: "CPF", value: "1" }]),
    ],
  );
  same(
    (
      await db.query(
        "select answers from public.course_signups where full_name='Carla Reis'",
      )
    ).rows[0].answers,
    [{ label: "CPF", value: "1" }],
  );
  await db.query(
    "delete from public.course_signups where full_name='Carla Reis'",
  );
  same(
    (await rows("select count(*)::int n from public.course_signups"))[0].n,
    2,
  );
  await fails(submit("fechado"), /Enrollment closed/);
  await fails(submit("oculto"), /Enrollment closed/);
  await fails(
    submit("aberto", "Ana Souza", "69999998888"),
    /violates check constraint/,
  );

  const [ana, bruno] = await rows(
    "select id from public.course_signups order by full_name",
  );
  await fails(
    confirm(student, ana.id, 60000, parts(60000)),
    /Administrator required/,
  );
  await fails(
    confirm(admin, ana.id, 60000, parts(30000, 29999)),
    /do not match total/,
  );
  same(
    (
      await rows("select status from public.course_signups where id=$1", [
        ana.id,
      ])
    )[0].status,
    "nova",
  );
  same((await confirm(admin, ana.id, 60000, parts(30000, 30000))).rows[0].n, 2);
  await fails(confirm(admin, ana.id, 60000, parts(60000)), /already decided/);
  await fails(status(admin, ana.id, "nova"), /already decided/);
  same((await confirm(admin, bruno.id, 0, "[]")).rows[0].n, 0);

  const list = await rows(
    "select id, installment_number n, installment_count c, amount_cents a, due_date::text d from public.finance_charges order by installment_number",
  );
  same(
    list.map(({ n, c, a, d }) => [n, c, a, d]),
    [
      [1, 2, 30000, "2027-01-10"],
      [2, 2, 30000, "2027-02-10"],
    ],
  );
  await fails(
    charge(student, list[0].id, "pay", ["2027-01-09", "Pix", null, null]),
    /Administrator required/,
  );
  await fails(charge(admin, list[0].id, "pay"), /Payment date required/);
  await charge(admin, list[0].id, "pay", ["2027-01-09", "Pix", null, null]);
  await fails(
    charge(admin, list[0].id, "pay", ["2027-01-09", "Pix", null, null]),
    /Charge changed/,
  );
  await fails(charge(admin, list[0].id, "cancel"), /Charge changed/);
  await charge(admin, list[1].id, "edit", [null, null, 25000, "2027-02-20"]);
  same(
    (
      await rows(
        "select amount_cents a, due_date::text d from public.finance_charges where id=$1",
        [list[1].id],
      )
    )[0],
    { a: 25000, d: "2027-02-20" },
  );

  // Cancelar a inscrição preserva o que foi pago e cancela só o que está aberto.
  await fails(
    db.query("select public.delete_course_signup($1,$2)", [admin, ana.id]),
    /has payments/,
  );
  await status(admin, ana.id, "cancelada");
  same(
    (
      await rows(
        "select status from public.finance_charges order by installment_number",
      )
    ).map((r) => r.status),
    ["paga", "cancelada"],
  );
  await charge(admin, list[0].id, "undo");
  same(
    (
      await rows(
        "select status, paid_on from public.finance_charges where id=$1",
        [list[0].id],
      )
    )[0],
    { status: "pendente", paid_on: null },
  );
  await submit("aberto"); // depois de cancelada, a pessoa pode se inscrever de novo
  same(
    (
      await rows(
        "select count(*)::int n from public.course_signups where lower(full_name)='ana souza'",
      )
    )[0].n,
    2,
  );
  await db.query("select public.delete_course_signup($1,$2)", [admin, ana.id]);
  same(
    (await rows("select count(*)::int n from public.finance_charges"))[0].n,
    0,
  );

  // Abrir inscrições exige um valor, mas não mais o Pix.
  const open = (id) =>
    db.query("select public.set_course_commercial_state($1,$2,'open') as r", [
      admin,
      id,
    ]);
  await fails(open("fechado"), /Course price required/);
  await db.exec(
    "update public.courses set total_price_cents=100 where id='fechado'",
  );
  same((await open("fechado")).rows[0].r.status, "open");

  same(
    (await rows("select count(*)::int n from public.message_templates"))[0].n,
    4,
  );
  await fails(
    db.query(
      "insert into public.message_templates(kind,title,body) values ('atraso','x','y')",
    ),
    /duplicate key/,
  );

  // Visitantes e contas comuns não leem nem gravam nada diretamente.
  for (const role of ["anon", "authenticated"]) {
    await db.exec(`reset role; set role ${role}`);
    for (const table of [
      "course_signups",
      "finance_charges",
      "finance_expenses",
      "message_templates",
      "message_log",
    ])
      await fails(
        db.query(`select * from public.${table}`),
        /permission denied/,
      );
    await fails(submit("aberto"), /permission denied/);
    await fails(open("aberto"), /permission denied/);
  }
  console.log(
    JSON.stringify({ engine: "PGlite em memória", checks, passed: true }),
  );
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await db.close();
}
