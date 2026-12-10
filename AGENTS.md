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
