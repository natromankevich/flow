# Technology Stack

| Layer | Technology | Declared | Locked | Notes |
|---|---|---|---|---|
| Language | TypeScript | ^5.6.0 | 5.9.3 | `strict`, `noUnusedLocals`, `noFallthroughCasesInSwitch`, `jsx: react-jsx`, `moduleResolution: bundler` |
| Framework | Next.js (App Router) | ^16.4.6 | 16.4.6 | `output: 'export'`, `trailingSlash: true`, `basePath` from `NEXT_PUBLIC_BASE_PATH`, `images.unoptimized`, `reactStrictMode` |
| UI library | React / React DOM | ^19.0.0 | 19.3.1 | Function components, hooks, Context |
| Styling | Plain CSS | - | - | Single `src/app/globals.css`, CSS custom properties, light/dark via `prefers-color-scheme` and `data-theme` |
| Fonts | Google Fonts | - | - | Bricolage Grotesque, Instrument Sans (`src/app/layout.tsx`) |
| Testing | Vitest | ^5.1.2 | 5.1.2 | `environment: 'node'`, `src/**/*.test.ts` |
| Types | @types/node, @types/react, @types/react-dom | ^22, ^19, ^19 | 22.20.7, 19.3.3, - | |
| Runtime | Node.js | engines `>=20` | `.nvmrc` 22 | Build/test only; the shipped app is static |
| Package manager | npm | - | `package-lock.json` | `npm ci` in CI |
| Persistence | Web Storage (`localStorage`) | - | - | In-memory fallback |
| Hosting | GitHub Pages | - | - | Via GitHub Actions (`actions/deploy-pages@v4`) |
| CI | GitHub Actions | - | - | `.github/workflows/deploy.yml` |

Not present: CSS framework, component library, state-management library, form library, HTTP client, authentication library, ESLint/Prettier packages, DOM test environment.

Locked versions read from `package-lock.json`; `@types/react-dom` locked version was not checked.
