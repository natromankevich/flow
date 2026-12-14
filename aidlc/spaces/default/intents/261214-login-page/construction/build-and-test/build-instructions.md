# Build Instructions: Login Page Interface

## Prerequisites

- **Node.js 22**, as pinned in `.nvmrc`. With nvm, run `nvm use` in the project root.
  - The shell on this machine defaults to Node 16.14.2. Under Node 16, Vitest fails with `node:util does not provide an export named 'styleText'`.
- npm, which comes with Node.

## Install dependencies

```bash
npm ci
```

`npm ci` installs exactly what `package-lock.json` lists. Run it under Node 22, so that the platform-specific native packages for Vite and rolldown are installed for this machine. If the install was done under another Node version or on another platform, Vitest stops with `Cannot find native binding`. Running `npm ci` again under Node 22 fixes that.

## Environment

- No environment variables are needed for the login page.
- `NEXT_PUBLIC_BASE_PATH` is optional. It sets the deploy sub-path, for example GitHub Pages. It works the same for `/login` as for the rest of the site.
- No secrets, local services or config files are needed. The placeholder sign-in makes no network calls.

## Build

```bash
npm run typecheck   # tsc --noEmit
npm run build       # next build: static export into out/
```

`npm run build` replaces the contents of `out/`.

## Verify the build

1. Check that `next build` lists `/login` as `○ (Static)` in its route table.
2. Check that `out/login/index.html` exists.
3. Optional: serve `out/` and open `/login/` in a browser, for example:

   ```bash
   python3 -m http.server 4173 --directory out
   ```

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `Cannot find native binding` from Vitest or Vite | `node_modules` installed without this platform's native package | `npm ci` under Node 22 |
| `node:util does not provide an export named 'styleText'` | Running under Node older than 22 | `nvm use` (Node 22) |
| `Next.js ignored package-lock.json in <home dir>` warning | A stray `package-lock.json` in the home folder, outside the repo | Harmless; it can be ignored, or that stray file removed |
| Vite `configLoader: 'native'` warning about `vitest.config.ts` | ESM config file loaded as CommonJS | Harmless; existing behaviour, not caused by this change |
