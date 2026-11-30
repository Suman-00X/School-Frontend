# Decisions (web app)

Choices a reviewer should know about. The backend's decisions are in `../School-Backend/docs/DECISIONS.md`.

## Audit remediation (2026-11)

- **AR-F1-1 (AUD-062)** Render errors are caught at three levels: every page under the shell (`RouteError`: the rail, header and year switcher stay), the router root (`RootRouteError`: sign-in pages and the shell itself) and a class boundary around the providers (`AppErrorBoundary`). "Try again" re-navigates to the same address (clears the router's error); the stack is shown only in development builds. Errors go through `reportError()` (`src/common/errors/report.ts`): console in development, and in production only to a reporter registered with `setErrorReporter()`; none is registered yet, so nothing leaves the browser until an error service is chosen.
