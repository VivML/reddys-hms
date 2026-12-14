export type Row = Record<string, any>;
export const roles: Record<string, string> = {
  Demo: "*",
  "Hospital Admin": "Patients Doctors Administration Audit",
  "Branch Admin":
    "Patients Doctors Appointments Billing Reports Administration",
  Doctor: "Patients Doctors Appointments OPD Laboratory Admissions",
  Nurse: "Patients Doctors Appointments OPD Admissions",
  Receptionist: "Patients Doctors Appointments",
  "Billing Executive": "Patients Billing",
  Accountant: "Billing Reports",
  Pharmacist: "Patients Pharmacy",
  "Lab Technician": "Patients Laboratory",
  Pathologist: "Patients Laboratory",
  "Inventory Manager": "Stores Purchases Reports",
  "Store Manager": "Stores Purchases",
};
export const modules = [
  "Patients",
  "Doctors",
  "Appointments",
  "OPD",
  "Laboratory",
  "Billing",
  "Pharmacy",
  "Admissions",
  "Stores",
  "Purchases",
  "Reports",
  "Administration",
  "Audit",
];
export const allowed = (role: string, m: string) =>
  role === "Demo" || roles[role]?.split(" ").includes(m);
export const fields: Record<string, string> = {
  "Register patient":
    "name gender age mobile address? allergies? bloodGroup? guardian? insurance? emergency? confirmDuplicate?",
  "Add doctor":
    "name department qualification fee followUpFee days duration start end",
  "Book appointment": "patient doctor date time",
  "Walk in": "patient doctor",
  Waitlist: "patient doctor date",
  Reschedule: "date time",
  Vitals: "temperature pulse pressure oxygen weight height",
  "Save draft":
    "complaint history? examination? diagnosis icd? prescription? advice? followUp?",
  Amend: "correction reason",
  "Order test": "test price priority",
  Radiology: "investigation",
  "Enter result": "result flag",
  "Record call": "contact",
  "New bill": "patient service price",
  Collect: "amount method secondAmount? secondMethod?",
  Refund: "amount reason",
  "Close drawer": "counted",
  "Receive batch":
    "medicine batch barcode expiry quantity cost mrp price supplier rack gst scheduleH",
  Sell: "patient medicine quantity",
  "Add bed": "ward room bed rate restriction",
  Admit: "patient doctor diagnosis",
  Round: "notes medicines? diet?",
  Transfer: "destination",
  "Start discharge": "summary",
  "Receive stock": "store item quantity cost supplier reorder",
  Consume: "quantity department",
  Count: "quantity reason",
  Move: "store quantity",
  Requisition: "item quantity supplier cost store",
  Configure: "hospitalName address gstin? prefix",
  "Create staff": "email role branch password",
  "Change password": "currentPassword password",
  "Enable MFA": "code",
};
export const options: Record<string, string[]> = {
  gender: ["Female", "Male", "Other"],
  restriction: ["Any", "Female", "Male"],
  priority: ["Routine", "Urgent"],
  flag: ["Normal", "Low", "High", "Critical"],
  method: ["Cash", "UPI", "Card", "Bank"],
  secondMethod: ["UPI", "Cash", "Card", "Bank"],
  scheduleH: ["No", "Yes"],
  role: Object.keys(roles).slice(1),
  branch: ["Central", "North", "Both"],
};
export const day = (ms = Date.now()) =>
  new Date(ms + 19800000).toISOString().slice(0, 10);
export function actions(r: Row): string[] {
  switch (r.kind) {
    case "Appointments":
      return (
        (
          {
            Booked: ["Check in", "Reschedule", "Cancel", "No show"],
            Waiting: ["Reschedule", "Cancel"],
            "Checked in": ["Call", "Cancel"],
          } as Row
        )[r.status] || []
      );
    case "OPD":
      return r.status === "Open"
        ? [
            "Vitals",
            "Save draft",
            "Order test",
            "Radiology",
            ...(r.diagnosis ? ["Sign & complete"] : []),
            ...(r.vitals ? ["Mark error"] : []),
          ]
        : ["Amend"];
    case "Laboratory":
      return [
        ...((
          {
            Ordered: ["Collect sample"],
            Collected: ["Receive sample"],
            Received: ["Enter result"],
            Review: ["Approve"],
          } as Row
        )[r.status] || []),
        ...(r.flag === "Critical" && !r.contact ? ["Record call"] : []),
      ];
    case "Billing":
      return [
        ...(r.balance > 0 ? ["Collect"] : []),
        ...(r.paid > 0 ? ["Refund"] : []),
      ];
    case "Admissions":
      return r.status === "Available"
        ? ["Admit"]
        : r.status === "Occupied"
          ? ["Round", "Order test", "Transfer", "Start discharge"]
          : r.status === "Cleaning"
            ? ["Ready"]
            : ["Discharge"];
    case "Purchases":
      return r.status === "Requested"
        ? ["Approve PO"]
        : r.status === "Approved"
          ? ["Receive PO"]
          : [];
    case "Stores":
      return ["Consume", "Move", "Count"];
    case "Administration":
      return r.email ? [r.active ? "Deactivate" : "Activate"] : [];
    default:
      return [];
  }
}
export const create: Record<string, string[]> = {
  Patients: ["Register patient"],
  Doctors: ["Add doctor"],
  Appointments: ["Book appointment", "Walk in", "Waitlist"],
  Laboratory: ["Order test"],
  Billing: ["New bill", "Close drawer"],
  Pharmacy: ["Receive batch", "Sell"],
  Admissions: ["Add bed"],
  Stores: ["Receive stock"],
  Purchases: ["Requisition"],
  Administration: ["Configure", "Create staff"],
};
export function permit(role: string, a: string) {
  if (role === "Demo") return true;
  const special: Record<string, string[]> = {
    "Hospital Admin": [
      "Configure",
      "Create staff",
      "Deactivate",
      "Activate",
      "Add doctor",
      "Register patient",
    ],
    "Branch Admin": [
      "Add doctor",
      "Register patient",
      "Book appointment",
      "Walk in",
      "Waitlist",
      "Reschedule",
      "Cancel",
      "Check in",
      "No show",
    ],
    Doctor: [
      "Call",
      "Save draft",
      "Sign & complete",
      "Amend",
      "Order test",
      "Radiology",
      "Round",
      "Start discharge",
    ],
    Nurse: [
      "Vitals",
      "Mark error",
      "Call",
      "Check in",
      "Admit",
      "Transfer",
      "Discharge",
      "Ready",
      "Add bed",
    ],
    Receptionist: [
      "Register patient",
      "Book appointment",
      "Walk in",
      "Waitlist",
      "Reschedule",
      "Cancel",
      "Check in",
      "No show",
    ],
    "Billing Executive": ["New bill", "Collect", "Close drawer"],
    Accountant: ["Refund"],
    Pharmacist: ["Receive batch", "Sell"],
    "Lab Technician": [
      "Order test",
      "Collect sample",
      "Receive sample",
      "Enter result",
      "Record call",
    ],
    Pathologist: ["Approve", "Record call"],
    "Inventory Manager": ["Approve PO", "Count", "Receive stock"],
    "Store Manager": [
      "Requisition",
      "Receive PO",
      "Consume",
      "Move",
      "Receive stock",
    ],
  };
  return (
    ["Change password", "Enable MFA"].includes(a) || special[role]?.includes(a)
  );
}
