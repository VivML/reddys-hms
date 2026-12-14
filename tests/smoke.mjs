import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
const port = 4500 + Math.floor(Math.random() * 1000),
  base = "http://127.0.0.1:" + port;
const proc = spawn(
  process.execPath,
  ["--import", "tsx", "apps/api/server.ts"],
  {
    env: {
      ...process.env,
      DATABASE_URL: "",
      HMS_MEMORY: "1",
      PORT: String(port),
      DEMO_PASSWORD: "HarborDemo!26",
    },
    stdio: ["ignore", "pipe", "inherit"],
  },
);
try {
  await Promise.race([
    once(proc.stdout, "data"),
    once(proc, "exit").then(() => {
      throw Error("Server stopped");
    }),
  ]);
  async function login(h = "BAY", email = "demo@demo.test") {
    let cookie = "";
    async function api(op = "read", extra = {}) {
      const res = await fetch(base + "/api/v1", {
        method: "POST",
        headers: { "x-hms": "1", "Content-Type": "application/json", cookie },
        body: JSON.stringify({ h, op, ...extra }),
      });
      cookie = res.headers.get("set-cookie")?.split(";")[0] || cookie;
      const x = await res.json();
      if (!res.ok) throw Error(x.error);
      return x;
    }
    await api("login", { data: { email, password: "HarborDemo!26" } });
    return api;
  }
  const api = await login(),
    elm = await login("ELM"),
    desk = await login("BAY", "receptionist@demo.test");
  let s = await api();
  const rows = (k) => s.rows.filter((x) => x.kind === k),
    last = (k) => rows(k).at(-1);
  async function write(action, data = {}, id) {
    await api("write", { action, data, id, version: s.version });
    s = await api();
  }
  await assert.rejects(
    desk("write", { action: "New bill", version: s.version }),
    /denied/,
  );
  await assert.rejects(desk("read", { branch: "North" }), /denied/);
  await write("Register patient", {
    name: "Demo Person",
    age: "20",
    gender: "Female",
    mobile: "0000000000",
  });
  const patient = last("Patients").id,
    doctor = last("Doctors").id;
  assert(!(await elm()).rows.some((x) => x.name === "Demo Person"));
  assert(
    (await api("read", { branch: "North" })).rows.some(
      (x) => x.name === "Demo Person",
    ),
  );
  console.log("PASS hospital, branch and permission boundaries");
  const book = {
    action: "Book appointment",
    version: s.version,
    data: { patient, doctor, date: "2099-05-10", time: "10:00" },
  };
  const race = await Promise.allSettled([
    desk("write", book),
    api("write", book),
  ]);
  assert.equal(race.filter((x) => x.status === "fulfilled").length, 1);
  s = await api();
  await assert.rejects(write(book.action, book.data), /already booked/);
  await write("Walk in", { patient, doctor });
  const call = {
    action: "Call",
    id: last("Appointments").id,
    version: s.version,
  };
  const nurse1 = await login("BAY", "nurse@demo.test"),
    nurse2 = await login("BAY", "nurse@demo.test");
  const calls = await Promise.allSettled([
    nurse1("write", call),
    nurse2("write", call),
  ]);
  assert.equal(calls.filter((x) => x.status === "fulfilled").length, 1);
  s = await api();
  const visit = last("OPD").id;
  await write(
    "Vitals",
    {
      temperature: 37,
      pulse: 70,
      pressure: "120/80",
      oxygen: 98,
      weight: 60,
      height: 170,
    },
    visit,
  );
  await write("Mark error", {}, visit);
  assert(last("OPD").vitals[0].error);
  await write("Radiology", { investigation: "Demo imaging" }, visit);
  await write("Save draft", { complaint: "demo", diagnosis: "demo" }, visit);
  await write(
    "Order test",
    { test: "Example", priority: "Routine", price: 250 },
    visit,
  );
  await assert.rejects(
    desk("write", { action: "Sign & complete", version: s.version, id: visit }),
    /denied/,
  );
  await write("Sign & complete", {}, visit);
  await assert.rejects(write("Save draft", {}, visit));
  await write("Amend", { correction: "demo", reason: "test" }, visit);
  assert.equal(rows("Billing").length, 2);
  const lab = last("Laboratory").id;
  const tech = await login("BAY", "labtechnician@demo.test"),
    pathologist = await login("BAY", "pathologist@demo.test");
  for (const a of [
    "Collect sample",
    "Receive sample",
    "Enter result",
    "Approve",
    "Record call",
  ]) {
    const request = {
      action: a,
      data: { result: "test", flag: "Critical", contact: "demo" },
      id: lab,
      version: s.version,
    };
    if (a === "Approve") await assert.rejects(tech("write", request), /denied/);
    if (a === "Record call")
      assert(
        last("Laboratory").flag === "Critical" && !last("Laboratory").contact,
      );
    await (a === "Approve" ? pathologist : tech)("write", request);
    s = await api();
  }
  assert.equal(last("Laboratory").contact, "demo");
  console.log(
    "PASS slot collision, walk-in, immutable consultation, laboratory and unique charges",
  );
  const b = last("Billing"),
    version = s.version;
  await write(
    "Collect",
    { method: "Cash", amount: 300, secondAmount: 200, secondMethod: "UPI" },
    b.id,
  );
  await assert.rejects(
    api("write", { action: "Collect", id: b.id, version }),
    /changed/,
  );
  assert.equal(last("Billing").balance, 0);
  for (const expiry of ["2099-01-01", "2098-01-01"])
    await write("Receive batch", {
      medicine: "Demo",
      batch: expiry,
      barcode: "123",
      expiry,
      quantity: 2,
      cost: 2,
      mrp: 4,
      price: 3,
      supplier: "Test",
      rack: 1,
      gst: 0,
      scheduleH: "No",
    });
  await write("Sell", { medicine: "Demo", patient, quantity: 3 });
  assert.equal(last("Pharmacy").quantity, 0);
  await assert.rejects(
    write("Sell", { medicine: "Demo", patient, quantity: 2 }),
  );
  const bed = last("Admissions").id;
  await write("Admit", { patient, doctor, diagnosis: "Test" }, bed);
  await assert.rejects(
    write(
      "Admit",
      { patient: rows("Patients")[0].id, doctor, diagnosis: "demo" },
      bed,
    ),
  );
  await write("Start discharge", { summary: "Demo" }, bed);
  await assert.rejects(write("Discharge", {}, bed), /Settle/);
  for (const bill of rows("Billing").filter((x) => x.balance))
    await write(
      "Collect",
      { method: "Cash", amount: bill.balance / 100 },
      bill.id,
    );
  await write("Discharge", {}, bed);
  await write("Ready", {}, bed);
  await write("Close drawer", { counted: 1759 });
  assert.equal(last("Closings").variance, 0);
  await write("Requisition", {
    item: "Towel",
    quantity: 2,
    cost: 10,
    supplier: "Test",
    store: "A",
  });
  for (const a of ["Approve PO", "Receive PO"])
    await write(a, {}, last("Purchases").id);
  await assert.rejects(write("Receive PO", {}, last("Purchases").id));
  assert.equal(last("Stores").quantity, 2);
  console.log(
    "PASS split payment, retry protection, FEFO, discharge, drawer and procurement",
  );
  await write("Move", { store: "B", quantity: 1 }, last("Stores").id);
  await write("Count", { quantity: 3, reason: "demo" }, last("Stores").id);
  await write("Consume", { quantity: 1, department: "OPD" }, last("Stores").id);
  assert.equal(last("Stores").quantity, 2);
  await write("Receive stock", {
    store: "B",
    quantity: 2,
    item: "Towel",
    cost: 10,
    supplier: "Test",
    reorder: 1,
  });
  assert.equal(last("Stores").quantity, 4);
  await write("New bill", { patient, service: "Demo", price: 100 });
  const bill = last("Billing").id;
  await write("Collect", { method: "Cash", amount: 100 }, bill);
  await assert.rejects(write("Refund", { amount: 101, reason: "demo" }, bill));
  await write("Refund", { amount: 50, reason: "demo" }, bill);
  assert.equal(last("Billing").balance, 5000);
  await write("Add bed", {
    ward: "East",
    room: "2",
    bed: "A",
    rate: 100,
    restriction: "Female",
  });
  const newBed = last("Admissions").id;
  await write("Admit", { patient, doctor, diagnosis: "Test" }, bed);
  await assert.rejects(
    write("Admit", { patient, doctor, diagnosis: "Test" }, newBed),
  );
  await write("Round", { notes: "demo", diet: "demo" }, bed);
  await write("Transfer", { destination: newBed }, bed);
  assert.equal(last("Admissions").patient, patient);
  assert.equal(last("Stays").beds.length, 2);
  await write("Add doctor", {
    name: "Dr Test",
    department: "OPD",
    qualification: "Test",
    fee: 100,
    followUpFee: 50,
    days: 10,
    duration: 15,
    start: "09:00",
    end: "19:00",
  });
  await write("Waitlist", { patient, doctor, date: "2099-05-11" });
  const wait = last("Appointments").id;
  await write("Reschedule", { date: "2099-05-12", time: "11:00" }, wait);
  await write("Cancel", {}, wait);
  await write(
    "No show",
    {},
    rows("Appointments").find((x) => x.status === "Booked").id,
  );
  await write(
    "Check in",
    {},
    rows("Appointments").find(
      (x) => x.status === "Booked" && x.date !== "2099-05-10",
    ).id,
  );
  await assert.rejects(
    write("Register patient", {
      name: "Demo Person",
      age: 20,
      gender: "Female",
      mobile: "0000000000",
    }),
    /duplicate/,
  );
  await write("Configure", {
    hospitalName: "Test",
    address: "Test",
    prefix: "TT",
  });
  const email = "temp@demo.test";
  await write("Create staff", {
    email,
    role: "Nurse",
    branch: "Central",
    password: "HarborDemo!26",
  });
  const nurse = await login("BAY", email);
  await write("Deactivate", {}, email);
  await assert.rejects(nurse(), /Sign in/);
  await write("Activate", {}, email);
  const staff = await login("BAY", email);
  const { TOTP, Secret } = await import("otpauth");
  const { secret } = await staff("setup");
  const totp = new TOTP({ secret: Secret.fromBase32(secret) });
  await staff("write", {
    action: "Enable MFA",
    data: { code: totp.generate() },
    version: s.version,
  });
  await assert.rejects(login("BAY", email));
  await staff("login", {
    data: { email, password: "HarborDemo!26", code: totp.generate() },
  });
  await staff("write", {
    action: "Change password",
    data: { currentPassword: "HarborDemo!26", password: "NewDemoOnly!26" },
    version: (await staff()).version,
  });
  await assert.rejects(staff(), /Sign in/);
  console.log(
    "PASS stock movements, refunds, transfers, queue transitions, duplicate warning, deactivation, TOTP and password revocation",
  );
  s = await api();
  const sale = {
    action: "Sell",
    data: { medicine: "Demo", patient, quantity: 1 },
    version: s.version,
  };
  const pharm = await login("BAY", "pharmacist@demo.test");
  const sales = await Promise.allSettled([
    api("write", sale),
    pharm("write", sale),
  ]);
  assert.equal(sales.filter((x) => x.status === "fulfilled").length, 1);
  const north = await api("read", { branch: "North" });
  assert(
    !north.rows.some(
      (r) =>
        ["Billing", "Payments", "Pharmacy", "Appointments"].includes(r.kind) &&
        r.branch !== "North",
    ),
  );
  await assert.rejects(api("read", { h: "ELM" }), /Sign in/);
  assert.equal(
    (await api()).rows
      .filter((x) => x.kind === "Pharmacy")
      .reduce((q, x) => q + x.quantity, 0),
    0,
  );
  console.log(
    "PASS independent sessions, single queue claim, laboratory role separation, cross-hospital denial, last unit race",
  );
  if (process.env.BROWSER_TEST) {
    const { chromium } = await import("playwright");
    const browser = await chromium.launch({
      channel: "msedge",
      headless: true,
      timeout: 15000,
    });
    try {
      const p = await browser.newPage();
      p.setDefaultTimeout(8000);
      p.on("pageerror", console.error);
      await p.goto(base);
      await p.locator("[name=password]").fill("HarborDemo!26");
      await p.getByText("Sign in →").click();
      await p.getByText("Hospital overview").waitFor();
      await p.getByText("Register patient", { exact: true }).click();
      await p.locator("[name=name]").fill("Browser Demo");
      await p.locator("[name=age]").fill("22");
      await p.locator("[name=mobile]").fill("0000000012");
      await p.getByText("Confirm register patient").click();
      await p.locator(".overlay").waitFor({ state: "hidden" });
      await p.setViewportSize({ width: 375, height: 812 });
      await p.locator(".mobile").click();
      await p.locator("aside").getByText("Patients", { exact: true }).click();
      await p.getByText("Browser Demo").waitFor();
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      console.log("PASS Edge desktop registration and mobile directory");
    } finally {
      await browser.close();
    }
  }
} finally {
  proc.kill();
}
