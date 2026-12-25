# TaskFlow — React (Vite) UI

A realtime kanban board front end for the TaskFlow NestJS API.
Built as a client-side SPA with React 19, Vite, React Router, Tailwind CSS v4,
HeroUI v3, TanStack Query, Axios and Socket.IO.

![TaskFlow home page](docs/screenshots/home.png)

Brand assets live in `public/brand/` — the gradient wordmark (`taskflow-logo.svg`),
inverse and one-color versions, plus the compact mark used for the favicon and
app tiles. Design explorations are in `docs/brand/`.

## Screenshots

| Home                               | Templates                                    | Sign in                                |
| ---------------------------------- | -------------------------------------------- | -------------------------------------- |
| ![Home](docs/screenshots/home.png) | ![Templates](docs/screenshots/templates.png) | ![Sign in](docs/screenshots/login.png) |

## What I built

The UI was rebuilt around the products workflows the backend currently
supports, without dead buttons or fake data:

- **Auth pages:** login with show/hide password, validation, loading/error
  states, a one-click demo login (`alice / password123`) and return-to-previous
  page after sign-in; registration with inline password requirements and
  duplicate-username handling.
- **Workspace experience:** personal workspace overview with board/member
  counts, workspace board list with search, sort, local star toggle, recent
  activity, create/delete board, and a responsive board detail screen with
  realtime drag & drop (existing feature kept intact).
- **Members:** per-board member table, invite by username, remove member with
  confirmation, and owner-only controls enforced by the API.
- **Marketing:** landing page with honest feature list, board preview, CTA to
  the demo account, template gallery with URL-persisted search/category filters,
  and template detail pages that create a real board with columns/tasks via the
  existing API.
- **Account area:** read-only profile, theme switcher (light/dark) stored
  locally, and an honest notifications empty state.
- **System:** styled 404 page and a render error boundary with a retry button
  that never exposes stack traces to users.
- **Quality:** shared UI primitives (`Callout`, `EmptyState`, `PasswordInput`,
  `PageLoader`), route protection, Vitest + Testing Library tests and updated
  Playwright e2e tests.

## Architecture decision: keep Vite, not Next.js

The original plan suggested Next.js App Router, but this repository already had
a complete Vite + React Router SPA with working realtime board drag & drop and
Playwright tests. Migrating frameworks would add risk without user-facing gain,
so the rebuild keeps:

- Vite 8 + React 19 + TypeScript
- React Router 7 (`BrowserRouter`)
- Tailwind CSS v4 + HeroUI v3
- TanStack Query + Axios + Socket.IO client
- `@dnd-kit/react` + `@dnd-kit/helpers`
- Self-hosted Geist / Geist Mono via Fontsource

The folder structure follows the plan: `pages/`, `features/`, `components/`,
`lib/`, `providers/`, `hooks/`.

## Routes

| Path                        | Screen                                       | Status                              |
| --------------------------- | -------------------------------------------- | ----------------------------------- |
| `/`                         | Marketing home                               | Public                              |
| `/templates`                | Template gallery (search + category in URL)  | Public                              |
| `/templates/:slug`          | Template detail + create board from template | Public; create requires login       |
| `/login`                    | Sign in + demo account                       | Public                              |
| `/register`                 | Create account                               | Public                              |
| `/verify-email`             | Email verification state                     | Informational — backend unsupported |
| `/forgot-password`          | Forgot password state                        | Informational — backend unsupported |
| `/reset-password`           | Reset password state                         | Informational — backend unsupported |
| `/workspaces`               | Workspace list                               | Protected                           |
| `/workspace/:slug`          | Personal workspace boards                    | Protected; slug `personal`          |
| `/workspace/:slug/members`  | Per-board members + invite/remove            | Protected                           |
| `/workspace/:slug/settings` | Workspace settings state                     | Protected — backend unsupported     |
| `/invite/:token`            | Invitation state                             | Informational — backend unsupported |
| `/settings/profile`         | Profile (read-only)                          | Protected                           |
| `/settings/account`         | Account + theme selector                     | Protected                           |
| `/notifications`            | Notifications empty state                    | Protected — backend unsupported     |
| `/boards/:boardId`          | Kanban board (columns, cards, DnD, share)    | Protected                           |
| `*`                         | 404 page                                     | Public                              |

`/boards` redirects to `/workspaces`.

## Backend support and hidden features

Only `ui-react/` was changed. The current NestJS API supports:
`POST /auth/login`, `GET /auth/me`, `POST /users`, and boards / columns / tasks
/ board members endpoints. It does **not** support email verification,
password reset, real workspaces, invite tokens, member role changes, profile
editing/avatar upload, password change, account deletion or notifications.

Per the plan, unsupported actions are hidden instead of rendered as dead
buttons. Routes that are part of the plan still exist and explain the situation
clearly:

- Registration uses **username** (the API has no email field) and signs the
  user in immediately; there is no verification step.
