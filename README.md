# HANDWERK — Foundation import

Imported from the public `main` branch of [Karolisas930/Foundation](https://github.com/Karolisas930/Foundation), revision `6468b09`.

The original marketplace routes, feature modules, styling, and tests are preserved. Lovable's pinned TanStack packages, generated Cloud clients, and runtime wrappers remain platform-managed. Application tables and access policies were restored in Lovable Cloud; existing production records and accounts were not included in the repository.

## Import verification and remaining setup

- Compilation passed; 45 tests passed across 12 test files.
- Home and sign-in screens were checked in Chromium.
- A temporary test account exercised property creation, persistence after reload, editing, and deletion. The temporary properties were removed.
- Existing users and application data require CSV/JSON exports. Do not copy passwords or sessions; existing-user identity linking and first-login verification remain pending.
- R2 file access, Resend invoice email, business-registry lookup, AI calls, and Google/Apple sign-in retain their source implementations but have not been verified against configured providers here.
- The source health endpoint checks its handler, not database connectivity. Some source footer links have no corresponding source route.
- Source SQL is archived under `db/import` and `db/source-manual`; only the reviewed application migrations were applied. Historical sandbox/bootstrap grant helpers were deliberately not replayed.

Detailed capability status: `.lovable/migrate-external-project/ledger.json`.

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS
