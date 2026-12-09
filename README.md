# School-Frontend

Web app for the School backend (`../School-Backend`, REST `/api/v1`). React 19, TypeScript, Vite, React Router 7, TanStack Query 5. No UI library: the components in `src/common/ui` and the CSS in `src/styles` are the design system.

The page specs are in `../School-Backend/docs/FRONTEND_PAGES.md` (page ids such as AD-06 and PE-03 are used in code comments). Security reports: [SECURITY.md](SECURITY.md).

## Run it

Requires Node 22.12+ (CI uses the version in `.nvmrc`).

```sh
# 1. Backend with throwaway databases and a demo school (in ../School-Backend)
APP_URL=http://localhost:5173 npm run dev:memory
                            # API on :3000. Sign in with admin@demo.example / Admin12345 (no school code)

# 2. This app
npm install
npm run dev                 # http://localhost:5173 (proxies /api to :3000)
```

`APP_URL` makes the backend's signed file links (logo, documents) point at this dev server, which proxies `/files/signed` to the backend. Without it, the browser refuses to show uploaded images, because the backend sends `Cross-Origin-Resource-Policy: same-origin`. Production with S3 storage is not affected.

`npm run build` type-checks and builds. Settings (`.env.example`): `VITE_API_PROXY` points the dev proxy at another backend; `VITE_API_TIMEOUT_MS` (30000) and `VITE_API_LONG_TIMEOUT_MS` (120000, uploads, generated files and heavy jobs) are how long a call waits before it fails with "took too long"; `VITE_API_BASE` (`/api/v1`) is the API's base path, fixed at build time.

The web app signs a person out after the backend's inactivity limit without a click, key press, scroll or touch in any tab (`SESSION_IDLE_MINUTES_STAFF`, 30, for employees; `SESSION_IDLE_MINUTES_FAMILY`, off by default, for students and parents; set in School-Backend). The admin console (`/adminConsole`) has its own session: `PLATFORM_SESSION_IDLE_MINUTES` (30) and `PLATFORM_SESSION_HOURS` (8).

`npm test` runs the tests with Vitest (CI runs it on every pull request); `npx vitest` keeps them running while you work, and `npx vitest run --project journeys` runs one group:

