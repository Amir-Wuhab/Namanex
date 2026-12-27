// Checks the database access rules against the real migration. Run with: npm test
import test, { before } from "node:test";
import assert from "node:assert/strict";
import { createDatabase, asUser } from "./backend.mjs";

let db, admin, a, b, cohort;
const as = (u, sql, v) => asUser(db, u && { sub: u }, (tx) => tx.query(sql, v)).then((r) => r.rows);
const denied = (p, re = /permission denied|row-level security|Only an admin/) => assert.rejects(p, (e) => re.test(e.message) || assert.fail(e.message));
const full = `group_type='university', background='x', motivation='x', availability='x', internet_access='reliable', consent=true`;
async function user(email) {
  return (await db.query("insert into auth.users (email) values ($1) returning id", [email])).rows[0].id;
}
async function apply(u) {
  const [{ id }] = await as(u, "insert into applications (user_id, cohort_id) values ($1,$2) returning id", [u, cohort]);
  await as(u, `update applications set ${full}, status='submitted' where id=$1`, [id]);
  return id;
}
before(async () => {
  db = await createDatabase();
  [admin, a, b] = [await user("admin@x.test"), await user("a@x.test"), await user("b@x.test")];
  await db.query("update profiles set role='admin' where id=$1", [admin]);
  cohort = (await db.query("select id from cohorts")).rows[0].id;
});

test("visitors see only public content", async () => {
  assert.equal((await as(null, "select * from open_cohort")).length, 1);
  assert.ok((await as(null, "select * from faqs")).length >= 6);
  for (const t of ["profiles", "applications", "payments", "payment_details", "enquiries", "activity_log", "application_overview", "fee_waivers", "application_notes"])
    await denied(as(null, `select * from ${t}`));
  await as(null, "insert into enquiries (kind,name,email,message) values ('contact','V','v@x.test','hi')");
  await denied(as(null, "insert into faqs (question,answer) values ('q','a')"));
});

test("members cannot raise their own role or decide applications", async () => {
  await denied(as(a, "update profiles set role='admin' where id=$1", [a]));
  await denied(as(a, "select set_role($1,'admin')", [a]));
  await denied(as(a, "update cohorts set capacity=99 returning id").then((r) => { if (!r.length) throw new Error("row-level security"); }));
  assert.equal((await as(a, "select * from profiles")).length, 1);
  assert.equal((await as(a, "select * from enquiries")).length, 0);
});

test("application flow, privacy and fees", async () => {
  const [{ id: draft }] = await as(a, "insert into applications (user_id, cohort_id) values ($1,$2) returning id", [a, cohort]);
  assert.equal((await as(admin, "select * from applications")).length, 0, "admins do not see drafts");
  await assert.rejects(as(a, "update applications set status='submitted' where id=$1", [draft]), /Complete every required/);
  await denied(as(a, "update applications set status='accepted' where id=$1", [draft]));
  await denied(as(b, "insert into applications (user_id, cohort_id) values ($1,$2)", [a, cohort]));
  await as(a, `update applications set ${full}, status='submitted' where id=$1`, [draft]);
  assert.equal((await as(a, "update applications set idea='late' where id=$1 returning id", [draft])).length, 0, "locked after submit");
  assert.equal((await as(b, "select * from application_overview")).length, 0);
  assert.equal((await as(admin, "select * from application_overview")).length, 1);

  await denied(as(a, "select decide_application($1,'accepted')", [draft]));
  const pay = "insert into payments (application_id, amount_etb, receipt_path) values ($1, 1000, $2) returning id";
  await denied(as(a, pay, [draft, `${a}/1.png`]));
  await db.query("insert into payment_details (cohort_id, account_number) values ($1,'123')", [cohort]);
  assert.equal((await as(a, "select * from payment_details")).length, 0);
  await as(admin, "select decide_application($1,'accepted')", [draft]);
  assert.equal((await as(a, "select * from payment_details")).length, 1);
  assert.equal((await as(b, "select * from payment_details")).length, 0);
  await denied(as(a, pay, [draft, `${b}/1.png`]));
  await denied(as(b, pay, [draft, `${b}/1.png`]));
  const [{ id: p }] = await as(a, pay, [draft, `${a}/1.png`]);
  await denied(as(a, "update payments set status='confirmed' where id=$1", [p]));
  await denied(as(a, "select review_payment($1,'confirmed')", [p]));
  await as(admin, "select review_payment($1,'confirmed')", [p]);
  assert.equal((await as(a, "select paid_etb from application_overview"))[0].paid_etb, 1000);
  await denied(as(a, "select set_waiver($1,true)", [draft]));
  await as(admin, "select set_waiver($1,true,'ok')", [draft]);
  assert.equal((await as(a, "select fee_waived from application_overview"))[0].fee_waived, true);
  await as(admin, "insert into application_notes (application_id, body) values ($1,'private')", [draft]);
  assert.equal((await as(a, "select * from application_notes")).length, 0);
});

test("receipts are private to their owner and admins", async () => {
  const put = "insert into storage.objects (bucket_id,name) values ('receipts',$1)";
  await as(a, put, [`${a}/1.png`]);
  await denied(as(b, put, [`${a}/2.png`]));
  assert.equal((await as(b, "select * from storage.objects")).length, 0);
  assert.equal((await as(admin, "select * from storage.objects")).length, 1);
});

test("cohort limits hold", async () => {
  await db.query("update cohorts set capacity=1");
  const id = await apply(b);
  await assert.rejects(as(admin, "select decide_application($1,'accepted')", [id]), /cohort is full/);
  await as(admin, "select decide_application($1,'waitlisted')", [id]);
  await as(admin, "update cohorts set status='closed'");
  const c = await user("c@x.test");
  await assert.rejects(as(c, "insert into applications (user_id, cohort_id) values ($1,$2)", [c, cohort]), /closed/);
  await as(admin, "update cohorts set status='open', apply_by='2020-01-01'");
  await assert.rejects(as(c, "insert into applications (user_id, cohort_id) values ($1,$2)", [c, cohort]), /closed/);
  assert.equal((await as(null, "select * from open_cohort")).length, 0);
});

test("stories need consent, and one admin must remain", async () => {
  await assert.rejects(as(admin, "insert into stories (name, published) values ('G', true)"), /story_needs_consent/);
  await assert.rejects(as(admin, "select set_role($1,'member')", [admin]), /at least one admin/);
  await as(admin, "select set_role($1,'admin')", [a]);
  assert.ok((await as(admin, "select * from activity_log")).length > 3);
});
