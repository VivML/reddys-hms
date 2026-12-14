# Built-in roles
The authoritative allowlists are roles and permit in apps/shared.ts. The backend calls permit independently of UI rendering. All authenticated accounts can change their password and enroll TOTP.

|Role|Operations|
|---|---|
|Hospital Admin|Configure, staff activation and creation, doctors and registration|
|Branch Admin|Doctors, registration and scheduling|
|Receptionist|Registration, bookings, waitlist and check-in|
|Doctor|Call, draft, sign, amend, investigations, rounds and initiate discharge|
|Nurse|Vitals, errors, check-in, call, beds, admission, transfer and discharge|
|Billing Executive|New bill, collection and closing|
|Accountant|Refund|
|Pharmacist|Batch intake and cash sale|
|Lab Technician|Order, collect, receive, result entry and doctor contact|
|Pathologist|Approve and record contact|
|Inventory Manager|Approve PO, count and receive|
|Store Manager|Requisition, receive, consume and move|
|Demo|All demonstrations across both branches of the signed-in hospital|

Demo is a synthetic-only exception. Platform provisioning and editable role copies are outstanding.
