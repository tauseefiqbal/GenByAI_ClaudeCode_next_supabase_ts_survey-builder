/**
 * TEST ONLY. A small stand-in for the Supabase HTTP API, so the browser tests run
 * without Docker or a cloud project. Data lives in an in-memory Postgres (PGlite)
 * with the project's real migrations, so constraints, functions and RLS are genuine.
 * Sign-in is simplified, and it covers only the API features this app uses.
 */
import { createHmac, randomUUID } from "node:crypto";
import { createServer, type IncomingMessage } from "node:http";
import { asUser, createDatabase } from "./db.ts";

const PORT = Number(process.env.EMULATOR_PORT ?? 54399);
const SECRET = randomUUID();
const db = await createDatabase();

type User = { id: string; email: string; password: string; confirmed: boolean; name: string };
const users = new Map<string, User>();
const refreshTokens = new Map<string, string>();
/** Email links by address, read by the tests at /test/outbox. */
const outbox = new Map<string, { token_hash: string; type: string }>();

const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
const sign = (body: string) => createHmac("sha256", SECRET).update(body).digest("base64url");
const byId = (id: string | undefined) => [...users.values()].find((user) => user.id === id);
const publicUser = (user: User) => ({
  id: user.id, aud: "authenticated", role: "authenticated", email: user.email, identities: [{}],
  user_metadata: { full_name: user.name }, app_metadata: {}, created_at: new Date().toISOString(),
});

