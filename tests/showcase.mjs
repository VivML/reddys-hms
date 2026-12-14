import { generate } from "../apps/api/showcase.ts";
import assert from "node:assert/strict";
const keys = new Set();
for (const hospital of ["BAY", "ELM"])
  for (const branch of ["Central", "North"]) {
    const data = generate(hospital, branch);
    const map = new Map(data.map((x) => [x.id, x]));
    assert.equal(map.size, data.length);
    assert.equal(data.filter((x) => x.kind === "Patients").length, 250);
    for (const r of data) {
      assert(!keys.has(r.id));
      keys.add(r.id);
      assert.equal(r.branch, branch);
      for (const k of ["doctor", "patient", "bill", "stay", "appointment"])
        if (r[k]) assert(map.has(r[k]), k + " " + r[k]);
      for (const b of r.beds || []) assert(map.has(b));
    }
  }
console.log("Verified distinct demo IDs and all branch-local references");
