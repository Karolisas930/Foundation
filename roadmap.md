# Roadmap — Supabase migration finishing work

## GitHub snapshot import — December 14
- [x] Import 92 changed/new source files from Foundation main at e39340bdd6f0c88efea526f97cd8b83b06b4e1c6, preserving workshop connection settings and generated files.
- [x] Verify the imported test suite (40 tests) with browser-dependent tests configured for jsdom.
- [ ] Copy protected migration history differences: drizzle/migrations/0023_verification_kinds_business_docs.sql, supabase/migrations/20261127230000_storage_bucket_policies.sql, and supabase/migrations/20261202090000_verification_doc_kinds.sql. Code import must not apply SQL or change live data.

- [x] Publish the generated verification-document route registration to GitHub without overwriting other changes (795e2fc).
- [ ] Copy GitHub migration files 0017–0023 and their journal into the workspace — blocked by platform protection of migration files; do not apply or replay SQL just to copy history.

- [x] 1. Active Jobs page, job cards, detail sheet → `src/lib/active-jobs.functions.ts`
- [x] 2. Contractor Quotes + lead picker → real job feed instead of demo ledger
- [x] 3. Homeowner Edit project, Chat with bidder, bid list → real server functions
- [x] 4. Properties screens (list/detail) on `src/lib/properties.functions.ts` — route `/homeowner/properties` + "My Properties" menu entry
- [x] 5. Type check + browser smoke test of /, /login, /homeowner, /homeowner/properties
- [x] 6. Database base setup — applied additive migrations 0017–0022; verified 41 application tables with RLS and access policies. Imported history was not blindly replayed.
- [x] 7. Contractor Quotes screen: save quotes to the database instead of browser-only (quote form + lead picker tied to a project)
- [x] 8. Guard decline/accept of bids (no double-award, no broken half-state)
- [x] 9. Clear completion date when a job is moved back from completed
- [x] 10. Quote details and bid guards — implemented in applied migrations 0019–0020, including serialized award/decline/cancel operations.
- [x] 11. Verified tables, grants, policies, signup trigger, confirmed-email claiming and private receipts/verification buckets; public homepage/sign-in smoke checks passed. Deployed registration is NOT tested.
- [ ] 12. Job photo/voice uploads require existing Cloudflare R2 credentials; configured secret values are not available in this sandbox.
- [x] 14. Step 3: network directory + client picker use real data.
- [ ] 13. Authenticated homeowner/contractor registration testing requires an account; the current database has zero auth users. External Vercel database/configuration is not accessible here.
- [x] 15. Permanent Team & Staff records: roster and edits use `team_members`; invite acceptance links the employee to the inviting company with server-side checks.
- [ ] 16. Test a real staff invitation end to end on the deployed site; requires a real inbox and the deployed backend.

## Staff activity sync — current request
- [x] Step 1: Daily Log hours to staff_hours with account-scoped offline queue, automatic reconnect retries, and pending/synced state.
- [x] Step 2: Staff receipt files to private Cloudflare R2 folders and expense metadata to contractor_invoices; preserve uploads on failure and retry using stable ids.
- [x] Verify unit tests and preview: 41 tests pass and the preview build is clean; authenticated/live R2 paths remain unverified.
- [x] Push changed files to GitHub main without overwriting newer repository work (1d35364).
- [ ] Live verification: use real owner and invited employee accounts, log hours offline, reconnect, verify owner Timesheets, upload an expense receipt, reload Daily Log and open the private receipt. Blocked by external live accounts and R2 credentials unavailable here.

## Photo sync — current request
- [x] Implement private staff photo uploads, offline queue, Daily Log and site diary read-back.
- [x] Verify photo permissions, retries, private media paths and insert-only files; 68 tests pass and desktop/mobile preview checks passed.
- [x] Push the combined photo work to GitHub main (670bf72); all 25 updated files verified and 771 unrelated remote files preserved.
- [ ] Live photo test requires real staff accounts and existing deployed R2 credentials.

## Next work
- [x] Step 3: Before/after photos from Daily Log to site_diary_entries and private R2 staff diary keys, with offline thumbnails and stable-id upload retries.
- [x] Step 4: Contractor Service Area country picker, international postcode entry, draft/metadata/profile persistence; desktop/mobile preview checked and all 45 tests pass. Live signup waits on the deployed account and country-column SQL.
- [ ] Deployment checklist: real staff invite email and acceptance, owner read-back of employee hours/expenses, homeowner job posting and notifications.

## UK mileage and tax export
- [x] Adapt Finance labels by saved profile country, preserving Germany.
- [x] Convert UK miles to existing kilometer storage and calculate tax-year mileage allowances.
- [x] Provide UK accountant CSV summary without claiming government connectivity.
- [x] Run calculation tests, code checks and preview checks: 46 tests pass; UK menu, CSV download, draft mileage and German labels verified with simulated responses.
- [ ] Verify real UK account saves and reloads; temporary auth account could not attach to this Cloud database, so live persistence remains unverified.

## GitHub synchronization — December 16
- [x] Import GitHub country-selection commit 6468b09 without losing workshop tax, worker-menu or security updates.
- [x] Verify the combined code and tests: all 50 tests pass.
- [x] Push workshop updates on top of GitHub main, preserving newer translations; verified in feb5948.

## GitHub synchronization — January 1
- [x] Download GitHub main d4cfee4 and combine translations with workshop worker, security, country and regional-tax updates without replacing connection settings.
- [x] Verify combined tests (50 pass), clean code checks, Finnish/German/Lithuanian switching, refresh persistence and the mobile picker.
- [x] Push the combined version to GitHub main (feb5948): all 28 uploaded files and 596 application source files match; 759 unrelated GitHub files preserved.

## Current GitHub synchronization and Step 3 completion
- [x] Import application changes from GitHub main 282cc8b and preserve local Step 3 photo work; keep generated connection settings, protected SQL history and repository metadata unchanged.
- [x] Verify 68 tests, clean code checks, Daily Log desktop/mobile photo fields, signed-out upload rejection and German language switching.
- [x] Push the combined update (670bf72) and verify remote file contents; no force push or SQL execution.
- [ ] Live owner/employee photo upload, offline reconnect, Site Diary read-back and deletion require the existing deployed Supabase and R2 configuration; unavailable in this workspace.
