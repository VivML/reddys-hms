# Harbor delivery and review

Treat the existing local prototype as a baseline. The numbered requirements in SRS.md describe the target. TRACEABILITY.md records actual coverage. A phase closes only when its exit check passes. Work in batches of three phases with regression testing after every change, a full review after each batch, then a final two-phase release review.

|Phase|Deliverables and remaining work|Exit check|
|---|---|---|
|0|Maintain the SRS, decisions, permissions, traceability, setup, test suite and shared light design. Keep npm and embedded PostgreSQL for this baseline. Add CI, health and a repeatable standalone migration.|Clean checkout builds, starts and passes tests without existing data.|
|1|Complete recovery, enrollment recovery codes, branch controls, audit coverage, runtime credentials and tenant policy tests.|Run identity, deactivation, authorization and cross-tenant denial tests with all roles.|
|2|Separate platform provisioning from hospital staff. Deliver configurable branches, holidays, custom roles and plan entitlements.|Provision an empty hospital, configure a branch, invite staff and reject disabled modules via API.|
|3|Extend the directory with DOB, edits, attachments, duplicate resolution, change timeline and keyboard navigation.|Register once, retrieve the UHID elsewhere and merge test duplicates preserving every clinical and financial link.|
|4|Finish doctor schedules, leave, calendar, cancellation handling, waitlist promotion and atomic call-next.|Race two users, test closures, rebooking and queue order.|
|5|Add autosave, structured prescriptions, vitals flags, signed printing and version comparison.|Complete a nurse-to-doctor visit, amend and reprint both versions.|
|6|Replace simple bill balances with source charges, advances, approvals, immutable credit notes, tax/rounding and payment allocations.|Reconcile drawer, patient balance and payment methods after retries and refunds.|
|7|Add test packages, parameter ranges, sample labels, critical reminders, report approval and issue snapshots.|Follow a duplicate-safe order through technician, pathologist and doctor contact.|
|8|Connect prescriptions, batches, taxes, purchase and sale returns, CSV and margin reports.|Race last-unit sales and reconcile unexpired stock, returns and cash.|
|9|Charge each bed interval correctly and add nursing charts, inpatient orders, advances and printable summaries.|Transfer across different rates and release only after settlement and cleaning.|
|10|Deliver supplier ledger, partial receipts, dispatch/receipt confirmation and inventory adjustments.|Reconcile supplier and stock movements across stores and retries.|
|11|Complete department-specific report library and metrics, filters, Excel/PDF and alerts.|Match branch, period and department totals against transactions and exported files.|
|12|Implement template snapshots, subscription enforcement, renewal controls and restricted integrations.|Reprint old documents unchanged, exceed a quota and verify backend rejection.|
|13|Run full synthetic day by separate staff roles. Validate accessibility, load, backup restore, deployment and rollback.|All release gates pass. Keep the local synthetic demo private until then.|

## Batch reviews

- 0–2 covers foundations, access and provisioning. Require negative API tests and clean database startup.
- 3–5 covers clinical intake and record protection. Run the scheduling and signed-note scenarios.
- 6–8 covers the outpatient financial journey. Reconcile payments, tests and stock after concurrent activity.
- 9–11 covers beds, procurement and reports. Reconcile operational ledgers at both branches.
- 12–13 covers subscription, issued documents, restore and user acceptance. Run all AT cases plus mobile and desktop checks.

## Commercial assumptions

Indicative INR per hospital per month, exclusive of any applicable taxes. Clinic ₹2,499 for one branch, ten users, outpatient care and billing. Hospital ₹6,999 for two branches and 40 users across all departments. Network ₹14,999 for five branches and 120 users with proposed group reporting. These are discussion numbers, not provider quotes. Onboarding, migration, messaging, support hours and hosting commitments require separate costing. No live subscription or payment action exists in this build.

## Documentation prompt for this repository

Read AGENTS.md, README.md, docs/SRS.md, docs/DELIVERY.md and docs/TRACEABILITY.md. Review the current code against the approved HMS chapters. Update documentation only. Record each gap with its phase, owning module, permission, data boundary and acceptance test. Preserve verified outcomes and label assumptions. Keep the existing npm scripts and separate memory-only showcase. List architecture deviations and unresolved choices. Do not regenerate the project.

## Reusable phase prompt

Implement phase [number] of docs/DELIVERY.md. Review the requirements, business rules, security, data model, permissions and applicable tests first. Preserve existing workflows and hospital boundaries. Deliver the database changes, validated API, accessible light UI, negative permission tests and connected scenarios together. Use disposable synthetic fixtures. Never write showcase data into the persistent workspace. Run npm run check, npm test, npm run build and npm run test:ui in that order. Update PROGRESS, TRACEABILITY and ACCEPTANCE with test evidence, limitations and reproduction steps. At a batch boundary report unresolved exit criteria before moving to the next group. Do not mark a mocked feature complete.
