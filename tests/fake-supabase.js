// A local stand-in for a Supabase project, for tests only. The database part is real PostgreSQL (PGlite) running the
// real supabase/setup.sql with Row Level Security; sign-in, storage and live updates are small imitations of the HTTP API.
// Start by hand: node tests/fake-supabase.js 8790   (prints test accounts; nothing leaves this computer)
const http = require("http"), crypto = require("crypto"), fs = require("fs"), path = require("path"), { need, ROOT } = require("./device.js");
const SECRET = crypto.randomBytes(16).toString("hex"), b64 = x => Buffer.from(typeof x === "string" ? x : JSON.stringify(x)).toString("base64url");
const sign = p => { const h = b64({alg: "HS256", typ: "JWT"}) + "." + b64(p); return h + "." + crypto.createHmac("sha256", SECRET).update(h).digest("base64url"); };
const read = t => { const [h, p, s] = String(t || "").split("."); if (!s || crypto.createHmac("sha256", SECRET).update(h + "." + p).digest("base64url") !== s) return null; const o = JSON.parse(Buffer.from(p, "base64url")); return o.exp * 1000 > Date.now() ? o : null; };
exports.start = async function (port) {
  const { PGlite } = await import(require.resolve("@electric-sql/pglite", {paths: [process.env.FHQ_NM || __dirname]})), db = new PGlite();
  await db.exec(`create role anon nologin; create role authenticated nologin; create schema auth; create schema storage;
    create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')::uuid $$;
    create table storage.buckets (id text primary key, name text, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets, name text, unique (bucket_id, name)); alter table storage.objects enable row level security;
    create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
    grant usage on schema public, auth, storage to anon, authenticated; grant execute on all functions in schema auth, storage to anon, authenticated; grant all on storage.objects, storage.buckets to anon, authenticated; create publication supabase_realtime;
    alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant execute on functions to anon, authenticated;`); // a fresh Supabase project is this open: setup.sql has to close it
  const sql = fs.readFileSync(path.join(ROOT, "supabase/setup.sql"), "utf8"); await db.exec(sql); await db.exec(sql); // twice: must be repeatable
  const users = {}, files = {}, socks = new Set(), me = {db, files, log: [], fail: null, loseReply: false, expires: 3600, down: false};
  me.user = async (email, password) => { const id = crypto.randomUUID(); users[email] = {id, email, password}; await db.query("insert into auth.users values ($1,$2)", [id, email]); return id; };
  me.as = (claims, fn) => db.transaction(async t => { await t.query("select set_config('request.jwt.claims', $1, true)", [claims ? JSON.stringify(claims) : ""]); await t.exec("set local role " + (claims ? "authenticated" : "anon")); return fn(t); });
  const session = u => { const exp = Math.floor(Date.now() / 1000) + me.expires; return {access_token: sign({sub: u.id, email: u.email, role: "authenticated", exp}), token_type: "bearer", expires_in: me.expires, expires_at: exp, refresh_token: "r." + u.email, user: {id: u.id, email: u.email, aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: {}, created_at: "2026-12-14T00:00:00Z"}}; };
  me.session = email => session(users[email]);
  async function notify(uid) { const seq = (await db.query("select seq from public.fhq_heads where user_id=$1", [uid])).rows[0]; socks.forEach(s => { if (s.uid === uid && s.topic) s.say("postgres_changes", {ids: [1], data: {schema: "public", table: "fhq_heads", type: "UPDATE", commit_timestamp: new Date().toISOString(), columns: [{name: "user_id", type: "uuid"}, {name: "seq", type: "int8"}], record: {user_id: uid, seq: Number(seq.seq)}, old_record: {}, errors: null}}); }); }
  const srv = http.createServer((q, r) => {
    const parts = []; q.on("data", c => parts.push(c)); q.on("end", async () => {
      const raw = Buffer.concat(parts), u = new URL(q.url, "http://x"), p = decodeURIComponent(u.pathname), head = {"access-control-allow-origin": "*", "access-control-allow-headers": "*, authorization, apikey, content-type, x-client-info, x-upsert, prefer, x-supabase-api-version, content-profile, accept-profile, cache-control", "access-control-allow-methods": "*, DELETE, PUT, PATCH", "content-type": "application/json"};
      const send = (s, o) => { r.writeHead(s, head); r.end(o === undefined ? "" : typeof o === "string" || Buffer.isBuffer(o) ? o : JSON.stringify(o)); };
      if (me.down) { q.socket.destroy(); return; } if (q.method === "OPTIONS") return send(204);
      me.log.push(q.method + " " + p); if (me.fail && me.fail(q.method, p)) return send(500, {message: "test error from the server"});
      const tok = (q.headers.authorization || "").replace(/^Bearer /, ""), claims = read(tok), json = () => raw.length ? JSON.parse(raw) : {};
      try {
        if (p === "/auth/v1/token") { const b = json(), us = b.refresh_token ? users[b.refresh_token.slice(2)] : users[b.email]; if (!us || !b.refresh_token && us.password !== b.password) return send(400, {code: 400, error_code: "invalid_credentials", msg: "Invalid login credentials"}); return send(200, session(us)); }
        if (p === "/auth/v1/user") return claims ? send(200, {id: claims.sub, email: claims.email}) : send(401, {msg: "bad jwt"}); if (p === "/auth/v1/logout") return send(204);
        if (tok && !claims && tok !== q.headers.apikey) return send(401, {message: "JWT expired", code: "PGRST303"});
        let m = p.match(/^\/rest\/v1\/rpc\/(\w+)$/);
        if (m) { const b = json(), ks = Object.keys(b).filter(k => /^\w+$/.test(k)); const out = await me.as(claims, t => t.query(`select ${m[1] === "fhq_pull" ? "* from" : ""} public.${m[1]}(${ks.map((k, i) => k + " => $" + (i + 1)).join(", ")})`, ks.map(k => typeof b[k] === "object" && b[k] ? JSON.stringify(b[k]) : b[k])));
          if (m[1] === "fhq_push" && claims) { const res = out.rows[0].fhq_push; if (res.saved.length) notify(claims.sub); if (me.loseReply) { me.loseReply = false; q.socket.destroy(); return; } return send(200, res); } return send(200, out.rows); }
        m = p.match(/^\/rest\/v1\/(\w+)$/); if (m) { const out = await me.as(claims, t => q.method === "GET" ? t.query(`select * from public.${m[1]}`) : t.query(`insert into public.${m[1]} select * from jsonb_populate_record(null::public.${m[1]}, $1)`, [raw.toString()])); return send(200, out.rows); }
        m = p.match(/^\/storage\/v1\/object\/(?:authenticated\/|public\/)?([\w-]+)(?:\/(.+))?$/);
        if (m) {
          if (q.method === "DELETE") { const out = []; for (const n of json().prefixes || []) { const d = await me.as(claims, t => t.query("delete from storage.objects where bucket_id=$1 and name=$2 returning name", [m[1], n])); if (d.rows.length) { delete files[m[1] + "/" + n]; out.push({name: n}); } } return send(200, out); }
          if (q.method === "GET") { if (/\/public\//.test(p) && !(await db.query("select public from storage.buckets where id=$1", [m[1]])).rows[0].public) return send(400, {statusCode: "404", error: "Bucket not found", message: "Bucket not found"}); const d = await me.as(claims, t => t.query("select name from storage.objects where bucket_id=$1 and name=$2", [m[1], m[2]])); return d.rows.length ? send(200, files[m[1] + "/" + m[2]]) : send(400, {statusCode: "404", error: "not_found", message: "Object not found"}); }
          let body = raw; const bd = (q.headers["content-type"] || "").match(/boundary=(.+)$/); if (bd) { const f = await new Response(raw, {headers: {"content-type": q.headers["content-type"]}}).formData(); for (const v of f.values()) if (typeof v !== "string") body = Buffer.from(await v.arrayBuffer()); }
          await me.as(claims, t => t.query("insert into storage.objects (bucket_id, name) values ($1,$2)" + (q.headers["x-upsert"] === "true" ? " on conflict (bucket_id, name) do update set name = excluded.name" : ""), [m[1], m[2]])); files[m[1] + "/" + m[2]] = body; return send(200, {Key: m[1] + "/" + m[2], Id: "1", path: m[2]});
        }
        send(404, {message: "not found"});
      } catch (e) { send(/row-level security|permission denied|not signed in/.test(e.message) ? 403 : 400, {message: e.message, code: e.code}); }
    });
  });
  const { WebSocketServer } = need("ws"), ws = new WebSocketServer({server: srv});
  ws.on("connection", (s, rq) => { socks.add(s); s.on("close", () => socks.delete(s)); const v2 = /vsn=2/.test(rq.url);
    s.say = (ev, pl, ref, topic) => s.send(v2 ? JSON.stringify([s.jr || null, ref || null, topic || s.topic, ev, pl]) : JSON.stringify({topic: topic || s.topic, event: ev, payload: pl, ref: ref || null, join_ref: s.jr}));
    s.on("message", d => { let m; try { m = JSON.parse(d); } catch (e) { return; } if (v2) m = {join_ref: m[0], ref: m[1], topic: m[2], event: m[3], payload: m[4]};
      if (m.event === "phx_join") { s.topic = m.topic; s.jr = m.join_ref; const c = read(m.payload.access_token); s.uid = c && c.sub; const f = ((m.payload.config || {}).postgres_changes || []).map((x, i) => ({...x, id: i + 1})); s.say("phx_reply", {status: "ok", response: {postgres_changes: f}}, m.ref); s.say("system", {channel: m.topic, extension: "postgres_changes", message: "Subscribed to PostgreSQL", status: "ok"}); }
      else if (m.event === "access_token") { const c = read(m.payload.access_token); s.uid = c && c.sub; } else if (m.ref) s.say("phx_reply", {status: "ok", response: {}}, m.ref, m.topic); }); });
  await new Promise(x => srv.listen(port || 0, "127.0.0.1", x)); me.url = "http://localhost:" + srv.address().port; me.key = "sb_publishable_test"; me.stop = () => { socks.forEach(s => s.terminate()); srv.close(); srv.closeAllConnections(); };
  return me;
};
if (require.main === module) exports.start(+process.argv[2] || 8790).then(async s => { await s.user("a@test.test", "test-a"); await s.user("b@test.test", "test-b"); console.log("fake Supabase on " + s.url + " key " + s.key); });
