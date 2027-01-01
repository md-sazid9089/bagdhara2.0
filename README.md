# Bagdhara

Official website and admin dashboard of the band Bagdhara. Next.js, TypeScript, Payload CMS, PostgreSQL, Tailwind and GSAP.

## Start locally

You need Node 22 or later, pnpm 10 and Docker (or your own PostgreSQL 16).

```bash
pnpm install
cp .env.example .env        # then set PAYLOAD_SECRET, for example with: openssl rand -hex 32
pnpm db:up                  # PostgreSQL in Docker
pnpm migrate
pnpm seed:demo              # verified content plus samples; use `pnpm seed` for verified content only
pnpm owner:create           # asks for the email address, name and password (12 characters or more)
pnpm dev
```

The first sign-in asks for an authenticator app on a phone, such as Google Authenticator. Keep the ten recovery codes that it shows.

The website is at http://localhost:3000 and the dashboard at http://localhost:3000/admin.

Samples are visible only while `DEMO_CONTENT=true`. Keep it `false` in staging and production: a production server with a public address refuses to start with it.

## Commands

| Command | Use |
| --- | --- |
| `pnpm build`, `pnpm start` | Production build and server |
| `pnpm typecheck`, `pnpm lint` | Static checks |
| `pnpm test` | Unit and database tests. Creates and uses databases whose names start with `bagdhara_test` |
| `pnpm test:e2e` | Browser tests against a production build and a `seed:demo` database. Set `E2E_OWNER_EMAIL` and `E2E_OWNER_PASSWORD` to include the dashboard. Stop your own server first, because the tests start two servers and a stand-in for SSLCommerz |
| `pnpm mfa:reset` | Resets two-step sign-in for the account in `ACCOUNT_EMAIL`, when both the phone and the recovery codes are lost |
| `pnpm maintenance` | One round of the work that a running server does every minute: ends old reservations, sends waiting emails, publishes on schedule |
| `pnpm media:derivatives` | Makes missing picture sizes. `DRY_RUN=true` only reports |
| `pnpm media:to-r2` | Copies files from `./media` to R2. Never replaces or deletes a file. `DRY_RUN=true` only reports |
| `pnpm migrate:create <name>` | New migration after a change to the collections |
| `pnpm generate:types`, `pnpm generate:importmap` | After a change to the collections or admin components |

The browser tests write bookings and orders, and reset two-step sign-in of the account that they use. Never point them at a real database.

## More

- [ARCHITECTURE.md](ARCHITECTURE.md): structure, data, workflows and deployment
- [PROGRESS.md](PROGRESS.md): what is done and what is left
- [QA_REPORT.md](QA_REPORT.md): independent audit, open issues and readiness
- [PHASE_3_REPORT.md](PHASE_3_REPORT.md): what was done about the open issues of the audit, with measurements
- [FINAL_REPORT.md](FINAL_REPORT.md): state of the first build
- `reference/`: the approved design, exactly as delivered
