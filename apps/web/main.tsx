import { flushSync } from "react-dom";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  LayoutDashboard,
  Users,
  Stethoscope,
  CalendarDays,
  ClipboardList,
  FlaskConical,
  Wallet,
  Pill,
  Bed,
  Boxes,
  ShoppingCart,
  ChartColumn,
  Settings,
  ShieldCheck,
  Search,
  Plus,
  Menu,
  LogOut,
  Bell,
  ArrowUpRight,
  Printer,
  Download,
  X,
  Building2,
} from "lucide-react";
import {
  actions,
  allowed,
  create,
  day,
  fields,
  modules,
  options,
  permit,
  type Row,
} from "../shared";
import "./style.css";
import "./light.css";
import { Harbor, Trend, Census } from "./Harbor";
function Pages({
  items,
  render,
  sort,
}: {
  items: Row[];
  render: (rows: Row[]) => React.ReactNode;
  sort: string;
}) {
  const [printing, print] = useState(false);
  useEffect(() => {
    const start = () => flushSync(() => print(true)),
      end = () => print(false);
    window.addEventListener("beforeprint", start);
    window.addEventListener("afterprint", end);
    return () => {
      window.removeEventListener("beforeprint", start);
      window.removeEventListener("afterprint", end);
    };
  }, []);
  const [n, jump] = useState(0),
    [key, order] = useState(""),
    [desc, reverse] = useState(false);
  const size = 12,
    last = Math.max(0, Math.ceil(items.length / size) - 1),
    index = Math.min(last, n);
  const data = key
    ? [...items].sort(
        (a, b) =>
          String(a[key] ?? "").localeCompare(String(b[key] ?? ""), undefined, {
            numeric: true,
          }) * (desc ? -1 : 1),
      )
    : items;
  return (
    <div
      onClick={(e) => {
        const k = (e.target as HTMLElement).closest("th")?.dataset.key;
        if (k) {
          reverse(k === key && !desc);
          order(k);
          jump(0);
        }
      }}
    >
      {render(printing ? data : data.slice(index * size, index * size + size))}
      {last > 0 && (
        <div className="pager">
          <small>
            {index * size + 1}–{Math.min(items.length, (index + 1) * size)} of{" "}
            {items.length}
          </small>
          <button disabled={!index} onClick={() => jump(index - 1)}>
            Previous
          </button>
          <button disabled={index === last} onClick={() => jump(index + 1)}>
            Next
          </button>
        </div>
      )}
    </div>
  );
}
const icons = [
  LayoutDashboard,
  Users,
  Stethoscope,
  CalendarDays,
  ClipboardList,
  FlaskConical,
  Wallet,
  Pill,
  Bed,
  Boxes,
  ShoppingCart,
  ChartColumn,
  Settings,
  ShieldCheck,
];
const label = (s: string) =>
  s.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
