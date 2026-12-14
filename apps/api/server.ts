import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { Module, Controller, Post, Req, Res } from "@nestjs/common";
import express, { type Request, type Response } from "express";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { hash, verify } from "@node-rs/argon2";
import { randomBytes, createHash } from "node:crypto";
import { Secret, TOTP } from "otpauth";
import { readFile } from "node:fs/promises";
import { allowed, roles, permit, type Row, day } from "../shared";
import { apply, ensure } from "./domain";
const token = () => randomBytes(32).toString("hex");
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
const otp = (secret: string, email: string) =>
  new TOTP({
    issuer: "Reddy’s CareSuite",
    label: email,
    secret: Secret.fromBase32(secret),
  });
import { generate } from "./showcase";
const showcase = process.argv.includes("--showcase");
const cookie = showcase ? "harborShowcase" : "hms";
const template = showcase && process.env.RENDER
  ? new Blob([await readFile("dist/demo-database.tar.gz")], { type: "application/gzip" })
  : undefined;
const db: any = showcase
  ? new PGlite("memory://", template ? { loadDataDir: template } : {})
  : process.env.DATABASE_URL
    ? new pg.Client({ connectionString: process.env.DATABASE_URL })
    : new PGlite(process.env.HMS_MEMORY ? "memory://" : ".data");
const sql = async (q: string, v: any[] = []) =>
  (await db.query(q, v)).rows as Row[];
