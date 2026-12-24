# Pipeline — React (Vite) UI

Client-side React port of `ui-next`. Runs as a pure SPA with Vite, React 19,
React Router, Tailwind CSS v4, and [HeroUI v3](https://heroui.com) components.

## Stack

- **Build tool:** Vite 8 (`@vitejs/plugin-react`, `@tailwindcss/vite`)
- **UI:** React 19 + React Router 7 (`BrowserRouter`)
- **Styling:** Tailwind CSS v4 + HeroUI v3 (`@heroui/react`, `@heroui/styles`)
- **Data:** TanStack Query, Axios, Socket.IO client
- **Drag & drop:** `@dnd-kit/react` + `@dnd-kit/helpers`
- **Fonts:** self-hosted Geist / Geist Mono via Fontsource

## Getting started

```bash
npm install
npm run dev
```

The dev server runs at [http://localhost:3000](http://localhost:3000) (same port
the NestJS API allows via `FRONTEND_ORIGIN`). The API is expected at
`http://localhost:3001` unless configured otherwise.

### Environment

Copy `.env.example` to `.env` and adjust if needed:

```bash
VITE_API_URL=http://localhost:3001
```

Vite only exposes variables prefixed with `VITE_`. This replaces Next.js's
`NEXT_PUBLIC_API_URL`.

## Scripts

| Command                   | Purpose                                 |
| ------------------------- | --------------------------------------- |
| `npm run dev`             | Start the Vite dev server on port 3000  |
| `npm run build`           | Type-check and build to `dist/`         |
| `npm run preview`         | Serve the production build on port 3000 |
| `npm run lint`            | Run ESLint                              |
| `npm run format`          | Format with Prettier                    |
| `npm run format:check`    | Check formatting                        |
| `npm run test:e2e`        | Run Playwright end-to-end tests         |
| `npm run test:e2e:headed` | Run Playwright in headed mode           |

## Routes

| Path               | Screen                                            |
| ------------------ | ------------------------------------------------- |
| `/`                | Sign in / register                                |
| `/boards`          | Boards overview                                   |
| `/boards/:boardId` | Kanban board (columns, cards, drag & drop, share) |
| `*`                | Redirects to `/`                                  |

Because this is a client-side SPA, the host must rewrite unknown paths to
`index.html` (Vite dev/preview already do this). For nginx, use
`try_files $uri /index.html;`.

## Next.js → Vite migration notes

- `app/layout.tsx` → `index.html` (metadata, theme bootstrap script) +
  `src/main.tsx` (providers) + `src/App.tsx` (routes).
- `app/page.tsx`, `app/boards/page.tsx`, `app/boards/[boardId]/page.tsx` →
  `src/pages/HomePage.tsx`, `src/pages/BoardsPage.tsx`,
  `src/pages/BoardPage.tsx`.
- `next/navigation` (`useRouter`) → `react-router-dom` (`useNavigate`,
  `useParams`); `next/link` → `react-router-dom` `Link` with `to`.
- `next/font/google` → `@fontsource-variable/geist` and
  `@fontsource-variable/geist-mono`, imported in `src/main.tsx`.
- `process.env.NEXT_PUBLIC_API_URL` → `import.meta.env.VITE_API_URL`.
- `'use client'` directives removed (everything is client-side).
- Tailwind v4 and HeroUI are wired through the Vite plugins in
  `vite.config.ts`; global CSS lives in `src/index.css` with
  `@import 'tailwindcss'` before `@import '@heroui/styles'` (required by
  HeroUI). HeroUI v3 needs no provider.
- All diagnostics/CRUD code under `src/lib`, `src/hooks`, `src/providers`, and
  `src/components` was carried over unchanged apart from router imports.

## Project layout

```
src/
  App.tsx            # Route table
  main.tsx           # Entry point + providers (Theme, Query, Auth)
  index.css          # Tailwind + HeroUI imports, design tokens
  pages/             # Route components
  components/
    board/           # Board screen, columns, cards, dialogs
    boards/          # Board card
    layout/          # App header
    theme/           # Theme provider + toggle
    ui/              # Primitive components (Button, Dialog, Menu, ...)
  hooks/             # useRealtime, useMediaQuery
  lib/               # API client, board reducers, types, helpers
  providers/         # AuthProvider, QueryProvider
```
