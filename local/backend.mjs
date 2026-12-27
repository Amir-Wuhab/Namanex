// A small stand-in for Supabase, for local development and tests only.
// It runs the real migrations on an in-memory Postgres (PGlite) and enforces the same access rules.
// Never deploy this. It supports only the Supabase calls this website makes.
import { createServer } from "node:http";
import { createHash, createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const SECRET = randomBytes(32).toString("hex");
const root = new URL("..", import.meta.url);
const ident = (s) => {
  if (!/^[a-z_][a-z0-9_]*$/.test(s)) throw httpError(400, `Bad name: ${s}`);
  return `"${s}"`;
};
const httpError = (status, message, code) => Object.assign(new Error(message), { status, code });
const b64 = (v) => Buffer.from(v).toString("base64url");
const hash = (pw, salt = randomBytes(16).toString("hex")) => `${salt}:${scryptSync(pw, salt, 32).toString("hex")}`;
const checkHash = (pw, stored) => {
  const [salt, h] = stored.split(":");
  return timingSafeEqual(Buffer.from(h, "hex"), scryptSync(pw, salt, 32));
};
function sign(claims) {
  const body = `${b64(JSON.stringify({ alg: "HS256", typ: "JWT" }))}.${b64(JSON.stringify(claims))}`;
  return `${body}.${createHmac("sha256", SECRET).update(body).digest("base64url")}`;
}
function verify(token) {
  const [h, p, s] = (token ?? "").split(".");
  if (!s || createHmac("sha256", SECRET).update(`${h}.${p}`).digest("base64url") !== s) return null;
  const claims = JSON.parse(Buffer.from(p, "base64url"));
  return claims.exp > Date.now() / 1000 ? claims : null;
}

export async function createDatabase({ seed = false } = {}) {
  const db = new PGlite({ parsers: { 1082: (v) => v } }); // dates stay "2027-01-31", as Supabase sends them
  await db.exec(readFileSync(new URL("local/supabase-stub.sql", root), "utf8"));
  const dir = new URL("supabase/migrations/", root);
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(new URL(f, dir), "utf8"));
  if (seed) {
    // Test accounts for this computer only. The password is the same for all of them.
    const pw = hash("namanex-local");
    for (const [email, name, role] of [
      ["admin@namanex.test", "Local Admin", "admin"],
      ["trainer@namanex.test", "Local Trainer", "trainer"],
      ["student@namanex.test", "Local Student", "member"],
    ]) {
      const { rows } = await db.query(
        "insert into auth.users (email, password_hash, raw_user_meta_data, email_confirmed_at) values ($1,$2,$3,now()) returning id",
        [email, pw, JSON.stringify({ full_name: name })]);
      await db.query("update public.profiles set role=$1 where id=$2", [role, rows[0].id]);
    }
  }
  return db;
}

/** Run work as a signed-in user (or anonymously when claims is null), with row-level security on. */
export function asUser(db, claims, work) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(claims ?? {})]);
    await tx.exec(`set local role ${claims ? "authenticated" : "anon"}`);
    return work(tx);
  });
}