- The workspace is an implicit personal workspace derived from the user's
  boards. Invitations are direct additions by username, managed per board.
- Profile editing, account security changes, workspace settings and
  notifications have no active controls. Notifications and filters are hidden.
- Templates are static catalog data in
  `src/features/templates/catalog.ts`; applying a template creates a real board
  with columns and cards, and cleans up the board if a later API call fails.

## Getting started

```bash
npm install
npm run dev
```

The dev server runs at <http://localhost:3000>. The API is expected at
<http://localhost:3001> unless configured otherwise.

Copy `.env.example` to `.env` if you need to point at another API:

```bash
VITE_API_URL=http://localhost:3001
```

Only `VITE_`-prefixed variables are exposed by Vite.

The demo account is `alice / password123` (provided by the backend seed). The
home and login pages both have a **Try the demo account** button.

## Scripts

| Command                   | Purpose                                           |
| ------------------------- | ------------------------------------------------- |
| `npm run dev`             | Start Vite on port 3000                           |
| `npm run build`           | Type-check and build to `dist/`                   |
| `npm run preview`         | Serve the production build on port 3000           |
| `npm run lint`            | Run ESLint                                        |
| `npm run format`          | Format with Prettier                              |
| `npm run format:check`    | Check formatting                                  |
| `npm test`                | Run Vitest unit/integration tests                 |
| `npm run test:watch`      | Vitest watch mode                                 |
| `npm run test:e2e`        | Playwright e2e (starts API + frontend via config) |
| `npm run test:e2e:headed` | Playwright headed mode                            |

## Tests

- **Vitest + Testing Library** cover login (form + demo), board creation from
  the workspace, inviting a member by username, auth validation and template
  application/cleanup. `npm test` runs them in jsdom with mocked API calls.
- **Playwright** tests cover the existing board conflict flows, theme
  preference, and the new login, create board, invite member and template URL
  filter flows. `npm run test:e2e` starts the NestJS API and Vite dev server
  using `playwright.config.ts`.

## Internationalization (i18n)

The UI is bilingual — **Vietnamese (default)** and **English** — using
[`i18next`](https://www.i18next.com/) + `react-i18next` with bundled JSON
resources.

- Configuration lives in `src/i18n/index.ts`. Namespaces: `common`, `auth`,
  `workspace`, `settings`, `board`, `templates`, `home`, `layout`, `marketing`.
- Translations live in `src/i18n/locales/en/<namespace>.json` and
  `src/i18n/locales/vi/<namespace>.json`.
- Components call `const { t } = useTranslation('<namespace>')` and render
  `t('key')`; cross-cutting strings (`actions.*`, `labels.*`, `roles.*`,
  `validation.*`, `counts.*`, `time.*`) live in the shared `common` namespace
  and are used automatically as fallback.
- The language toggle in the headers switches between `VI` and `EN`, updates
  `<html lang>` and persists the choice in `localStorage` under
  `pipeline-language`. With nothing stored, the app opens in Vietnamese.
- Tests force English via `src/test/setup.ts`; Playwright forces
  `pipeline-language=en` in `playwright.config.ts` so existing English
  assertions keep working.

To add a string: add the key to both `en` and `vi` JSON files (same key
structure) in the appropriate namespace, then use `t('your.key')` in the
component. Use `{{name}}` for interpolation and `_one` / `_other` suffixes for
plurals (`t('counts.members', { count })`).

## Accessibility and responsiveness

- Every input has a label; hints/errors are linked with `aria-describedby`.
- Icon buttons have accessible names; menus, dialogs and mobile navigation are
  keyboard reachable with visible focus rings.
- Loading, empty, error and success states are handled on data pages.
- Layouts collapse cleanly from desktop sidebar/grids to mobile drawers and
  stacked cards.

## Project layout

```text
src/
  App.tsx                 # Route table
  main.tsx                # Providers + entry
  pages/                  # Route components (+ auth pages)
  features/
    auth/                 # Validation helpers
    templates/            # Localized template catalog + create-from-template
    workspace/            # Workspace queries, starred boards, constants
  i18n/                   # i18next config + en/vi JSON namespaces
  components/
    auth/                 # RequireAuth
    layout/               # Marketing, auth and app-shell layouts
    system/               # ErrorBoundary
    ui/                   # Button, Input, PasswordInput, Dialog, Menu, Toast...
    board/                # Board screen, columns, cards, share/task dialogs
    boards/               # Board card
    theme/                # Theme provider + toggle
  hooks/                  # useRealtime, useMediaQuery, useTheme
  lib/                    # API client, types, errors, theme, navigation
  providers/              # AuthProvider, QueryProvider
  test/                   # Vitest setup + render helper
e2e/                      # Playwright specs
docs/screenshots/         # README screenshots
```

## Hosting notes

Because this is a client-side SPA, the host must rewrite unknown paths to
`index.html` (Vite dev/preview already do this). For nginx:

```nginx
try_files $uri /index.html;
```
