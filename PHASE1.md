# FemCare AI engineering audit and rollout plan

Baseline b43c702 on main. Review covers the tracked file inventory, React entry and dashboard, API client, session adapter, all ten Nitro endpoints, SQL call sites, project configuration and four original browser tests. Shared UI primitives and generated dependency files received a static scan. No production database, personal records, provider configuration or deployment was inspected. This is a code audit, not a penetration test or clinical validation.

## Findings and disposition

| Priority | Area | Evidence and impact | This increment and remaining work |
| --- | --- | --- | --- |
| P0 | Account boundary | Index reset only cycles on logout. Symptoms, selections, consent, forecast, wearable flag and summaries could survive account switches. Initial data used demo cycles even during signed-in loading. The API helper ignored its user argument and another tab could change the cookie. | Mount fresh dashboard state per identity, start accounts empty, bind requests to expected user and hide dashboard on 401. Only the upstream session supplies SQL ownership. Next test direct A to B transitions with slow requests and tab focus, provider expiry and failed sign-out. No continuous session monitor. |
| P0 | Storage | No DDL or migrations. Import-time Neon initialization could fail before validation. Every SQL call assumes an authenticated owner. | Atomic fresh database baseline, lazy connections and generic 503. Existing schema unknown. Verify grants, role boundaries and recovery on an isolated branch. No database row security or deletion cascade assumed. |
| P0 | Auth proxy | /api/auth/** forwards cookies and selected headers, rewrites secure cookie attributes for HTTP, proxies upstream responses and allows arbitrary auth subpaths. Session lookup treated outages as logout. | Lookup now rejects blank IDs and redirects, times out and distinguishes outages. Verify HTTPS and forwarded protocol on Vercel, restrict preview handling to local development, inventory required cookies and endpoints, review Origin and CSRF policy and provider error bodies. Test cookie rotation and email verification before release. |
| P1 | GET and POST /api/cycles | Date regex admitted impossible or reversed dates. Reads and forecasting scan all starts. Duplicate starts affect dashboard average differently from insights. | Strict dates, order and enum checks. Empty history shows a dash. Decide duplicate semantics with product owners before adding uniqueness. Add pagination. |
| P1 | GET and POST /api/symptoms | Unvalidated day reached SQL. Day-only refresh replaced calendar history. Latest 500 entries can omit older days. UTC defaults may differ from local dates. | Validate day and batch, retain deduplication, refresh full recent history. Add explicit day loading and timezone tests. |
| P1 | GET and PUT /api/consents | Upsert requires unique owner and purpose. Policy version was unchecked for type or whitespace. Withdrawal left summary visible. | Validate fields, hide results on withdrawal. Pending initial fetch can race changes. Serialize updates, invalidate stale responses, define server policy versions. |
| P1 | GET /api/forecast/cycle and /api/insights/personal | Both require ml_analysis consent. Forecast averages up to six filtered intervals. Confidence and range are heuristics. Summary counts symptom rows, not distinct visits. | Existing calculation unchanged. Refresh after writes, test withdrawal races and 403 paths. No validated accuracy. Require clinical review before screening, triage or treatment deployment. |
| P1 | POST /api/kaggle/analyze | Computes descriptive statistics on submitted rows and stores summary. No Kaggle client or UI. Malformed rows could throw. | Validate row shapes and name. Add byte, column and rate limits before parsing, finite aggregate checks and retention review. |
| P1 | Reliability and privacy | Several initial reads silently swallow failures. Success after a write followed by failed refresh can prompt duplicate retries. No central telemetry redaction policy. | Generic storage errors, cross-site browser mutation check and private no-store header on middleware path. Verify error and proxy cache headers separately. Add retry-safe mutations, safe error categories and redacted logging. |
| P1 | Deployment | vercel.json catch-all targets index.html and may shadow Nitro APIs depending on routing precedence. Original TypeScript projects excluded backend and tests. | Added type coverage and PR checks. Verify JSON status codes, cookies and SPA fallback on an authorized preview before changing rewrites. No production deploy job. |
| P2 | Product placeholders | Preview cycles, static spark bars, recovery score and chart are illustrative. Family connections, notifications, privacy toast and stage setup are incomplete. Wearable buttons toggle one shared consent. Print invokes browser print. | Keep design. Remove misleading sample graphics from signed-in views or label each one. Distinguish unavailable actions. No device sync, family access, clinical export or ML service was added. |

## Database contract and operation

Use Node 24, pnpm 11.25.0 and a PostgreSQL 16 client. Install with `pnpm install --frozen-lockfile`. Inject DATABASE_URL (least-privilege application connection) and NEON_AUTH_BASE_URL (Neon Auth endpoint without trailing slash) into the server process through a secret manager. Never prefix them with VITE_. Configure trusted origins for each environment. Use HTTPS outside local development. Start with `pnpm dev`. Use separate credentials for migrations via libpq environment or a protected service file.

On a disposable empty database only, verify the target first and run
```sh
psql -X -v ON_ERROR_STOP=1 -f migrations/001_health.sql
psql -X -v ON_ERROR_STOP=1 -f tests/schema.sql
```

Apply numbered files once in ascending order and record the revision externally. No automatic migration at startup. Existing tables abort the transaction. For existing deployments compare a schema-only export including constraints, defaults, ID types, indexes and grants with the baseline. Prepare a reviewed forward migration for differences. Take a restore point and test recovery on a clone. Roll back failed transactions or restore the branch snapshot after a committed migration. Never drop populated tables to replay the baseline.

All four tables use nonempty text user_id from Neon Auth. Auth tables remain provider-managed. Cycles use UUIDs, date range and nullable flow. Symptoms use integer identity, code, intensity 1–10, day and creation time. Both have owner/date indexes. Consents store one current decision per owner/purpose with policy version and update time. Analysis runs store UUID, name, row count, JSONB summary and creation time. Grant the runtime role only required SELECT and INSERT privileges, consent UPDATE and any necessary sequence access. Do not grant browser access.

## Verification and next increments

1. Local checks passed with frozen installation, pnpm typecheck, lint (six existing Fast Refresh warnings), three Node tests, production build and seven Playwright tests including HTTP checks. First browser run found two matching Create account controls. The test now targets main. Two generated UI interfaces have a narrow lint exception. Vite warns about deprecated esbuild configuration, old browser data and a roughly 993 kB minified client chunk.
2. Reproduce with `pnpm test:unit`, `pnpm build`, `pnpm exec playwright install chromium` and `pnpm test:foundation`. Locally CHROMIUM_PATH selected system Chromium. The isolated server uses synthetic loopback auth, no DB credentials and browser fixtures for selected reads. Normal Dyad tests retain the external server workflow. Treat traces as sensitive and run with synthetic records only.
3. Migration and rollback-only SQL checks passed locally in PGlite. CI uses PostgreSQL 16. GitHub Actions, Vercel and live Neon are unverified. No live sign-in or successful Neon writes were tested.
4. Next P0 acceptance gate is a disposable Neon branch with two synthetic accounts. Confirm read/write isolation, logout, session expiry, mismatched cookies, consent denial and withdrawal, and delayed responses across account changes. Verify no prior data appears in UI, print view, network responses or logs. Require the Foundation check and Vercel preview smoke tests before release.
5. Then address P1 API limits, error UX, refresh races and deployment routing. Follow with P2 placeholder cleanup, dependency advisory review, smaller client chunks and stricter frontend types. Keep later roadmap work separate.

## Preview storage troubleshooting

Check the signed-in dashboard on a fresh load before repeating a failed write. An earlier version used a second GET after the insert and could report a read failure as a failed save. The cycle form now uses the row returned by INSERT. A lost response can still leave write status uncertain.

| Safe reference | Operator check |
| --- | --- |
| DB_MISSING | Verify DATABASE_URL is present in the active Preview deployment. |
| DB_FORMAT | Use the raw Neon PostgreSQL URI for the preview branch. The server also accepts a quoted psql copy without executing it. |
| DB_AUTH | Check the database role and credential in the provider console. |
| DB_ACCESS | Review schema and table grants for the runtime role. |
| DB_SCHEMA | Compare branch, database, search path, tables and columns before applying any migration. |
| DB_CONSTRAINT | Check deployed constraints against the migration. |
| DB_QUERY | Unclassified driver, connectivity or query failure. Check service health and sanitized provider diagnostics. |

Never share raw connection strings, cookies or SQL parameters. A successful deployment alone does not verify database access.
