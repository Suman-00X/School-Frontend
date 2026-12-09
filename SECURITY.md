# Security policy

## Reporting a vulnerability

Please report security problems privately to the repository owner through GitHub's private vulnerability reporting: on this repository's **Security** tab, choose **Report a vulnerability**. Do not open a public issue or pull request, and do not discuss the problem in public until a fix is released.

A useful report says:

- what is affected (page, component, header or file) and the version or commit
- how to reproduce it, step by step, against the local backend with its demo school (`npm run dev:demo` in School-Backend, then `npm run dev` here)
- what an attacker could do with it (for example run script in another person's session, read data left behind after sign-out, get around the Content-Security-Policy)

You will get an acknowledgement, then updates while it is being fixed. Fixes are released as a new tagged version, with the backend when both change (see `docs/RELEASE.md` in School-Backend); reporters are credited in the advisory if they wish.

## What is in scope

- This web app: sign-in and session handling in the browser (tokens, inactivity sign-out, what is kept on the device), rendering of school-authored content (certificate and report-card previews), file and CSV downloads, the admin console's pages (`/adminConsole`)
- The production image: `Dockerfile` and the nginx configuration in `nginx/` (security headers, Content-Security-Policy, the optional `/api` proxy)
- The API has its own repository (School-Backend) and the same policy; a finding that is really in the API can be reported in either

Out of scope: findings that need an already compromised device or browser extension, the Vite development server, missing hardening with no demonstrated impact, and denial of service by sheer volume.

## Testing rules

- Test only against your own local copy. Never test against a school's live service or data.
- Do not access, change or keep other people's data. If you reach real personal data by accident, stop, and say so in the report.
- No social engineering, and nothing that degrades a service for others.

## Supported versions

Only the latest release (the newest `vYYYY.MM.N` tag on the default branch) receives security fixes.
