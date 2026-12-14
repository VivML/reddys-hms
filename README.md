# Reddy’s CareSuite

Choose Apollo (BAY) or MediCover (ELM) on the sign-in page. Hospital codes remain stable for existing records.

**Local synthetic-data prototype only.** No real people, personal records, medical use or financial transactions. Do not expose the server to the internet. The demonstration account combines all duties.

Open http://127.0.0.1:4300 and use BAY or ELM, demo@demo.test and HarborDemo!26. Staff accounts use the role in lowercase without spaces followed by @demo.test, e.g. receptionist@demo.test. Same initial demonstration password. DEMO_PASSWORD overrides the default on first initialization only. Use separate browser profiles for concurrent accounts.

## Start from this directory
Use Node 24 and npm. On Windows PowerShell run

    npm.cmd ci
    npm.cmd run check
    npm.cmd run build
    npm.cmd test
    npm.cmd start

## Render deployment

Create a Render Web Service from this repository. Use `npm ci && npm run check && npm run build` as the build command and `npm start` as the start command. Render supplies `PORT`, and the server binds to `0.0.0.0`. Set `DEMO_PASSWORD` in Render Environment Variables to a private demo password. Use synthetic data only. The local PGlite database is stored on the service filesystem and can reset when the free service restarts or redeploys. Add a separate Render Postgres database and migrate the application before relying on data persistence.

After the first build only the last command is needed. Stop with Ctrl+C. Run one persistent instance per database. PORT defaults to 4300. The embedded PostgreSQL data lives in .data, ignored by Git. HMS_MEMORY=1 uses temporary storage. Tests use their own disposable database and port. Set BROWSER_TEST=1 after building to add headless Microsoft Edge checks.

Optional standalone demo database (untested) uses compose.yaml. Set POSTGRES_PASSWORD locally and run docker compose up -d. Set DATABASE_URL to the corresponding dedicated PostgreSQL database URI before starting. Startup needs schema and role creation privileges. Never point this at an existing shared database.

## Guided demo
1. Register a fictional patient. Under Appointments choose Walk in and select a doctor. Call the checked-in patient.
2. Open OPD. Record vitals, save a draft and order a test. Sign and complete.
3. In Laboratory collect, receive, enter a result and approve. For a critical result record contact.
4. In Billing collect the two existing bills. Enter amounts in rupees. View the payment rows for receipts.
5. Receive a medicine batch and sell by name or barcode for cash. Admit using the available bed. Record a round, start discharge, pay the bed bill, discharge and mark ready.
6. In Purchases request supplies, approve and receive. Inspect Stores. Check Reports and Audit. Use the account button for MFA and password changes.

See docs/PROGRESS.md and docs/TRACEABILITY.md for limitations. Rebuild after frontend edits. API edits require a restart.
## Client presentation workspace

Use http://127.0.0.1:4301 with the same seeded sign-in details. From this folder run npm.cmd run build and npm.cmd run showcase. The separate server always uses a fresh memory-only database, even when DATABASE_URL is configured. It creates 1,000 fictional patients, 2,000 appointments, 1,500 OPD visits, 500 laboratory orders, 100 stays, 80 beds and 400 medicine batches. Clinical examples are synthetic. Only the local project UI and code are shared with the persistent workspace. Cookies use separate names and browser storage is separated by port.

### Discarding the temporary dataset later

Close the temporary demo tabs. From this project in a second terminal run npm.cmd run showcase:stop or press Ctrl+C in the showcase terminal. This ends the entire temporary server, including all edits and sessions made there. The persistent server has no stop listener. No records in the persistent database are deleted. A new showcase launch regenerates the initial sample scenarios from code. This is disposal of the running dataset, not permanent removal of the generator. Do not delete .data or run database cleanup commands. Browser exports, printouts and screenshots exist independently and must be handled separately. The pre-existing small synthetic seed on port 4300 has not been removed.

### Review

- docs/DELIVERY.md contains phase 0–13 deliverables, test gates after each three-phase batch, pricing assumptions and Codex prompts.
- docs/ACCEPTANCE.md covers all 27 scenarios and 25 definition-of-done items.
- After building, npm.cmd run test:ui runs headless Edge on a disposable showcase and writes screenshots under test-results.