function session(user: User) {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const body = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: user.id, email: user.email, role: "authenticated", aud: "authenticated", exp, iat: exp - 3600, session_id: randomUUID() })}`;
  const refresh_token = randomUUID();
  refreshTokens.set(refresh_token, user.id);
  return { access_token: `${body}.${sign(body)}`, token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token, user: publicUser(user) };
}

function currentUser(request: IncomingMessage) {
  const [head, payload, signature] = (request.headers.authorization ?? "").replace("Bearer ", "").split(".");
  if (!signature || sign(`${head}.${payload}`) !== signature) return undefined;
  return byId(JSON.parse(Buffer.from(payload, "base64url").toString()).sub);
}

type Reply = { status?: number; body?: unknown; headers?: Record<string, string> };
const authError = (status: number, code: string): Reply => ({ status, body: { code: status, error_code: code, msg: code } });

function sendEmail(user: User, type: string) {
  outbox.set(user.email, { token_hash: randomUUID(), type });
}

async function auth(path: string, url: URL, request: IncomingMessage, body: Record<string, never>): Promise<Reply> {
  const input = body as { email?: string; password?: string; data?: { full_name?: string }; refresh_token?: string; token_hash?: string };
  const known = users.get(input.email ?? "");
  switch (`${request.method} ${path}`) {
    case "POST /signup": {
      if (known) return { body: { ...publicUser(known), id: randomUUID(), identities: [] } };
      const user = { id: randomUUID(), email: input.email!, password: input.password!, confirmed: false, name: input.data?.full_name ?? "" };
      await db.query("insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)", [user.id, user.email, JSON.stringify(input.data ?? {})]);
      users.set(user.email, user);
      sendEmail(user, "email");
      return { body: publicUser(user) };
    }
    case "POST /token": {
      if (url.searchParams.get("grant_type") === "refresh_token") {
        const user = byId(refreshTokens.get(input.refresh_token ?? ""));
        return user ? { body: session(user) } : authError(400, "refresh_token_not_found");
      }
      if (!known || known.password !== input.password) return authError(400, "invalid_credentials");
      return known.confirmed ? { body: session(known) } : authError(400, "email_not_confirmed");
    }
    case "POST /verify": {
      const entry = [...outbox].find(([, mail]) => mail.token_hash === input.token_hash);
      if (!entry) return authError(403, "otp_expired");
      outbox.delete(entry[0]);
      const user = users.get(entry[0])!;
      user.confirmed = true;
      return { body: session(user) };
    }
    case "POST /recover":
      if (known) sendEmail(known, "recovery");
      return { body: {} };
    case "GET /user":
    case "PUT /user": {
      const user = currentUser(request);
      if (!user) return authError(401, "bad_jwt");
      if (input.password) user.password = input.password;
      return { body: publicUser(user) };
    }
    case "POST /logout":
      return { status: 204 };
    case "GET /.well-known/jwks.json":
      return { body: { keys: [] } };
  }
  return { status: 404, body: { message: `auth ${path} is not emulated` } };
}

const name = (value: string) => {
  if (!/^[a-z_]+$/.test(value)) throw new Error(`Unexpected identifier ${value}`);
  return `"${value}"`;
};
const param = (value: unknown) => (value !== null && typeof value === "object" ? JSON.stringify(value) : value);

async function rest(path: string, url: URL, request: IncomingMessage, body: Record<string, unknown>): Promise<Reply> {
  const userId = currentUser(request)?.id ?? null;
  const query = url.searchParams;
  const single = request.headers.accept?.includes("vnd.pgrst.object");
  const prefer = String(request.headers.prefer ?? "");

  if (path.startsWith("/rpc/")) {
    const keys = Object.keys(body);
    const args = keys.map((key, index) => `${name(key)} => $${index + 1}`).join(", ");
    const { rows } = await asUser(db, userId, (tx) => tx.query<{ value: unknown }>(
      `select public.${name(path.slice(5))}(${args}) as value`, keys.map((key) => param(body[key]))));
    return { body: rows[0].value === "" ? null : rows[0].value };
  }

  const table = `public.${name(path.slice(1))}`;
  const values: unknown[] = [];
  const bind = (value: unknown) => `$${values.push(param(value))}`;
  const columns = (query.get("select") ?? "*").split(",").map((column) => (column === "*" ? "*" : name(column))).join(", ");
  const where = () => {
    const parts = [...query].filter(([key]) => !["select", "order", "limit", "offset", "columns"].includes(key)).map(([key, filter]) => {
      const [, operator, value] = filter.match(/^(eq|ilike)\.(.*)$/s) ?? [];
      if (!operator) throw new Error(`Filter ${filter} is not emulated`);
      return `${name(key)}${operator === "eq" ? "::text =" : " ilike"} ${bind(value)}`;
    });
    return parts.length ? ` where ${parts.join(" and ")}` : "";
  };

  let sql: string;
  let total: number | undefined;
  if (request.method === "GET") {
    const filter = where();
    if (prefer.includes("count=exact")) {
      total = (await asUser(db, userId, (tx) => tx.query<{ n: number }>(`select count(*)::int as n from ${table}${filter}`, values))).rows[0].n;
    }
    const order = query.get("order")?.split(",").map((term) => {
      const [column, direction] = term.split(".");
      return `${name(column)} ${direction === "desc" ? "desc" : "asc"}`;
    });
    sql = `select ${columns} from ${table}${filter}${order ? ` order by ${order.join(", ")}` : ""}`;
    if (query.has("limit")) sql += ` limit ${Number(query.get("limit"))} offset ${Number(query.get("offset") ?? 0)}`;
    if (total !== undefined && Number(query.get("offset") ?? 0) > total) {
      return { status: 416, body: { code: "PGRST103", message: "Requested range not satisfiable" } };
    }
  } else {
    const keys = Object.keys(body);
    const returning = prefer.includes("return=representation") ? ` returning ${columns}` : "";
    if (request.method === "POST") {
      sql = `insert into ${table} (${keys.map(name).join(", ")}) values (${keys.map((key) => bind(body[key])).join(", ")})${returning}`;
    } else if (request.method === "PATCH") {
      const set = keys.map((key) => `${name(key)} = ${bind(body[key])}`).join(", ");
      sql = `update ${table} set ${set}${where()}${returning}`;
    } else sql = `delete from ${table}${where()}${returning}`;
  }
  const { rows } = await asUser(db, userId, (tx) => tx.query(sql, values));
  if (single && rows.length !== 1) return { status: 406, body: { code: "PGRST116", details: `The result contains ${rows.length} rows`, message: "Not a single row" } };
  const headers = total === undefined ? undefined : { "Content-Range": `0-${rows.length}/${total}` };
  return { body: single ? rows[0] : rows, headers };
}

createServer(async (request, response) => {
  const url = new URL(request.url!, `http://localhost:${PORT}`);
  let reply: Reply;
  try {
    let text = "";
    for await (const chunk of request) text += chunk;
    const body = text ? JSON.parse(text) : {};
    if (url.pathname === "/test/outbox") reply = { body: outbox.get(url.searchParams.get("email") ?? "") ?? null };
    else if (url.pathname.startsWith("/auth/v1")) reply = await auth(url.pathname.slice(8), url, request, body);
    else if (url.pathname.startsWith("/rest/v1")) reply = await rest(url.pathname.slice(8), url, request, body);
    else reply = { status: url.pathname === "/" ? 200 : 404, body: {} };
  } catch (error) {
    const { code, message, detail } = error as { code?: string; message: string; detail?: string };
    const custom = code?.match(/^PT(\d{3})$/);
    reply = { status: custom ? Number(custom[1]) : 400, body: { code: code ?? "EMULATOR", message, details: detail ?? null, hint: null } };
  }
  response.writeHead(reply.status ?? 200, { "Content-Type": "application/json", ...reply.headers });
  response.end(reply.status === 204 ? undefined : JSON.stringify(reply.body ?? null));
}).listen(PORT, () => console.log(`Supabase test stand-in on http://localhost:${PORT}`));
