import {
  actions,
  create,
  day,
  fields,
  options,
  permit,
  type Row,
} from "../shared";
export function ensure(ok: any, msg = "Invalid request") {
  if (!ok) throw new Error(msg);
}
export function money(v: string) {
  ensure(
    /^\d{1,8}(\.\d{1,2})?$/.test(v),
    "Enter a positive amount with up to two decimals",
  );
  return Math.round(Number(v) * 100);
}
export function apply(
  rows: Row[],
  user: Row,
  branch: string,
  a: string,
  id: string,
  input: Row,
) {
  const changed: Row[] = [];
  const local = rows.filter(
    (r) =>
      r.branch === branch || ["Patients", "Administration"].includes(r.kind),
  );
  const old = local.find((r) => r.id === id);
  ensure(permit(user.role, a), "Permission denied");
  ensure(
    old ? actions(old).includes(a) : Object.values(create).flat().includes(a),
    "Action unavailable",
  );
  const f: Row = {};
  const spec =
    (fields[a] || "") + (a === "Order test" && !old ? " patient" : "");
  for (let k of spec.split(" ").filter(Boolean)) {
    const optional = k.endsWith("?");
    k = k.replace("?", "");
    const v = String(input[k] ?? "").trim();
    ensure((optional || v) && v.length <= 2000, "Check " + k);
    if (options[k] && v) ensure(options[k].includes(v));
    if (v) f[k] = v;
  }
  const today = day(),
    at = new Date().toISOString();
  const cfg = local.find((r) => r.kind === "Administration" && r.hospitalName);
  const save = (r: Row) => {
    changed.push({ ...r, updated: at });
    return r;
  };
  const add = (kind: string, data: Row) =>
    save({
      kind,
      id:
        kind.slice(0, 3).toUpperCase() +
        "-" +
        String(rows.length + changed.length + 1001),
      branch,
      created: at,
      ...data,
    });
  const update = (x: Row) => save({ ...old, ...x });
  const find = (kind: string, key: string) => {
    const x = local.find((t) => t.id === key && t.kind === kind);
    ensure(x, "Select a valid " + kind + " record");
    return x!;
  };
  const patient = f.patient || old?.patient,
    doctor = f.doctor || old?.doctor;
  if (patient) find("Patients", patient);
  const bill = (service: string, total: number, paid = 0) => {
    ensure(total > 0, "Price must be positive");
    const b = add("Billing", {
      patient,
      service,
      total,
      paid,
      balance: total - paid,
      status: paid ? "Paid" : "Due",
    });
    if (paid)
      add("Payments", {
        bill: b.id,
        patient,
        amount: paid,
        method: "Cash",
        cashier: user.email,
      });
    return b;
  };
  const qty = Number(f.quantity);
  if (f.quantity)
    ensure(
      Number.isSafeInteger(qty) &&
        qty >= (a === "Count" ? 0 : 1) &&
        qty < 100000,
      "Invalid quantity",
    );
  const r = old!;
  function stock(data: Row, n: number) {
    const item = local.find(
      (x) =>
        x.kind === "Stores" && x.store === data.store && x.item === data.item,
    );
    const record = {
      item: data.item,
      store: data.store,
      quantity: n + (item?.quantity || 0),
      cost: data.cost,
      supplier: data.supplier,
      reorder: data.reorder || 0,
    };
    if (item) save({ ...item, ...record });
    else add("Stores", record);
  }
  switch (a) {
    case "Configure":
      cfg ? save({ ...cfg, ...f }) : add("Administration", f);
      break;
    case "Register patient": {
      ensure(
        /^\+?[0-9]{7,15}$/.test(f.mobile) &&
          /^\d{1,3}$/.test(f.age) &&
          +f.age < 130,
        "Check age and mobile",
      );
      if (
        rows.some(
          (x) =>
            x.kind === "Patients" &&
            x.name.toLowerCase() === f.name.toLowerCase() &&
            x.mobile === f.mobile,
        )
      )
        ensure(
          f.confirmDuplicate === "YES",
          "Possible duplicate. Type YES in Confirm duplicate to proceed.",
        );
      delete f.confirmDuplicate;
      add("Patients", {
        ...f,
        uhid: (cfg?.prefix || "UH") + String(rows.length + 1001),
      });
      break;
    }
    case "Add doctor":
      money(f.fee);
      money(f.followUpFee);
      ensure(+f.duration > 0 && +f.days >= 0 && f.start < f.end);
      add("Doctors", f);
      break;
    case "Book appointment":
    case "Walk in":
    case "Waitlist":
    case "Reschedule": {
      const d = find("Doctors", doctor);
      const date = f.date || today;
      ensure(date >= today, "Choose today or later");
      const other = local.filter(
        (x) =>
          x.kind === "Appointments" && x.doctor === doctor && x.date === date,
      );
      if (f.time) {
        const mins = (s: string) => +s.slice(0, 2) * 60 + +s.slice(3);
        ensure(
          f.time >= d.start &&
            mins(f.time) + Number(d.duration) <= mins(d.end) &&
            (mins(f.time) - mins(d.start)) % d.duration === 0,
          "Outside doctor schedule or slot interval",
        );
        ensure(
          !other.some(
            (x) =>
              x.id !== id &&
              x.time === f.time &&
              !["Cancelled", "No show"].includes(x.status),
          ),
          "Slot already booked",
        );
      }
      const data = {
        patient,
        doctor,
        date,
        time: f.time || "",
        token:
          old && old.date === date
            ? old.token
            : 1 + other.reduce((max, x) => Math.max(max, x.token), 0),
        status:
          a === "Walk in"
            ? "Checked in"
            : a === "Waitlist"
              ? "Waiting"
              : "Booked",
      };
      old ? update(data) : add("Appointments", data);
      break;
    }
    case "Check in":
      ensure(r.date === today, "Check in on appointment day");
      update({ status: "Checked in" });
      break;
    case "Cancel":
    case "No show":
      update({ status: a === "Cancel" ? "Cancelled" : a });
      break;
    case "Call":
      update({ status: "In consultation" });
      add("OPD", { patient, doctor, appointment: id, status: "Open" });
      break;
    case "Vitals":
      ensure(+f.height > 0 && +f.weight > 0);
      update({
        vitals: [
          ...(r.vitals || []),
          { ...f, bmi: (+f.weight / (+f.height / 100) ** 2).toFixed(1), at },
        ],
      });
      break;
    case "Mark error":
      update({
        vitals: r.vitals.map((v: Row, i: number) =>
          i === r.vitals.length - 1 ? { ...v, error: true } : v,
        ),
      });
      break;
    case "Save draft":
      update(f);
      break;
    case "Sign & complete": {
      const d = find("Doctors", doctor);
      const follow = rows.some(
        (x) =>
          x.kind === "OPD" &&
          x.patient === patient &&
          x.doctor === doctor &&
          x.signed &&
          Date.now() - Date.parse(x.signed) <= +d.days * 86400000,
      );
      update({ signed: at, by: user.email, status: "Completed" });
      save({ ...find("Appointments", r.appointment), status: "Completed" });
      const fee = money(follow ? d.followUpFee : d.fee);
      if (fee) bill(follow ? "Follow-up" : "Consultation", fee);
      break;
    }
    case "Amend":
      update({
        amendments: [...(r.amendments || []), { ...f, at, by: user.email }],
      });
      break;
    case "Radiology":
      add("Radiology", { patient, doctor, ...f, status: "Requested" });
      break;
    case "Order test":
      add("Laboratory", {
        ...f,
        patient,
        doctor,
        status: "Ordered",
        bill: bill(f.test, money(f.price)).id,
      });
      break;
    case "Collect sample":
      update({ sample: "S-" + id, status: "Collected" });
      break;
    case "Receive sample":
      update({ status: "Received" });
      break;
    case "Enter result":
      update({ ...f, status: "Review" });
      break;
    case "Approve":
      update({ status: "Reported", approvedBy: user.email });
      break;
    case "Record call":
      update({ ...f, calledAt: at });
      break;
    case "New bill":
      bill(f.service, money(f.price));
      break;
    case "Collect":
    case "Refund": {
      const n = money(f.amount),
        m = money(f.secondAmount || "0"),
        sign = a === "Refund" ? -1 : 1;
      ensure(
        n > 0 && n + m <= (sign === 1 ? r.balance : r.paid),
        "Amount exceeds available balance",
      );
      const paid = r.paid + sign * (n + m);
      update({
        paid,
        balance: r.total - paid,
        status: paid === r.total ? "Paid" : paid ? "Partial" : "Due",
      });
      for (const [amount, method] of [
        [n, f.method || "Cash"],
        [m, f.secondMethod || "UPI"],
      ])
        if (amount)
          add("Payments", {
            bill: id,
            patient,
            amount: sign * amount,
            method,
            cashier: user.email,
            reason: f.reason,
          });
      break;
    }
    case "Close drawer": {
      const mine = local.filter((x) => x.cashier === user.email);
      const last =
        mine.filter((x) => x.kind === "Closings").at(-1)?.created || "";
      const expected = mine
        .filter(
          (x) =>
            x.kind === "Payments" && x.method === "Cash" && x.created > last,
        )
        .reduce((s, x) => s + x.amount, 0);
      add("Closings", {
        cashier: user.email,
        expected,
        counted: money(f.counted),
        variance: money(f.counted) - expected,
      });
      break;
    }
    case "Receive batch":
      ensure(
        f.expiry >= today &&
          money(f.price) <= money(f.mrp) &&
          money(f.price) > 0 &&
          money(f.cost) >= 0 &&
          +f.gst >= 0,
        "Check expiry, cost and MRP",
      );
      add("Pharmacy", { ...f, quantity: qty });
      break;
    case "Sell": {
      let left = qty,
        total = 0;
      const lots: Row[] = [];
      const batches = local.filter(
        (x) => x.kind === "Pharmacy" && x.expiry >= today && x.quantity > 0,
      );
      const name =
        batches.find((x) => x.barcode === f.medicine)?.medicine || f.medicine;
      for (const x of batches
        .filter((x) => x.medicine.toLowerCase() === name.toLowerCase())
        .sort((x, y) => x.expiry.localeCompare(y.expiry))) {
        const n = Math.min(left, x.quantity);
        total += n * money(x.price);
        left -= n;
        lots.push({ batch: x.batch, quantity: n });
        save({ ...x, quantity: x.quantity - n });
        if (!left) break;
      }
      ensure(!left, "Insufficient unexpired stock");
      add("Sales", {
        patient,
        medicine: name,
        quantity: qty,
        lots,
        bill: bill(name, total, total).id,
        total,
      });
      break;
    }
    case "Add bed":
      money(f.rate);
      ensure(
        !local.some(
          (x) =>
            x.kind === "Admissions" &&
            x.ward === f.ward &&
            x.room === f.room &&
            x.bed === f.bed,
        ),
        "Duplicate bed",
      );
      add("Admissions", { ...f, status: "Available" });
      break;
    case "Admit":
    case "Transfer": {
      const target =
        old && a === "Transfer" ? find("Admissions", f.destination) : r;
      ensure(
        target.status === "Available" &&
          (target.restriction === "Any" ||
            target.restriction === find("Patients", patient).gender),
        "Ineligible bed",
      );
      find("Doctors", doctor);
      if (a === "Admit")
        ensure(
          !rows.some((x) => x.kind === "Admissions" && x.patient === patient),
          "Already admitted",
        );
      const stay =
        a === "Admit"
          ? add("Stays", {
              ...f,
              rounds: [],
              beds: [target.id],
              status: "Admitted",
            })
          : find("Stays", r.stay);
      if (a === "Transfer") {
        save({ ...stay, beds: [...stay.beds, target.id] });
        update({ status: "Cleaning", patient: null, stay: null, doctor: null });
      }
      save({ ...target, patient, doctor, stay: stay.id, status: "Occupied" });
      break;
    }
    case "Round": {
      const s = find("Stays", r.stay);
      save({ ...s, rounds: [...s.rounds, { ...f, at }] });
      break;
    }
    case "Start discharge": {
      const s = find("Stays", r.stay);
      save({ ...s, ...f, status: "Settling" });
      const nights =
        1 +
        (Date.parse(today) - Date.parse(day(Date.parse(s.created)))) / 86400000;
      if (+r.rate) bill("Bed " + r.bed, money(r.rate) * nights);
      update({ status: "Settlement" });
      break;
    }
    case "Discharge":
      ensure(
        !local.some(
          (x) => x.kind === "Billing" && x.patient === patient && x.balance,
        ),
        "Settle outstanding bills first",
      );
      save({ ...find("Stays", r.stay), status: "Discharged" });
      update({ status: "Cleaning", patient: null, stay: null, doctor: null });
      break;
    case "Ready":
      update({ status: "Available" });
      break;
    case "Receive stock":
      money(f.cost);
      stock(f, qty);
      break;
    case "Count":
      update({ quantity: qty, reason: f.reason });
      break;
    case "Move":
    case "Consume":
      ensure(
        qty <= r.quantity && r.store !== f.store,
        "Check stock or destination",
      );
      update({ quantity: r.quantity - qty });
      if (a === "Move") stock({ ...r, store: f.store }, qty);
      else add("Usage", { item: r.item, ...f });
      break;
    case "Requisition":
      money(f.cost);
      add("Purchases", { ...f, status: "Requested" });
      break;
    case "Approve PO":
      update({ status: "Approved" });
      break;
    case "Receive PO":
      stock(r, +r.quantity);
      update({ status: "Received" });
      break;
    default:
      throw Error("Unsupported operation");
  }
  return changed;
}
