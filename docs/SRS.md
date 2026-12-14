# Hospital workspace requirements
Synthetic multi-hospital browser demonstration. The original guide defines scope. IDs map to chapters and acceptance scenarios in TRACEABILITY.md. The Claude blueprint is design input only.

01 (pp 2–3) Sign in with hospital, email and password. Recovery, profile, password change, optional TOTP, branch selection, alerts, sign out and Ctrl+K patient search. Gate modules by subscription and permissions.
02 (p 4) Live authorized branch totals, daily registrations, collections net of refunds, outstanding, queue, occupancy, pending tests, stock alerts and seven-day registration history. Cards drill into lists.
03 (pp 5–7) Name, gender, DOB or age and phone. Optional address, blood group, allergies, emergency contact, guardian, insurance. Patterned UHID, duplicate warning, filters, uploads, profile, cross-branch history, print, audited edits and merge preserving all links.
04 (pp 8–9) Calendar/day/waitlist, schedule slots, walk-in tokens, check-in, call next, reschedule, cancel, no-show and completion. Refresh within 15 seconds.
05 (p 10) Doctor user, qualification, department, branch hours, duration, leave, holidays and fees including automatic follow-up pricing.
06 (pp 11–12) Vitals with BMI, flags and error marking. Autosaved complaints, history, exam, diagnosis with ICD, prescription, advice and follow-up. Lab and radiology requests, sign, amend, complete, print, dispense, admit.
07 (pp 13–14) Ward/room/bed restrictions, rates, admission diagnosis, doctor and advance. Rounds, vitals, medicines, orders, diet, transfers, bed charges, summary, settlement, discharge and cleaning.
08 (pp 15–16) Tests, ranges, parameters, samples, packages, prices, priority, referral, automatic billing, numbered barcode collection, receipt, results, flags, approval, print and persistent critical call tasks.
09 (pp 17–19) Brand/generic/barcode, prescription loading, batch, rack, expiry, Schedule H, FEFO, GST inclusive MRP ceiling, supplier invoices and returns, counter payment and sales/margin CSV.
10 (pp 20–21) Catalogue and unbilled items, posting, discounts with manager approval, taxes, rounding, split/partial payments, advance allocation, receipts, credit notes, refunds and drawer reconciliation.
11 (pp 22–23) Stores, reorder levels, transfers, consumption, physical counts, requisitions, approved PO, direct or PO receipts and supplier balances.
12 (p 24) Filter, sort and export registrations, appointments, visits, doctor consultations, admissions, occupancy, tests, billing, method collections, refunds, ageing, lab revenue, finance, pharmacy sales/stock, inventory, expiry, purchases and suppliers to Excel/PDF.
13 (pp 25–28) Hospital branding, timezone, currency, branches, departments, hours, holidays, users, 12 roles and copies, numbering, published versioned templates, module rules, integrations, audit, subscription limits and renewal.
14 (pp 29–30) Complete one connected patient day across roles on desktop, tablet and phone.
15 (p 31) Database isolation, protected records, audit, two-step sign-in, immediate deactivation, browser printing and scanner input.

Additional design goals include platform provisioning, backup restoration, role-restricted APIs, reproducible data and concurrency tests. No real payment processing, clinical decision support, insurance adjudication or production compliance claims. Target 50 concurrent users, p95 lists under 2s and search under 1s. Benchmark before claiming these targets.