const rs = (n: number) =>
  "₹" + (n / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const hospitalNames: Record<string,string> = { BAY: "Apollo", ELM: "MediCover" };
const brand = (
  <h2>
    <Activity /> <span>Reddy’s CareSuite</span>
  </h2>
);
function App() {
  const [h, H] = useState(localStorage.hospital || "BAY"),
    [branch, B] = useState(localStorage.branch || "Central"),
    [state, S] = useState<Row>(),
    [page, P] = useState("Dashboard"),
    [error, E] = useState(""),
    [query, Q] = useState(""),
    [modal, M] = useState<Row>(),
    [busy, W] = useState(false),
    [menu, N] = useState(false),
    [report, R] = useState("Patients"),
    [from, F] = useState(""),
    [to, T] = useState(""),
    [sort, Z] = useState("");
  const user = state?.user || {},
    rows: Row[] = state?.rows || [],
    can = (m: string) => allowed(user.role, m);
  async function api(op: string, extra: Row = {}) {
    const res = await fetch("/api/v1", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-hms": "1" },
      body: JSON.stringify({ op, h, branch, ...extra }),
    });
    const x = await res.json();
    if (x.error) throw Error(x.error);
    return x;
  }
  async function load(b = branch) {
    try {
      const x = await api("read", { branch: b });
      if (b === localStorage.branch && h === localStorage.hospital) S(x);
    } catch (e: any) {
      if (e.message === "Sign in required") {
        S(undefined);
        M(undefined);
      } else {
        if (state?.showcase && e instanceof TypeError) {
          S(undefined);
          M(undefined);
          localStorage.removeItem("hospital");
          E("Temporary demo disconnected. Reload after starting the demo.");
        } else E(e.message);
      }
    }
  }
  function go(p: string) {
    P(p);
    N(false);
    Q("");
    Z("");
    F("");
    T("");
    M(undefined);
    E("");
  }
  useEffect(() => {
    if (localStorage.hospital) load();
  }, [h, branch]);
  useEffect(() => {
    const t = setInterval(() => {
      if (localStorage.hospital && !modal) load();
    }, 15000);
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") M(undefined);
      if (e.ctrlKey && e.key === "k" && can("Patients")) {
        e.preventDefault();
        go("Patients");
        setTimeout(() =>
          document.querySelector<HTMLInputElement>("#search")?.focus(),
        );
      }
    }
    window.addEventListener("keydown", key);
    return () => {
      clearInterval(t);
      window.removeEventListener("keydown", key);
    };
  }, [h, branch, modal, user.role]);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    W(true);
    E("");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    try {
      if (!state) {
        const x = await api("login", { data });
        localStorage.hospital = h;
        localStorage.branch = x.branch;
        B(x.branch);
        await load(x.branch);
      } else {
        await api("write", {
          version: modal?.version,
          action: modal?.a,
          id: modal?.r?.id,
          data,
        });
        M(undefined);
        await load();
      }
    } catch (e: any) {
      E(e.message);
      if (e.message.startsWith("Records changed")) {
        M(undefined);
        await load();
      }
    } finally {
      W(false);
    }
  }
  function open(a: string, r?: Row) {
    E("");
    M({ a, r, version: state?.version });
  }
  if (!state)
    return (
      <main className="login">
        <div className="welcome">
          {brand}
          <h1>Hospital workspace</h1>
          <p>One place for your team’s day, from check-in to discharge.</p>
          <Harbor />
        </div>
        <form onSubmit={submit}>
          {brand}
          <h1>Sign in to your hospital</h1>
          <p>Synthetic data only · Local demonstration</p>
          <label>
            Hospital
            <select value={h} onChange={(e) => H(e.target.value)}>
              {Object.entries(hospitalNames).map(([code,name]) => <option key={code} value={code}>{name}</option>)}
            </select>
          </label>
          <label>
            Staff email
            <input
              type="email"
              name="email"
              defaultValue="demo@demo.test"
              required
            />
          </label>
          <label>
            Password
            <input type="password" name="password" required />
          </label>
          <label>
            Authenticator code, if enabled
            <input name="code" />
          </label>
          <strong>{error}</strong>
          <button disabled={busy}>Sign in →</button>
        </form>
      </main>
    );
  const list = (k: string) =>
    rows
      .filter((r) => r.kind === k)
      .sort((a, b) =>
        String(b.updated || "").localeCompare(String(a.updated || "")),
      );
  const index = new Map(rows.map((r) => [r.id, r]));
  const lookup = (id: string) => index.get(id);
  const names = (r: Row) => r.name || [r.ward, r.room, r.bed].join(" / ");
  function fmt(k: string, v: any): string {
    if (v == null) return "—";
    if (["patient", "doctor"].includes(k)) return lookup(v)?.name || v;
    if (
      [
        "balance",
        "paid",
        "total",
        "amount",
        "expected",
        "counted",
        "variance",
      ].includes(k)
    )
      return rs(v);
    if (["created", "updated", "signed"].includes(k))
      return new Date(v).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
    if (typeof v === "object")
      return (Array.isArray(v) ? v : [v])
        .map((x) =>
          typeof x === "object"
            ? Object.entries(x)
                .map(([key, val]) => label(key) + " " + val)
                .join(" · ")
            : x,
        )
        .join(" / ");
    return String(v);
  }
  const today = (r: Row) => day(Date.parse(r.created)) === day();
  const queue = list("Appointments")
    .filter((x) => x.date === day())
    .sort((a, b) => a.token - b.token);
  const alerts = rows.filter(
    (x) =>
      (x.flag === "Critical" && !x.contact) ||
      (x.expiry && x.expiry <= day(Date.now() + 30 * 86400000)) ||
      (x.kind === "Stores" && x.quantity <= +x.reorder) ||
      (x.kind === "Pharmacy" && x.quantity < 5),
  );
  const cards = [
    ["Patients", "Patients registered", list("Patients").length],
    ["Appointments", "Appointments today", queue.length],
    [
      "Laboratory",
      "Tests pending",
      list("Laboratory").filter((r) => r.status !== "Reported").length,
    ],
    [
      "Billing",
      "Collected today",
      rs(
        list("Payments")
          .filter(today)
          .reduce((s, x) => s + x.amount, 0),
      ),
    ],
    [
      "Admissions",
      "Available beds",
      list("Admissions").filter((x) => x.status === "Available").length,
    ],
    [
      "OPD",
      "Open visits",
      list("OPD").filter((x) => x.status === "Open").length,
    ],
    ["Pharmacy", "Medicine batches", list("Pharmacy").length],
    ["Stores", "Stock items", list("Stores").length],
  ].filter((x) => can(String(x[0])));
  const related: Row = {
    Billing: ["Payments", "Closings"],
    Pharmacy: ["Sales"],
    Admissions: ["Stays"],
    OPD: ["Radiology"],
    Stores: ["Usage"],
  };
  const sources = modules
    .filter(
      (m) => can(m) && !["Audit", "Reports", "Administration"].includes(m),
    )
    .flatMap((m) => [m, ...(related[m] || [])]);
  const current =
    page === "Reports"
      ? sources.includes(report)
        ? report
        : sources[0]
      : page;
  const filtered = (page === "Alerts" ? alerts : list(current))
    .filter(
      (r) =>
        (!from || (r.created && day(Date.parse(r.created)) >= from)) &&
        (!to || (r.created && day(Date.parse(r.created)) <= to)) &&
        Object.keys(r).some((k) =>
          fmt(k, r[k]).toLowerCase().includes(query.toLowerCase()),
        ),
    )
    .sort((a, b) =>
      sort
        ? fmt(sort, a[sort]).localeCompare(fmt(sort, b[sort]), undefined, {
            numeric: true,
          })
        : 0,
    );
  const fieldsFor = (items: Row[]) =>
    Array.from(new Set(items.flatMap((x) => Object.keys(x)))).filter(
      (k) => !["kind", "updated"].includes(k),
    );
  async function download() {
    const Excel = (await import("exceljs")).default,
      book = new Excel.Workbook(),
      sheet = book.addWorksheet(current);
    const keys = fieldsFor(filtered);
    sheet.addRow(keys.map(label));
    filtered.forEach((x) => sheet.addRow(keys.map((k) => fmt(k, x[k]))));
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([await book.xlsx.writeBuffer()]));
    link.download = current + ".xlsx";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  }
  function table(items: Row[]) {
    if (!items.length) return <p className="empty">No records to display</p>;
    return (
      <Pages
        key={page + items[0].kind + query + from + to}
        items={items}
        sort={sort}
        render={drawTable}
      />
    );
  }
  function drawTable(items: Row[]) {
    const priority = [
      "patient",
      "name",
      "uhid",
      "doctor",
      "time",
      "token",
      "status",
      "medicine",
      "item",
      "service",
      "balance",
      "test",
      "bed",
      "action",
      "email",
      "department",
      "result",
    ];
    const columns: Row = {
      Appointments: ["patient", "doctor", "time", "token", "status", "date"],
      Billing: ["patient", "service", "total", "paid", "balance", "status"],
      Payments: ["patient", "bill", "method", "amount", "cashier", "created"],
      Patients: ["name", "uhid", "age", "gender", "mobile", "branch"],
      Admissions: ["ward", "room", "bed", "status", "patient", "rate"],
      Laboratory: ["patient", "test", "status", "flag", "result", "sample"],
      Pharmacy: ["medicine", "batch", "quantity", "expiry", "price", "rack"],
      Stores: ["item", "store", "quantity", "reorder", "cost"],
      OPD: ["patient", "doctor", "status", "diagnosis", "prescription"],
      Administration: ["email", "role", "branch", "active", "hospitalName"],
      Doctors: ["name", "department", "qualification", "fee", "start", "end"],
      Audit: ["actor", "action", "branch", "created"],
    };
    const keys =
      columns[items[0]?.kind] && page !== "Alerts"
        ? (columns[items[0].kind] as string[])
        : fieldsFor(items)
            .sort(
              (a, b) =>
                Number(priority.includes(b)) - Number(priority.includes(a)),
            )
            .slice(0, 6);
    return (
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {keys.map((k) => (
                <th key={k} data-key={k}>
                  {label(k)}
                </th>
              ))}
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((r) => (
              <tr key={r.id}>
                {keys.map((k) => (
                  <td key={k}>
                    {(k === "patient" || k === "name") && (
                      <i
                        className={
                          "avatar av" +
                          (String(r.patient || r.id).charCodeAt(
                            String(r.patient || r.id).length - 1,
                          ) %
                            4)
                        }
                      >
                        {fmt(k, r[k])
                          .split(" ")
                          .slice(0, 2)
                          .map((x) => x[0])
                          .join("")}
                      </i>
                    )}
                    <span
                      className={k === "status" ? "badge" : ""}
                      data-status={k === "status" ? r[k] : undefined}
                    >
                      {fmt(k, r[k])}
                    </span>
                  </td>
                ))}
                <td>
                  <button className="link" onClick={() => open("Details", r)}>
                    View
                  </button>
                  {actions(r)
                    .filter(
                      (a) => permit(user.role, a) && r.email !== user.email,
                    )
                    .map((a) => (
                      <button
                        className="link"
                        key={a}
                        onClick={() => open(a, r)}
                      >
                        {a}
                      </button>
                    ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  const a = modal?.a,
    r = modal?.r;
  const spec = (
    (fields[a] || "") + (a === "Order test" && !r ? " patient" : "")
  )
    .split(" ")
    .filter(Boolean);
  function details(x: Row) {
    return (
      <section key={x.id}>
        <h3>
          {x.kind} · {x.id}
        </h3>
        {Object.keys(x).map((k) => (
          <div className="line" key={k}>
            <small>{label(k)}</small>
            {fmt(k, x[k])}
          </div>
        ))}
      </section>
    );
  }
  const summaries: Row = {
    Patients: "Hospital-wide directory across both branches",
    Appointments: "Scheduled visits and walk-ins today",
    Laboratory: "Orders waiting for testing or approval",
    Billing: "Payments less refunds today",
    Admissions: "Clean, unoccupied beds",
    OPD: "Consultations in progress",
    Pharmacy: "Medicine batches on record",
    Stores: "Items across branch stores",
  };
  const activeQueue = queue.filter((x) =>
    ["In consultation", "Checked in", "Booked"].includes(x.status),
  );
  return (
    <div className="app">
      <aside className={menu ? "show" : ""}>
        {brand}
        <small>WORKSPACE</small>
        {["Dashboard", ...modules].map((m, i) => {
          const Icon = icons[i];
          return !i || can(m) ? (
            <button
              key={m}
              className={m === page ? "selected" : ""}
              onClick={() => go(m)}
            >
              <Icon />
              {m}
            </button>
          ) : null;
        })}
        <small>
          {hospitalNames[h]} · {branch}
        </small>
      </aside>
      <main>
        <header>
          <button className="mobile" onClick={() => N(!menu)}>
            <Menu />
          </button>
          <Building2 />
          <b>{hospitalNames[h]}</b>
          <select
            disabled={user.branch !== "Both"}
            value={branch}
            onChange={(e) => {
              localStorage.branch = e.target.value;
              B(e.target.value);
              go("Dashboard");
              S({ ...state, rows: [] });
            }}
          >
            <option>Central</option>
            <option>North</option>
          </select>
          {can("Patients") && (
            <button
              onClick={() => {
                go("Patients");
                setTimeout(() =>
                  document.querySelector<HTMLInputElement>("#search")?.focus(),
                );
              }}
            >
              <Search />
              Patients · Ctrl K
            </button>
          )}
          <div className="push" />
          <button onClick={() => go("Alerts")}>
            <Bell />
            {alerts.length}
          </button>
          <button onClick={() => go("Account")}>{user.role}</button>
          <button
            aria-label="Sign out"
            onClick={async () => {
              await api("logout");
              localStorage.removeItem("hospital");
              location.reload();
            }}
          >
            <LogOut />
          </button>
        </header>
        <article key={page}>
          <div
            className={"bar heading " + (page === "Dashboard" ? "hero" : "")}
            onPointerMove={(e) => {
              const el = e.currentTarget;
              el.style.setProperty(
                "--pan",
                (e.clientX / el.clientWidth - 0.5) * 9 + "px",
              );
            }}
          >
            {page === "Dashboard" && <Harbor />}
            <div>
              <small>
                {new Date().toLocaleDateString("en-IN", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}
              </small>
              <h1>{page === "Dashboard" ? "Hospital overview" : page}</h1>
            </div>
            <div className="push" />
            {(
              create[page] ||
              (page === "Dashboard" ? ["Register patient", "Walk in"] : [])
            )
              .filter((a) => permit(user.role, a))
              .map((a) => (
                <button key={a} onClick={() => open(a)}>
                  <Plus />
                  {a}
                </button>
              ))}
          </div>
          {!modal && <strong>{error}</strong>}
          {page === "Dashboard" ? (
            <>
              <div className="cards">
                {cards.slice(0, 4).map(([m, title, value], i) => {
                  const Icon = icons[modules.indexOf(String(m)) + 1];
                  return (
                    <button
                      key={m}
                      title={summaries[m]}
                      onClick={() => go(String(m))}
                      onPointerMove={(e) => {
                        const el = e.currentTarget,
                          rect = el.getBoundingClientRect();
                        el.style.setProperty("--x", e.clientX - rect.x + "px");
                        el.style.setProperty("--y", e.clientY - rect.y + "px");
                      }}
                    >
                      <span className={"tint c" + (i % 4)}>
                        <Icon />
                      </span>
                      <ArrowUpRight />
                      <small>{title}</small>
                      <b>{value}</b>
                      <em>{summaries[m]}</em>
                    </button>
                  );
                })}
              </div>
              <div className="split">
                {can("Patients") && (
                  <Trend rows={list("Patients")} branch={branch} />
                )}
                {can("Admissions") && (
                  <Census beds={list("Admissions")} go={go} />
                )}
              </div>
              {can("Appointments") && (
                <section>
                  <div className="bar">
                    <h3>Today's queue</h3>
                    <div className="push" />
                    <button className="link" onClick={() => go("Appointments")}>
                      All appointments →
                    </button>
                  </div>
                  {table(activeQueue)}
                </section>
              )}
              <div className="split">
                <section>
                  <h3>Department activity</h3>
                  {cards.slice(4).map(([m, title, value]) => (
                    <button
                      key={m}
                      className="dept"
                      onClick={() => go(String(m))}
                    >
                      {title}
                      <b>{value} ↗</b>
                    </button>
                  ))}
                  {cards.length <= 4 && (
                    <p>{activeQueue.length} active appointments visible</p>
                  )}
                </section>
                <section>
                  <h3>Needs attention</h3>
                  {alerts.length ? (
                    alerts.slice(0, 5).map((x) => (
                      <button
                        key={x.id}
                        className="dept"
                        onClick={() => open("Details", x)}
                      >
                        {x.test || x.medicine || x.item}
                        <b>
                          {x.flag ||
                            (x.quantity < 5 ? "Low stock" : "Check batch")}{" "}
                          ↗
                        </b>
                      </button>
                    ))
                  ) : (
                    <p className="empty">No open alerts</p>
                  )}
                </section>
              </div>
            </>
          ) : page === "Account" ? (
            <section>
              <h3>{user.email}</h3>
              <p>
                {user.role} · {branch} · MFA {user.mfa ? "enabled" : "off"}
              </p>
              <button onClick={() => open("Change password")}>
                Change password
              </button>{" "}
              {!user.mfa && (
                <button
                  onClick={async () =>
                    M({
                      a: "Enable MFA",
                      version: state.version,
                      ...(await api("setup")),
                    })
                  }
                >
                  Enable MFA
                </button>
              )}
            </section>
          ) : (
            <>
              <section>
                <div className="bar">
                  {page === "Reports" && (
                    <select value={current} onChange={(e) => R(e.target.value)}>
                      {sources.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  )}
                  <input
                    id="search"
                    placeholder="Search records…"
                    value={query}
                    onChange={(e) => Q(e.target.value)}
                  />
                  {[
                    "Reports",
                    "Billing",
                    "Patients",
                    "Laboratory",
                    "OPD",
                  ].includes(page) && (
                    <>
                      <input
                        type="date"
                        aria-label="From"
                        value={from}
                        onChange={(e) => F(e.target.value)}
                      />
                      <input
                        type="date"
                        aria-label="To"
                        value={to}
                        onChange={(e) => T(e.target.value)}
                      />
                      <button
                        hidden={page !== "Reports"}
                        style={page !== "Reports" ? { display: "none" } : {}}
                        onClick={download}
                      >
                        <Download />
                        Excel
                      </button>
                    </>
                  )}
                  <button className="link" onClick={() => window.print()}>
                    <Printer />
                    Print
                  </button>
                </div>
                {table(filtered)}
              </section>
              {page === "Administration" && (
                <section>
                  <h3>Subscription estimates</h3>
                  <p>
                    Indicative monthly pricing per hospital · INR · no active
                    billing or enforced quotas
                  </p>
                  <div className="plans">
                    {[
                      [
                        "Clinic",
                        "2,499",
                        "1 branch · 10 users",
                        "OPD and billing",
                      ],
                      [
                        "Hospital",
                        "6,999",
                        "2 branches · 40 users",
                        "All departments",
                      ],
                      [
                        "Network",
                        "14,999",
                        "5 branches · 120 users",
                        "All departments and group reports",
                      ],
                    ].map(([title, cost, limit, features]) => (
                      <div key={title}>
                        <h3>{title}</h3>
                        <h2>₹{cost}</h2>
                        <p>{limit}</p>
                        <small>{features}</small>
                      </div>
                    ))}
                  </div>
                </section>
              )}
              {(related[page] || []).map((m: string) => (
                <section key={m}>
                  <h3>{m}</h3>
                  {table(list(m))}
                </section>
              ))}
            </>
          )}
        </article>
      </main>
      {modal && (
        <div className="overlay">
          <form role="dialog" aria-label={a} onSubmit={submit}>
            <div className="bar">
              <h2>{a}</h2>
              <div className="push" />
              <button
                type="button"
                className="link"
                aria-label="Close"
                onClick={() => {
                  M(undefined);
                  E("");
                }}
              >
                <X />
              </button>
            </div>
            {a === "Details" ? (
              <>
                {details(r)}
                {r.kind === "Patients" &&
                  rows.filter((x) => x.patient === r.id).map(details)}
                <button type="button" onClick={() => window.print()}>
                  Print record
                </button>
              </>
            ) : (
              <>
                {r && (
                  <p>
                    {r.id} ·{" "}
                    {lookup(r.patient)?.name || r.name || r.email || r.item}{" "}
                    {r.balance != null && rs(r.balance)}
                  </p>
                )}
                {modal.secret && (
                  <div className="mfa-secret" role="status">
                    <strong>Authenticator setup key</strong>
                    <p>A production deployment should provide this enrollment through HTTPS and a QR code. This local demo keeps the fallback key masked by default.</p>
                    <code>{modal.revealSecret ? modal.secret : "••••••••••••••••••••••••"}</code>
                    <button type="button" className="link" onClick={() => M({ ...modal, revealSecret: !modal.revealSecret })}>
                      {modal.revealSecret ? "Hide setup key" : "Reveal setup key once"}
                    </button>
                    <small>Never share this key or place it in a screenshot. It grants access to future authenticator codes.</small>
                  </div>
                )}
                <div className="grid">
                  {spec.map((raw) => {
                    const k = raw.replace("?", ""),
                      source = (
                        {
                          patient: "Patients",
                          doctor: "Doctors",
                          destination: "Admissions",
                        } as Row
                      )[k];
                    const type = /password/i.test(k)
                      ? "password"
                      : ["date", "expiry", "followUp"].includes(k)
                        ? "date"
                        : ["time", "start", "end"].includes(k)
                          ? "time"
                          : "text";
                    return (
                      <label key={k}>
                        {label(k)}
                        {raw.endsWith("?") ? "" : " *"}
                        {source || options[k] ? (
                          <select name={k} required={!raw.endsWith("?")}>
                            {source ? (
                              <>
                                <option value="">Choose…</option>
                                {list(source)
                                  .filter(
                                    (x) =>
                                      k !== "destination" ||
                                      x.status === "Available",
                                  )
                                  .map((x) => (
                                    <option key={x.id} value={x.id}>
                                      {names(x)} {x.uhid}
                                    </option>
                                  ))}
                              </>
                            ) : (
                              options[k].map((x) => (
                                <option key={x}>{x}</option>
                              ))
                            )}
                          </select>
                        ) : (
                          <input
                            name={k}
                            type={type}
                            required={!raw.endsWith("?")}
                            defaultValue={
                              (a === "Save draft" ? r[k] : undefined) ??
                              (
                                {
                                  date: day(),
                                  duration: 15,
                                  start: "09:00",
                                  end: "18:00",
                                  days: 7,
                                } as Row
                              )[k]
                            }
                          />
                        )}
                      </label>
                    );
                  })}
                </div>
                <strong>{error}</strong>
                <button disabled={busy}>
                  {busy ? "Saving…" : "Confirm " + a.toLowerCase()}
                </button>
              </>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