- `test/unit/`: the plain TypeScript modules (error messages, request time limits, field messages, chunk reloads, table model, contrast, generated API types up to date), in Node.
- `test/journeys/`: the critical journeys rendered as real screens in jsdom, with the API answered by [MSW](https://mswjs.io) (unhandled calls fail the test): the API client, session refresh and route guards; the query-cache keys (a list and a single read of one path no longer share a key); the fee counter with the duplicate-payment warning; taking an attendance register and the unsaved-changes guard; marks entry; the parent portal's fees and leave; and sign-in. `test/setup/render.tsx` renders a screen signed in as a given role with given permissions; `test/setup/server.ts` has the envelope helpers (`ok`, `list`, `fail`).

## Production

The repository builds one image (`Dockerfile`): the Vite build served by unprivileged nginx on port 8080. It is not built on the development machine (no Docker there); CI builds it and checks it over HTTP (`.github/workflows/ci.yml`, job "Web image").

```sh
docker build --build-arg APP_VERSION=$(git rev-parse --short HEAD) -t school-frontend .
docker run -p 8080:8080 school-frontend                                   # behind a proxy that routes /api
docker run -p 8080:8080 -e API_UPSTREAM=http://api:3000 school-frontend   # or let it proxy /api itself
```

- **One origin.** The app calls `/api/v1` on its own origin (`VITE_API_BASE`, a build argument). Put the web app and the API behind one domain: the reverse proxy routes `/api/*` and `/files/signed/*` to the API and everything else here (School-Backend `ops/caddy/Caddyfile`, used by its `docker-compose.prod.yml`, or `ops/nginx/school.conf`). Without such a proxy, set `API_UPSTREAM` and this container forwards those paths itself (the host name must resolve when the container starts). TLS and HSTS belong to that proxy or load balancer.
- **SPA fallback.** Any path that is not a file returns `index.html` (deep links, page reloads, `/set-password?token=…` from emails). Missing `/assets/*` files are a real 404.
- **Caching.** `/assets/*` (content-hashed names) `public, max-age=31536000, immutable`; `index.html`, other paths and `/version.json` `no-cache`, so a release is picked up on the next navigation.
- **Security headers on every response:** a Content-Security-Policy (`script-src 'self' https://checkout.razorpay.com`, Razorpay's frames and API, `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`; styles allow `'unsafe-inline'` for React style attributes; the bundle has no inline script or `eval`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, a `Permissions-Policy` that turns off camera, microphone, geolocation and USB and allows payments only for Razorpay, and `Cross-Origin-Opener-Policy: same-origin-allow-popups` (payment pop-ups). The policy is in `nginx/security-headers.inc.template`. A headless-browser pass over admin and parent pages with this policy (2026-11-30) showed no violations; the Razorpay checkout itself was not exercised (the test gateway is a mock).
- **Extra origins** (runtime environment): `CSP_IMG_EXTRA` for images from elsewhere, typically the S3 bucket when the backend stores files there (`https://<bucket>.s3.ap-south-1.amazonaws.com`); `CSP_CONNECT_EXTRA` if the API is on another origin.
- **Certificate previews** render school-authored HTML in a sandboxed `srcdoc` frame, which inherits this policy: inline styles work, remote images and scripts in a format do not load.
- **Version stamp.** `APP_VERSION` (the commit) is written to `/version.json` and to `<meta name="app-version">`; `node scripts/smoke-test.js <url> --version <sha>` in School-Backend checks it after a deploy.
- `GET /healthz` answers `ok` for load-balancer and container health checks.

## Layout

Same shape as the backend: modules → submodules → folders per file type, with an `index` at each level.

```
src/
  app/                 App providers, router, navigation (navigation/: one file per area), the app shell (shell/: rail, header tabs, menus)
  common/              Framework only, no business logic
    api/               Client: base URL, bearer token, refresh rotation, academic-year header, time limits, ApiError,
                       safe paths; generated/ (OpenAPI copy + types, npm run api:types), contract.ts (type helpers)
    auth/              Session, me + access, can(), route guards, inactivity sign-out (useIdleSignOut)
    academic-year/     Header year switcher (X-Academic-Year-Id)
    hooks/             useApiList / useApiGet / useApiMutation, useListParams (filters in the URL), useForm,
                       useServerSearch, useMoney, useIdempotencyKey…
    ui/                Buttons, form fields, Select, RadioGroup, DataTable, Drawer, Dialog, confirm(), toasts, tabs, badges, charts…
    components/        Shared feature components (activity-log = MA-01, capacity-override, delete-record)
    layout/            Shell slots pages use (ShellHeader, DrillHeader, SideNav)
    errors/            Error boundary, chunk reloads after a release, error reports
    theme/             Text size and day/night preferences
    utils/             format.ts, dates.ts, csv.ts
  modules/
    auth/              sessions (sign-in), credentials (password links, invitations), slips (first sign-in), my-account
    home/              Home page (overview figures, today's work, quick links)
    administration/    settings, imports, audit-logs, access
    users/             accounts, students, parents, teachers, staff, activity, shared
    academics/         academic-years, classes, sections and subjects setup, enrollments, calendar, attendance
                       (+ policy), timetable, scheduling (generator), substitutions, grading, assessments, exams,
                       marks, exam-eligibility, admit-cards, report-cards, certificates, homework, diary,
                       behaviour, student-leaves, nep-policy, holistic-progress, activity
    finance/           fee setup (heads, plans, late-fee rules, structures, concessions), invoices, payments,
                       credits, payment-settings, settlements, ledger, settings, activity
    communication/     announcements, notifications, messaging (SMS/WhatsApp), activity
    reports/           dashboards, exports, government-exports (UDISE+, APAAR)
    files/             documents, activity
    library/           policy, circulation-rules, closures, books, copies, loans, holds, stock-checks, reports
    transport/         vehicles, routes, assignments, fee-slabs, roster
    hostel/            hostels, rooms, allocations, resources, resource-assignments, my-wardenship
    hr/                staff-attendance, leaves, payroll
    inventory/         categories, vendors, items, stock, reports
    helpdesk/          my-tickets, queue, dashboard, categories, faqs
    privacy/           consent overview, erasures, privacy notice and settings; families' own privacy pages
    portal/            /me for students and parents: learning, homework, diary, behaviour, fees, leave,
                       certificates, library, transport-hostel, helpdesk; hr: staff's own attendance, leave, payslips
    platform/          the admin console (/adminConsole): sign-in, schools (onboard, detail, deleted), security, audit
  styles/              tokens.css (light + dark), base, components, layout
```

Each module and submodule has two entry files: `routes.ts(x)` declares its pages (a module's collects its submodules'; `app/router.tsx` mounts the modules' `routes.ts`), and `index.ts` is its public API for other modules (components, hooks, constants; never routes). Another module imports only `@/modules/<module>` or `@/modules/<module>/<submodule>` (their `index.ts`), never a file inside them, and `src/common` imports no module: `npm run lint` checks both (scripts/check-boundaries.js). `npm run check:cycles` (scripts/check-cycles.js, in CI) fails on an import cycle across modules, lazy pages included: because an `index.ts` holds no routes, importing another module's component never pulls in that module's pages (AR-CQF-2). Shared helpers live once in `src/common` (`common/ui`, `common/hooks`, `common/api`, `common/utils/format.ts`, `common/utils/dates.ts`); `npm run lint` also fails when `plural`, `pct`, `hhmm`, `monthLabel`, `addDays`, `PageIntro` or `useMoney` is defined anywhere else (scripts/check-duplicates.js).

Pages are code-split: a submodule's `pages/lazy.ts` declares its pages with `React.lazy`, and its `routes.tsx` imports them from there (never `import X from "./pages/X"`), so each page downloads on its first visit. The shell shows a spinner in the content area meanwhile; a page whose file is gone after a release reloads the app once, then offers a Reload button. The sign-in and password-link pages stay in the main bundle.

## Conventions

- **Permissions decide what is shown.** Use `useAuth().can("users.accounts.update")` or `<Can permission=…>` for buttons, and `RequirePermission` on routes. Check permission keys, never role names. The backend still checks every call.
- **API types** come from the backend's OpenAPI document, never written by hand where the API describes them: `npm run api:types` copies `../School-Backend/docs/openapi.json` (run `npm run docs:openapi` there first; `--from <path>` for another location) into `src/common/api/generated/` and regenerates `schema.ts`; commit both. A module's api file gives them friendly names with the helpers in `src/common/api/contract.ts` (`Schemas["Student"]`, `ApiData<"/users/students">`, `ApiBody<"/users/students", "post">`, `ApiQuery<…>`). A route whose answer the backend does not describe yet has `unknown` data: keep a hand-written type for it. CI and `npm test` fail when the generated types are stale.
- **API paths** never take a value unencoded: build a path from a route param or a record with ``apiPath`/x/${id}` `` or `segment(id)` (`@/common/api`), and the client refuses any path with a `..` segment, a backslash, `?` or `#` (queries go in the `query` argument) (AUD-127). **CSV** built in the browser uses `csvCell`/`toCsv` (`common/utils/csv.ts`), which neutralise spreadsheet formulas (AUD-126). **PDFs** open in a tab only when the answer is `application/pdf` (`openPdf`, AUD-170).
- **API calls** go through `api` from `@/common/api`. Read with `useApiList` / `useApiGet`. Write with `useApiMutation(fn, { invalidate: ["/users"] })`. Query keys start with the API path, so invalidating `"/users"` refreshes every users query.
- **Messages:** show the API's `message` in toasts after writes (`toast.success(res.message)`) and errors as they come (`toast.error(err)`). Map `VALIDATION_ERROR` details onto fields with `form.setServerErrors(err, fieldMap)`.
- **Lists:** pagination, filters and the sort live in the URL (`useListParams`, `sort: ""` among the defaults). Use `DataTable` with `meta` and `onPageChange`; a column with `sortKey` sorts on the server (`sort` + `onSortChange`, `?sort=field:asc|desc`). Open records with `rowHref` (a page) or `onRowClick` (a drawer): the primary column (`primary`, default the first) becomes the row's link or button, so keyboards and screen readers reach it. Below 641 px rows are cards: mark the name column `primary` and a buttons column `action` when the defaults (first column; `actions` or a last column without a header) don't fit.
- **People pickers** search on the server (`useServerSearch`, `StudentSelect`, `useStudentSearch`); never load a directory of students, parents or staff to filter it in the browser.
- **Destructive actions** use `useConfirm()` with a message that names the record.
- **Unsaved work:** a page whose input would be lost calls `useUnsavedGuard(dirty)` (one line): leaving it inside the app asks "Discard unsaved changes?" and closing the browser tab warns. Call `guard.release()` before navigating away right after a save; pass `{ blockSearchChanges: false }` when a new query string keeps the work on screen. `Drawer`/`Dialog` ask before Escape, a click outside or the X discards edited fields on their own; pass `dirty` to follow a form's state, or `dirty={false}` when their inputs are filters.
- **Generated files** (exports, templates, PDFs) use `api.download(path, query)`, which sends the token. **Uploaded files** use the signed `…/download-url` link.
- Styling uses the existing classes and tokens. Inline styles only for one-off spacing.
- **Formatting and size:** Prettier with the backend's settings (`npm run format`, `npm run format:check` in CI). oxlint warns when a file passes 450 lines (blank and comment lines not counted): split it into components and hooks inside its submodule.

## Navigation

- **Left rail:** one icon per module (`MODULES` in `src/app/navigation/`, one file per area).
- **Header:** the active module's submodules as tabs. The header is always the same height.
- **Drill-in header:** a page about one record (student, account, import, role) or an area with its own sections renders `<DrillHeader back title tabs value onChange />` (`@/common/layout/ShellHeader`). It replaces the module tabs with a back arrow, a title and the page's own tabs. Do not render a second row of tabs inside such a page.
- **Many sections:** an area with more sections than fit in the header uses `<SideNavLayout groups>` (`@/common/layout/SideNav`), a grouped list on the left of the content.
- **Right panel:** shortcuts (quick add, my account, text size, day/night). Text size and day/night also live in the account menu.
- **Narrow screens (960 px and below: phones, tablets, 200 % zoom):** the header has two rows: the menu button, where you are (the module's name or the drill-in title), Quick add, bell and account menu; then the tabs on a full-width row. The rail becomes a drawer behind the menu button (modules with their names, the year switcher at the top); while closed it is `inert`. Rows that scroll sideways (header tabs, a side list on a phone) bring the current item into view and fade the ends that hide more (`useStrip` in `common/layout/strip.ts`).

## Layout stability

Nothing that appears after an action may push existing content around. Concretely:

- **Form fields** always reserve their message line: `Field` renders it empty, and an error replaces the hint in the same line (a long error wraps, so it can be read in full). Pass `error` to `TextInput`/`Select` (even `undefined`, as `form.text()` does) so they keep the same markup when an error arrives. The message line is the control's `aria-describedby`; a predicate message ("is required", "must be …", as the API sends) is shown after the field's label ("First name is required"). Setting errors with `form.setErrors({...})` or `setServerErrors` moves focus to the first invalid field.
- **Form-level errors** go in the footer: `Drawer`/`Dialog` `footerStatus`, or `<FormActions error>` under a page form (two lines at most). Never insert an `Alert` above or inside a form on submit.
- **Selection:** the table's "N selected" bar covers the header row (`DataTable` handles it). Don't add bars above tables.
- **Filters:** the filter bar has one height. Filters show no hints or errors (they're hidden by CSS). Say "nothing matches" in the table's empty state, not under a filter. Applied filters are fields in the bar, not an extra row of chips.
- **Conditional notes and banners:** a note that depends on a choice (e.g. a status filter) goes in the empty state or a reserved slot of fixed height. A banner that a page may need (archived year, read-only) is either always present or lives in the header.
- **Buttons** keep their size while loading (`Button loading`). Toggles that change a view swap one region for another of the same place; they never insert above existing content.
- **Async content:** cards that load keep their size with skeletons. Lists keep the previous page while the next loads (`useApiList` does this).
- **Messages after actions** are toasts, which float over the page.