export async function startBackend({ port = 54321, seed = true } = {}) {
  const db = await createDatabase({ seed });
  const refresh = new Map(), oneTime = new Map(), outbox = [];

  const publicUser = (u) => ({
    id: u.id, aud: "authenticated", role: "authenticated", email: u.email, email_confirmed_at: u.email_confirmed_at,
    user_metadata: u.raw_user_meta_data, app_metadata: { provider: "email" }, identities: [{ id: u.id, provider: "email" }], created_at: u.created_at,
  });
  const userBy = async (col, v) => (await db.query(`select * from auth.users where ${col}=$1`, [v])).rows[0];
  const session = (u) => {
    const now = Math.floor(Date.now() / 1000), rt = randomUUID();
    refresh.set(rt, u.id);
    return { access_token: sign({ sub: u.id, email: u.email, role: "authenticated", aud: "authenticated", iat: now, exp: now + 3600, session_id: randomUUID() }),
      token_type: "bearer", expires_in: 3600, expires_at: now + 3600, refresh_token: rt, user: publicUser(u) };
  };
  const mail = (u, type, body, redirectTo) => {
    const token_hash = randomUUID(), code = randomUUID();
    const entry = { userId: u.id, type, challenge: body.code_challenge };
    oneTime.set(token_hash, entry); oneTime.set(code, entry);
    const url = new URL(redirectTo || "http://localhost:3000/auth/confirm");
    url.searchParams.set("code", code);
    outbox.push({ to: u.email, type, token_hash, code, link: url.href });
    console.log(`[local mail] ${type} for ${u.email}: ${url.href}`);
  };
  const redeem = async (key) => {
    const t = oneTime.get(key);
    if (!t) throw httpError(403, "Email link is invalid or has expired", "otp_expired");
    oneTime.delete(key);
    return { t, u: (await db.query("update auth.users set email_confirmed_at=coalesce(email_confirmed_at, now()) where id=$1 returning *", [t.userId])).rows[0] };
  };

  async function auth(path, method, body, claims, q) {
    if (path === "signup") {
      if ((body.password ?? "").length < 8) throw httpError(422, "Password is too short", "weak_password");
      let u = await userBy("email", body.email.toLowerCase());
      if (u) return { ...publicUser(u), id: randomUUID(), identities: [] }; // like Supabase: do not reveal that the account exists
      u = (await db.query("insert into auth.users (email,password_hash,raw_user_meta_data) values ($1,$2,$3) returning *",
        [body.email.toLowerCase(), hash(body.password), JSON.stringify(body.data ?? {})])).rows[0];
      mail(u, "email", body, q.get("redirect_to"));
      return publicUser(u);
    }
    if (path === "token") {
      const type = q.get("grant_type");
      if (type === "password") {
        const u = await userBy("email", (body.email ?? "").toLowerCase());
        if (!u || !checkHash(body.password ?? "", u.password_hash)) throw httpError(400, "Invalid login credentials", "invalid_credentials");
        if (!u.email_confirmed_at) throw httpError(400, "Email not confirmed", "email_not_confirmed");
        return session(u);
      }
      if (type === "refresh_token") {
        const id = refresh.get(body.refresh_token);
        if (!id) throw httpError(400, "Invalid Refresh Token", "refresh_token_not_found");
        refresh.delete(body.refresh_token);
        return session(await userBy("id", id));
      }
      if (type === "pkce") {
        const t = oneTime.get(body.auth_code);
        if (!t || createHash("sha256").update(body.code_verifier ?? "").digest("base64url") !== t.challenge) throw httpError(400, "Invalid code", "bad_code_verifier");
        return session((await redeem(body.auth_code)).u);
      }
    }
    if (path === "verify") return session((await redeem(body.token_hash)).u);
    if (path === "recover") {
      const u = await userBy("email", (body.email ?? "").toLowerCase());
      if (u) mail(u, "recovery", body, q.get("redirect_to"));
      return {};
    }
    if (path === "logout") return null;
    if (path === "user") {
      if (!claims) throw httpError(401, "Not signed in", "no_authorization");
      if (method === "PUT") {
        if ((body.password ?? "").length < 8) throw httpError(422, "Password is too short", "weak_password");
        await db.query("update auth.users set password_hash=$1 where id=$2", [hash(body.password), claims.sub]);
      }
      const u = await userBy("id", claims.sub);
      if (!u) throw httpError(403, "User not found", "user_not_found");
      return publicUser(u);
    }
    throw httpError(404, `Local backend does not support auth/${path}`);
  }

  async function rest(path, method, body, claims, q, headers) {
    return asUser(db, claims, async (tx) => {
      if (path.startsWith("rpc/")) {
        const args = Object.entries(body ?? {});
        const sql = `select public.${ident(path.slice(4))}(${args.map(([k], i) => `${ident(k)} => $${i + 1}`).join(", ")}) as r`;
        return { data: (await tx.query(sql, args.map(([, v]) => v))).rows[0].r || null };
      }
      const vals = [], where = [];
      const param = (v) => `$${vals.push(v)}`;
      for (const [k, v] of q) {
        if (["select", "order", "limit", "columns", "on_conflict"].includes(k)) continue;
        const [, op, val] = v.match(/^(eq|neq|in)\.(.*)$/s) ?? [];
        if (op === "in") where.push(`${ident(k)}::text in (${val.slice(1, -1).split(",").map((x) => param(x.replace(/^"|"$/g, ""))).join(",")})`);
        else if (op) where.push(`${ident(k)}::text ${op === "eq" ? "=" : "<>"} ${param(val)}`);
        else throw httpError(400, `Local backend does not support filter ${v}`);
      }
      const cols = (q.get("select") ?? "*").split(",").map((c) => (c === "*" ? "*" : ident(c.trim()))).join(",");
      const w = () => (where.length ? ` where ${where.join(" and ")}` : "");
      const table = `public.${ident(path)}`;
      const back = (headers.prefer ?? "").includes("return=representation") ? ` returning ${cols}` : "";
      let sql;
      if (method === "GET") {
        const order = (q.get("order") ?? "").split(",").filter(Boolean).map((o) => { const [c, d] = o.split("."); return `${ident(c)} ${d === "desc" ? "desc" : "asc"}`; });
        sql = `select ${cols} from ${table}${w()}${order.length ? ` order by ${order.join(",")}` : ""}${q.get("limit") ? ` limit ${Number(q.get("limit"))}` : ""}`;
      } else if (method === "POST") {
        const rows = Array.isArray(body) ? body : [body], keys = Object.keys(rows[0]);
        sql = `insert into ${table} (${keys.map(ident).join(",")}) values ${rows.map((r) => `(${keys.map((k) => param(r[k])).join(",")})`).join(",")}`;
        if ((headers.prefer ?? "").includes("merge-duplicates")) sql += ` on conflict (${q.get("on_conflict").split(",").map(ident).join(",")}) do update set ${keys.map((k) => `${ident(k)}=excluded.${ident(k)}`).join(",")}`;
        sql += back;
      } else if (method === "PATCH") {
        const set = Object.entries(body).map(([k, v]) => `${ident(k)}=${param(v)}`).join(",");
        sql = `update ${table} set ${set}${w()}${back}`;
      } else if (method === "DELETE") sql = `delete from ${table}${w()}${back}`;
      const { rows } = await tx.query(sql, vals);
      if ((headers.accept ?? "").includes("pgrst.object")) {
        if (rows.length !== 1) throw httpError(406, "Cannot coerce the result to a single JSON object", "PGRST116");
        return { data: rows[0] };
      }
      return { data: method === "GET" || back ? rows : null };
    });
  }

  async function storage(path, method, raw, claims, headers) {
    const [, bucket, name] = path.match(/^object\/(?:authenticated\/)?([a-z]+)\/(.+)$/) ?? [];
    if (!bucket) throw httpError(404, "Not supported");
    return asUser(db, claims, async (tx) => {
      if (method === "GET") {
        const r = (await tx.query("select mime, bytes from storage.objects where bucket_id=$1 and name=$2", [bucket, name])).rows[0];
        if (!r) throw httpError(400, "Object not found");
        return { file: r };
      }
      const type = headers["content-type"] ?? "";
      let bytes = raw, mime = type;
      if (type.startsWith("multipart/")) {
        const form = await new Response(raw, { headers: { "content-type": type } }).formData();
        const file = [...form.values()].find((v) => typeof v !== "string");
        bytes = Buffer.from(await file.arrayBuffer()); mime = file.type;
      }
      await tx.query("insert into storage.objects (bucket_id,name,mime,bytes) values ($1,$2,$3,$4)", [bucket, name, mime, bytes]);
      return { data: { Key: `${bucket}/${name}`, Id: randomUUID() } };
    });
  }

  const server = createServer(async (req, res) => {
    const send = (status, data) => { res.writeHead(status, { "content-type": "application/json" }); res.end(data == null ? "" : JSON.stringify(data)); };
    try {
      const chunks = []; for await (const c of req) chunks.push(c);
      const raw = Buffer.concat(chunks), url = new URL(req.url, "http://local");
      if (url.pathname === "/outbox") return send(200, outbox);
      const [, area, , ...tail] = url.pathname.split("/");
      const path = decodeURIComponent(tail.join("/"));
      const claims = verify(req.headers.authorization?.replace(/^Bearer /, ""));
      const json = () => (raw.length ? JSON.parse(raw) : {});
      if (area === "auth") { const d = await auth(path, req.method, json(), claims, url.searchParams); return send(d === null ? 204 : 200, d); }
      if (area === "rest") { const { data } = await rest(path, req.method, json(), claims, url.searchParams, req.headers); return send(data === null ? 204 : 200, data); }
      if (area === "storage") {
        const r = await storage(path, req.method, raw, claims, req.headers);
        if (r.file) { res.writeHead(200, { "content-type": r.file.mime }); return res.end(Buffer.from(r.file.bytes)); }
        return send(200, r.data);
      }
      send(404, { message: "Not found" });
    } catch (e) {
      const status = e.status ?? (e.code === "42501" ? 403 : e.code ? 400 : 500);
      if (status === 500) console.error(e);
      send(status, { message: e.message, msg: e.message, error_code: e.code, code: e.code ?? String(status) });
    }
  });
  await new Promise((ok, fail) => { server.once("error", fail); server.listen(port, "127.0.0.1", ok); });
  return { server, db };
}

if (process.argv[1]?.endsWith("backend.mjs")) {
  await startBackend({ port: Number(process.env.LOCAL_BACKEND_PORT ?? 54321) });
  console.log("Local NamaNex backend on http://127.0.0.1:54321. Data is cleared when it stops.");
}
