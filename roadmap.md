# Roadmap — Supabase migration finishing work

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

## Next work (not included in this request)
- [ ] Step 3: Before/after photos from Daily Log to site_diary_entries and private R2 staff diary keys, with offline thumbnails and stable-id upload retries.
- [x] Step 4: Contractor Service Area country picker, international postcode entry, draft/metadata/profile persistence; desktop/mobile preview checked and all 45 tests pass. Live signup waits on the deployed account and country-column SQL.
- [ ] Deployment checklist: real staff invite email and acceptance, owner read-back of employee hours/expenses, homeowner job posting and notifications.
