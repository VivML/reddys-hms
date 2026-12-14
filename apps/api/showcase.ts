import { day, type Row } from "../shared";

// Pure generator. No filesystem, database or network access.
export function generate(h: string, branch: string, now = Date.now()) {
  const records: Row[] = [];
  const base = (h === "BAY" ? 0 : 500) + (branch === "Central" ? 0 : 250);
  const tag = h + branch[0];
  const key = (prefix: string, i: number) => tag + "-" + prefix + i;
  const stamp = (ago: number) => new Date(now - ago * 86400000).toISOString();
  const add = (kind: string, id: string, ago: number, data: Row) =>
    records.push({ kind, id, branch, created: stamp(ago), ...data });
  const first =
    "Aanya Vihaan Nisha Arjun Kavya Ishaan Priya Samir Diya Kabir Riya Kunal Meera Neil Anika Aditya Sneha Rohan Tara Aman Neha Ravi Leela Nikhil Saira".split(
      " ",
    );
  const last =
    "Kapoor Das Patel Rao Shah Sen Iyer Khan Singh Roy Mishra Sharma Verma Gupta Jain Nair Joshi Reddy Bose Menon Mehta Naidu Sethi Sinha Ali Ghosh Chawla Saha Bhat Gupta".split(
      " ",
    );
  const name = (i: number) =>
    first[i % 25] +
    " " +
    last[Math.floor(i / 25) % last.length] +
    " " +
    String.fromCharCode(65 + Math.floor(i / 750)) +
    ".";
  const departments = [
    "General medicine",
    "Cardiology",
    "Paediatrics",
    "Orthopaedics",
    "Dermatology",
    "ENT",
    "Neurology",
    "Ophthalmology",
  ];
  for (let i = 0; i < 5; i++)
    add("Doctors", key("D", i), 90, {
      name: "Dr. " + name(1100 + base / 10 + i),
      department: departments[(i + base / 50) % 8],
      qualification: "MBBS",
      fee: "600",
      followUpFee: "250",
      days: 10,
      start: "08:00",
      end: "19:00",
      duration: 15,
    });
  const ageDays = (i: number) =>
    i < 54
      ? [0, 1, 2, 3, 4, 5, 6][
          [11, 17, 27, 32, 40, 44, 54].findIndex((x) => i < x)
        ]
      : 7 + ((i * 17) % 83);
  for (let i = 0; i < 250; i++) {
    const age = ageDays(i);
    add("Patients", key("P", i), age, {
      uhid: h + "-" + (10000 + base + i),
      name: name(base + i),
      age: 5 + ((i * 11) % 76),
      gender: i % 2 ? "Male" : "Female",
      mobile: "000000" + String(base + i).padStart(4, "0"),
    });
  }
  for (let i = 0; i < 500; i++) {
    const j = i % 250,
      patient = key("P", j),
      doctor = key("D", i % 5);
    const ago = i < 250 ? ageDays(j) : Math.floor(ageDays(j) * 0.7);
    const status =
      i < 4
        ? "Checked in"
        : i < 6
          ? "In consultation"
          : i < 11
            ? "Booked"
            : i < 384
              ? "Completed"
              : i % 2
                ? "Cancelled"
                : "No show";
    const slot = records.filter(
      (r) =>
        r.kind === "Appointments" &&
        r.date === day(now - ago * 86400000) &&
        r.doctor === doctor,
    ).length;
    const time =
      String(8 + Math.floor(slot / 4)).padStart(2, "0") +
      ":" +
      String((slot % 4) * 15).padStart(2, "0");
    add("Appointments", key("A", i), ago, {
      patient,
      doctor,
      date: day(now - ago * 86400000),
      time,
      token: slot + 1,
      status,
    });
    if (status !== "Completed" && status !== "In consultation") continue;
    const signed = status === "Completed";
    add("OPD", key("V", i), ago, {
      patient,
      doctor,
      appointment: key("A", i),
      status: signed ? "Completed" : "Open",
      ...(signed
        ? {
            complaint: "Routine review",
            diagnosis: "Demonstration visit",
            signed: stamp(ago),
            by: "doctor@demo.test",
            advice: "Review scheduled",
          }
        : {}),
    });
    if (!signed) continue;
    const charge = (
      code: string,
      service: string,
      total: number,
      paid: boolean,
    ) => {
      const bill = key(code, i);
      add("Billing", bill, ago, {
        patient,
        service,
        total,
        paid: paid ? total : 0,
        balance: paid ? 0 : total,
        status: paid ? "Paid" : "Due",
      });
      if (paid)
        add("Payments", key("R" + code, i), ago, {
          patient,
          bill,
          amount: total,
          method: ["UPI", "Cash", "Card"][i % 3],
          cashier: "billingexecutive@demo.test",
        });
      return bill;
    };
    charge("B", "Consultation", 60000, i % 17 !== 0);
    if (i <= 135) {
      const test = ["CBC", "Thyroid panel", "Lipid profile", "Glucose"][i % 4],
        status =
          i < 14
            ? "Ordered"
            : i < 16
              ? "Collected"
              : i < 18
                ? "Received"
                : i < 20
                  ? "Review"
                  : "Reported";
      add("Laboratory", key("L", i), ago, {
        patient,
        doctor,
        test,
        priority: i % 7 ? "Routine" : "Urgent",
        bill: charge("T", test, 45000, i % 13 !== 0),
        status,
        ...(status !== "Ordered" ? { sample: key("S", i) } : {}),
        ...(i >= 18
          ? {
              result: "Synthetic result",
              flag: i === 18 ? "Critical" : "Normal",
            }
          : {}),
        ...(i >= 20 ? { approvedBy: "pathologist@demo.test" } : {}),
      });
    }
  }
  for (let i = 0; i < 25; i++) {
    const patient = key("P", 150 + i),
      doctor = key("D", i % 5),
      bed = key("BEd", i % 20),
      stay = key("ST", i);
    const active = i < 12;
    add("Stays", stay, active ? 1 : 3, {
      patient,
      doctor,
      beds: [bed],
      rounds: [],
      diagnosis: "Observation",
      status: active ? "Admitted" : "Discharged",
      ...(!active ? { summary: "Demo stay complete" } : {}),
    });
    if (i < 20)
      add("Admissions", bed, 90, {
        ward: i < 10 ? "East" : "West",
        room: 100 + Math.floor(i / 2),
        bed: i % 2 ? "B" : "A",
        rate: "1200",
        restriction: "Any",
        status: active ? "Occupied" : "Available",
        ...(active ? { patient, doctor, stay } : {}),
      });
  }
  for (let i = 0; i < 100; i++) {
    const n = i % 50,
      medicine =
        ["Paracetamol", "Cetirizine", "Saline", "ORS", "Zinc"][n % 5] +
        " · Demo " +
        (1 + Math.floor(n / 5)),
      supplier = "Supplier " + (1 + (i % 5));
    add("Pharmacy", key("M", i), 20, {
      medicine,
      batch: key("Lot", i),
      barcode: "9000" + (base + i),
      quantity: i === 2 ? 4 : 25 + i,
      expiry: day(now + (i === 3 ? 15 : 150 + i) * 86400000),
      supplier,
      cost: "10",
      price: "14",
      mrp: "16",
      gst: "5",
      scheduleH: "No",
      rack: "A" + n,
    });
    if (i < 38)
      add("Stores", key("I", i), 20, {
        item:
          ["Gauze", "Gloves", "Face masks", "Linen", "Soap"][i % 5] +
          " · " +
          (i + 1),
        store: "Main",
        supplier,
        cost: "40",
        quantity: i === 1 ? 3 : 50 + i,
        reorder: 10,
      });
  }
  return records;
}