let pending = Promise.resolve();
function serial<T>(work: () => Promise<T>) {
  const p = pending.then(work);
  pending = p.then(
    () => {},
    () => {},
  );
  return p;
}
async function tx<T>(h: string, work: () => Promise<T>) {
  await sql("begin");
  try {
    await sql("set local role hms_demo_app");
    await sql("select set_config('app.hospital',$1,true)", [h]);
    await sql("select code from tenants where code=$1 for update", [h]);
    const result = await work();
    await sql("commit");
    return result;
  } catch (e) {
    await sql("rollback");
    throw e;
  }
}
async function init() {
  if (showcase) console.log("Showcase: initializing database");
  if (!showcase && process.env.DATABASE_URL) await db.connect();
  for (const q of [
    "do $$ begin if not exists(select 1 from pg_roles where rolname='hms_demo_app') then create role hms_demo_app nologin; end if;end $$",
    "grant hms_demo_app to current_user",
    "create table if not exists tenants(code text primary key)",
    "create table if not exists staff(h text,email text,role text,branch text,pw text,active boolean default true,mfa text,primary key(h,email))",
    "create table if not exists sessions(sid text primary key,h text,email text,expires bigint,seen bigint,pending text)",
    "create table if not exists events(seq bigserial primary key,h text,branch text,actor text,action text,changes jsonb,stamp timestamptz default now())",
    "grant select,update on tenants to hms_demo_app",
    "grant select,insert on events to hms_demo_app",
    "grant select,insert,update on staff to hms_demo_app",
    "grant select,insert,update,delete on sessions to hms_demo_app",
    "grant usage on sequence events_seq_seq to hms_demo_app",
    ...["staff", "events", "sessions"].flatMap((t) => [
      "alter table " + t + " enable row level security",
      "alter table " + t + " force row level security",
      "drop policy if exists isolate on " + t,
      "create policy isolate on " +
        t +
        " using (h=current_setting('app.hospital',true))",
    ]),
  ])
    await sql(q);
  for (const h of ["BAY", "ELM"]) {
    if (showcase) console.log(`Showcase: initializing hospital ${h}`);
    await sql("insert into tenants values ($1) on conflict do nothing", [h]);
    await tx(h, async () => {
      if ((await sql("select email from staff")).length) return;
      const pw = await hash(process.env.DEMO_PASSWORD || "HarborDemo!26");
      for (const role of Object.keys(roles))
        await sql(
          "insert into staff(h,email,role,branch,pw) values($1,$2,$3,$4,$5)",
          [
            h,
            role.toLowerCase().replaceAll(" ", "") + "@demo.test",
            role,
            role === "Demo" || role === "Hospital Admin" ? "Both" : "Central",
            pw,
          ],
        );
      for (const branch of ["Central", "North"]) {
        if (showcase) {
          console.log(`Showcase: generating ${h} ${branch}`);
          const demoRecords = generate(h, branch);
          for (let offset = 0; offset < demoRecords.length; offset += 100) {
            await sql(
              "insert into events(h,branch,actor,action,changes) values($1,$2,'system','Showcase',$3)",
              [h, branch, JSON.stringify(demoRecords.slice(offset, offset + 100))],
            );
          }
          console.log(`Showcase: seeded ${h} ${branch}`);
          continue;
        }
        const changes: Row[] = [];
        for (const [i, name] of [
          "Mira Rao",
          "Aarav Sen",
          "Isha Roy",
          "Neel Shah",
          "Zoya Ali",
          "Dev Singh",
        ].entries()) {
          const suffix = h + branch[0] + i;
          const created = new Date(
            Date.now() - Math.max(i - 2, 0) * 86400000,
          ).toISOString();
          changes.push({
            kind: "Patients",
            name: h === "ELM" ? "E. " + name : name,
            id: "P" + suffix,
            uhid: suffix,
            gender: i % 2 ? "Male" : "Female",
            age: 22 + i * 5,
            mobile: "00000000" + (branch === "Central" ? 1 : 2) + i,
            branch,
            created,
          });
          if (i < 3)
            changes.push({
              kind: "Appointments",
              id: "A" + suffix,
              patient: "P" + suffix,
              doctor: "D" + branch,
              branch,
              created,
              date: day(),
              time: "1" + i + ":00",
              token: i + 1,
              status: i ? "Booked" : "Checked in",
            });
        }
        changes.push(
          {
            kind: "Doctors",
            id: "D" + branch,
            branch,
            name: "Dr. Kavya Menon",
            qualification: "MBBS",
            department: "General medicine",
            start: "09:00",
            end: "18:00",
            duration: 15,
            fee: "500",
            followUpFee: "250",
            days: 7,
          },
          {
            kind: "Admissions",
            id: "B" + branch,
            branch,
            ward: "General",
            room: "01",
            bed: "A",
            status: "Available",
            rate: "1200",
            restriction: "Any",
          },
        );
        await sql(
          "insert into events(h,branch,actor,action,changes) values($1,$2,'system','Seed',$3)",
          [h, branch, JSON.stringify(changes)],
        );
      }
    });
  }
}
const failures = new Map<string, number[]>();
async function handle(req: Request, res: Response) {
  ensure(
    req.is("application/json") && req.get("x-hms") === "1",
    "Invalid request",
  );
  if (req.get("origin"))
    ensure(
      new URL(req.get("origin")!).host === req.get("host"),
      "Invalid origin",
    );
  const {
    op,
    h,
    branch = "Central",
    action,
    id,
    data = {},
    version,
  } = req.body;
  ensure(["BAY", "ELM"].includes(h), "Invalid hospital code");
  const now = Date.now();
  const sid = digest(
    req.headers.cookie?.match(
      new RegExp("(?:^|; )" + cookie + "=([0-9a-f]+)"),
    )?.[1] || "",
  );
  return tx(h, async () => {
    if (op === "login") {
      const email = String(data.email).trim().toLowerCase(),
        key = h + email;
      const recent = (failures.get(key) || []).filter((n) => now - n < 60000);
      ensure(recent.length < 6, "Try again in one minute");
      const [u] = await sql("select * from staff where email=$1 and active", [
        email,
      ]);
      failures.set(key, [...recent, now]);
      ensure(
        u &&
          (await verify(u.pw, String(data.password))) &&
          (!u.mfa ||
            otp(u.mfa, email).validate({ token: String(data.code) }) !== null),
        "Check credentials and MFA code",
      );
      failures.delete(key);
      const raw = token();
      await sql("insert into sessions values($1,$2,$3,$4,$5,null)", [
        digest(raw),
        h,
        email,
        now + 43200000,
        now,
      ]);
      res.cookie(cookie, raw, {
        sameSite: "strict",
        httpOnly: true,
        secure: req.secure,
      });
      return { h, branch: u.branch === "Both" ? "Central" : u.branch };
    }
    const [user] = await sql(
      "select staff.* from sessions join staff using(h,email) where sid=$1 and active and expires>$2 and seen>$3",
      [sid, now, now - 1800000],
    );
    ensure(user, "Sign in required");
    if (op === "logout") {
      await sql("delete from sessions where sid=$1", [sid]);
      res.clearCookie(cookie);
      return {};
    }
    ensure(
      ["Central", "North"].includes(branch) &&
        (user.branch === "Both" || user.branch === branch),
      "Branch denied",
    );
    await sql("update sessions set seen=$1 where sid=$2", [now, sid]);
    if (op === "setup") {
      ensure(!user.mfa);
      const s = new Secret().base32;
      await sql("update sessions set pending=$1 where sid=$2", [s, sid]);
      return { secret: s, uri: otp(s, user.email).toString() };
    }
    const events = await sql("select * from events order by seq");
    const current = String(events.at(-1)?.seq || 0);
    const map = new Map<string, Row>();
    for (const e of events) for (const r of e.changes) map.set(r.id, r);
    const rows = [...map.values()];
    if (op === "write") {
      ensure(version === current, "Records changed. Refresh and try again.");
      ensure(permit(user.role, action), "Permission denied");
      let changes: Row[] = [];
      if (action === "Create staff") {
        ensure(
          data.password?.length >= 12 &&
            data.role !== "Demo" &&
            Object.hasOwn(roles, data.role) &&
            ["Central", "North", "Both"].includes(data.branch) &&
            /^.+@.+$/.test(data.email),
          "Check email, branch, role and password (12+ characters)",
        );
        await sql(
          "insert into staff(h,email,role,branch,pw) values($1,$2,$3,$4,$5)",
          [
            h,
            data.email.toLowerCase(),
            data.role,
            data.branch,
            await hash(data.password),
          ],
        );
      } else if (["Deactivate", "Activate"].includes(action)) {
        ensure(id !== user.email);
        await sql("update staff set active=$1 where email=$2", [
          action === "Activate",
          id,
        ]);
        await sql("delete from sessions where email=$1", [id]);
      } else if (action === "Change password") {
        ensure(
          data.password?.length >= 12 &&
            (await verify(user.pw, data.currentPassword)),
          "Check current password and new length (12+)",
        );
        await sql("update staff set pw=$1 where email=$2", [
          await hash(data.password),
          user.email,
        ]);
        await sql("delete from sessions where email=$1", [user.email]);
      } else if (action === "Enable MFA") {
        const [s] = await sql("select pending from sessions where sid=$1", [
          sid,
        ]);
        ensure(
          !user.mfa &&
            s.pending &&
            otp(s.pending, user.email).validate({ token: data.code }) !== null,
          "Invalid code",
        );
        await sql("update staff set mfa=$1 where email=$2", [
          s.pending,
          user.email,
        ]);
      } else changes = apply(rows, user, branch, action, id, data);
      await sql(
        "insert into events(h,branch,actor,action,changes) values($1,$2,$3,$4,$5)",
        [h, branch, user.email, action, JSON.stringify(changes)],
      );
      return { ok: true };
    }
    ensure(op === "read");
    const can = (m: string) => allowed(user.role, m);
    const result = rows.filter(
      (r) =>
        (r.branch === branch ||
          ["Patients", "Administration"].includes(r.kind)) &&
        can(
          (
            {
              Stays: "Admissions",
              Payments: "Billing",
              Closings: "Billing",
              Sales: "Pharmacy",
              Usage: "Stores",
              Radiology: "OPD",
            } as Row
          )[r.kind] || r.kind,
        ),
    );
    if (can("Administration") && user.role !== "Branch Admin")
      result.push(
        ...(
          await sql("select email,role,branch,active from staff order by email")
        ).map((x) => ({ ...x, kind: "Administration", id: x.email })),
      );
    if (can("Audit"))
      result.push(
        ...events.map((e) => ({
          kind: "Audit",
          id: e.seq,
          branch: e.branch,
          actor: e.actor,
          action: e.action,
          records: e.changes.map((x: Row) => x.id).join(", "),
          created: e.stamp,
        })),
      );
    return {
      showcase,
      version: current,
      rows: result,
      user: {
        email: user.email,
        role: user.role,
        branch: user.branch,
        mfa: !!user.mfa,
      },
    };
  });
}
@Controller("api/v1")
class Api {
  @Post()
  async request(@Req() req: Request, @Res() res: Response) {
    try {
      const data = await serial(() => handle(req, res));
      res.header("Cache-Control", "no-store").status(200).json(data);
    } catch (e: any) {
      res
        .status(400)
        .json({ error: e.code ? "Database operation rejected" : e.message });
    }
  }
}
@Module({ controllers: [Api] })
class App {}
await init();
const app = await NestFactory.create(App, { logger: ["error"] });
app.use(express.static("dist"));
await app.listen(
  Number(process.env.PORT || (showcase ? 4301 : 4300)),
  process.env.HOST || "0.0.0.0",
);
if (showcase) {
  const { listenForStop } = await import("./control");
  listenForStop(Number(process.env.PORT || 4301));
}
console.log("Reddy’s CareSuite ready");

