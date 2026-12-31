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

The website is at http://localhost:3000 and the dashboard at http://localhost:3000/admin.

Samples are visible only while `DEMO_CONTENT=true`. Keep it `false` in staging and production: a production server with a public address refuses to start with it.

## Commands

| Command | Use |
| --- | --- |
| `pnpm build`, `pnpm start` | Production build and server |
| `pnpm typecheck`, `pnpm lint` | Static checks |
| `pnpm test` | Unit and database tests. Creates and uses the database `bagdhara_test` |
| `pnpm test:e2e` | Browser tests against a production build and a `seed:demo` database. Set `E2E_OWNER_EMAIL` and `E2E_OWNER_PASSWORD` to include the dashboard |
| `pnpm migrate:create <name>` | New migration after a change to the collections |
| `pnpm generate:types`, `pnpm generate:importmap` | After a change to the collections or admin components |

The browser tests write a booking and an order. Never point them at a real database.

## More

- [ARCHITECTURE.md](ARCHITECTURE.md): structure, data, workflows and deployment
- [PROGRESS.md](PROGRESS.md): what is done and what is left
- [QA_REPORT.md](QA_REPORT.md): independent audit, open issues and readiness
- [FINAL_REPORT.md](FINAL_REPORT.md): state of the first build
- `reference/`: the approved design, exactly as delivered
