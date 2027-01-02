<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

<!-- LOVABLE:END -->

- Reconcile the actual database before importing legacy SQL; apply additive migrations through the database migration tool rather than replaying reset/bootstrap history, because imported history may not represent this database.
- Every Cloudflare R2 object key is built by `src/lib/storage-tree.ts` (public/contractors|jobs, private/companies/<companyId>/<folder>, team/<staffId>/<folder>/<date>); never hand-write keys, so files stay traceable to company, worker, type and date.
- Staff roster identity and permissions live in `public.team_members` and change only through authenticated server functions; browser storage may cache device-local activity but never roster or access, so companies cannot leak staff between accounts.
- Staff invitations are accepted only when the signed-in account email matches a pending row for the invite's company, so employees cannot attach themselves to another company.

- Staff hours and receipt writes use authenticated server functions with membership-derived ownership, stable client ids, and insert-only retries; this prevents cross-company access and resetting approved hours.
- Daily Log hours and receipts use an account-scoped IndexedDB outbox; expense JSON is tagged staff_expense and excluded from customer invoices so expense totals cannot become revenue.
- Shared help-board reads are limited to verified contractors or the request author; anonymous pending-project inserts must stay unclaimed and field-validated in RLS because guest submission is intentionally public.
- Resolve regional tax labels from the saved profile country; keep trips in canonical kilometers and convert only UK entry/display, so existing German records remain compatible.
- UK mileage uses the April 6 tax year and chronological business-only car/van allowances in regional-tax.ts; exports are accountant summaries, never proof of HMRC connectivity or eligibility.

- Contractor Service Area uses the shared country list and ISO codes in drafts, auth metadata and profiles; German address lookups run only for DE so other countries cannot receive German addresses.

- Staff job photos use authenticated photo functions, membership-derived permissions, private diary keys and insert-only stable-id retries; photo bytes stay in the account-scoped IndexedDB queue, never roster localStorage.
