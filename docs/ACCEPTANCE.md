# Prototype acceptance review

A pass applies to the specific demonstrated case. Partial means that narrower behavior works. Open means implementation or evidence is missing. The browser run uses synthetic Edge sessions. API tests use a separate in-memory server.

|ID|Result|Evidence or missing behavior|
|---|---|---|
|01|Pass|BAY session redirected to ELM scope is rejected.|
|02|Pass|A disabled nurse loses her existing session.|
|03|Pass|Receptionist signing a note is rejected.|
|04|Pass|Matching name and phone trigger duplicate warning.|
|05|Pass|Same registered patient ID visible in North.|
|06|Pass|Two session requests for one slot yield one success.|
|07|Partial|Two nurse sessions claim the same selected row once. Automatic call-next ordering pending.|
|08|Pass|Draft edits after signing fail and an amendment is accepted.|
|09|Pass|Entered-in-error measurement is retained.|
|10|Pass|Second patient cannot occupy the same bed.|
|11|Partial|Transfer keeps both bed references. Historical rate allocation pending.|
|12|Pass|Technician cannot approve. Pathologist can.|
|13|Pass|Critical result stays unacknowledged through approval until contact is recorded.|
|14|Open|No durable request-key deduplication across refreshed versions.|
|15|Partial|Unexpired FEFO selection exercised. Expiry rejection at receipt is separate from sale-day expiry.|
|16|Pass|Two sessions race for one unit. Only one sale completes.|
|17|Partial|A stale payment retry fails. Durable idempotency still pending.|
|18|Pass|Cash and UPI split settles bill and cash reconciles.|
|19|Pass|Excess refund rejected.|
|20|Open|Discount approval workflow missing.|
|21|Pass|Repeated PO receipt rejected and quantity preserved.|
|22|Open|Versioned print templates missing.|
|23|Partial|Role restrictions work. Subscription module enforcement pending.|
|24|Pass|Branch switch exercised in browser and operational rows checked by API.|
|25|Open|Patient merge absent. Temporary showcase disposal is a separate operation.|
|26|Open|Persistent backup recovery not demonstrated.|
|27|Partial|API journey through closing works. Independent role-by-role browser run and full department reconciliation outstanding.|

## Definition of done review

|Original item|Current finding|
|---|---|
|1. All chapters mapped|Mapped in TRACEABILITY. Partial feature coverage.|
|2. Independent hospitals|Two synthetic hospitals tested for separation.|
|3. Multiple branches|Two branches each, shared identity and scoped operational rows tested.|
|4. Twelve roles|Present plus combined demonstration role. Full permission matrix audit pending.|
|5. Platform administration|Open. Seeded hospitals only.|
|6. Authentication, recovery, MFA|Login and TOTP tested. Recovery outstanding.|
|7. Shared patient records|Demographics shared. Full clinical history pending.|
|8. Queue and appointments|Core operations tested. Calendar and automatic ordering outstanding.|
|9. OPD and prescriptions|Manual draft, text prescription, sign and amendment. Structured dispensing link pending.|
|10. Signed records|API rejects draft overwrite. Independent database hardening pending.|
|11. Laboratory|Sample through approval tested. Branded reports pending.|
|12. Pharmacy|Cash sale and batch controls tested. Returns and detailed taxation pending.|
|13. IPD|Admission, transfer and discharge tested. Transfer charges incomplete.|
|14. Finance|Basic billing, splits, refund and closing tested. Full ledger pending.|
|15. Procurement|Receive, move, count and consume tested. Supplier balances pending.|
|16. Reports|Raw reports, Excel and browser print. Department library pending.|
|17. Historical document versions|Open.|
|18. Subscriptions|Price previews only.|
|19. Audit|Write history present. Read/download audit and detailed staff change evidence pending.|
|20. Responsive UI|Edge at 1440, 768 and 375 CSS pixels. Other browsers and detailed accessibility pending.|
|21. Chapter 14|Connected API demonstration. Complete role-specific browser acceptance pending.|
|22. Concurrency and permissions|Targeted tests passed. Multi-instance and workload validation pending.|
|23. Restore|Open.|
|24. Deployment|Local demonstration only.|
|25. Documentation|Technical notes and README walkthrough available. Full staff manual pending.|

## Browser control coverage

tests/ui.mjs opens all module routes across three widths, dashboard cards, bed board, record details, 38 distinct available workflow dialogs, account settings, branch switching, alerts, search, pagination, chart periods and Excel download. It verifies the print layout expands a 500-row patient report, then checks logout and showcase shutdown. It does not confirm physical printing, every possible input or every role/state combination. tests/smoke.mjs submits the workflow actions through the API, including actions that become available after a status change. tests/showcase.mjs checks the generated record graph.
