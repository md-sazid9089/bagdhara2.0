# Final report: first build

This is the state before the independent audit. [QA_REPORT.md](QA_REPORT.md) has the current results and corrects some statements here.

Branch `claude/project-thread-s6xjjt`, base `main`. The head of the branch is the reported state.

## Completed

- Public website moved from the approved HTML to React, with its images, fonts, CSS and motion. The original file is unchanged in `reference/`.
- Payload CMS on PostgreSQL: content, drafts, scheduled publishing, four staff roles.
- Music player with one shared state across the hero, track list, dock and live videos.
- Booking requests, inbox, calendar and conversion to a concert.
- Bag, checkout with cash on delivery, stock control, order page.
- Dashboard with bookings, orders, stock, activity and first-party analytics.
- Press kit and sign-up page.

## Partly completed

- **Songs:** no recordings were supplied. The site plays uploaded audio, and until then offers the official YouTube video. YouTube is blocked in the build environment, so its playback was not seen working.
- **SSLCommerz:** written and switched off. It has never contacted the gateway, not even the sandbox. Unit tests cover the check of its answer.
- **Resend and Cloudflare R2:** connected in code, never used with real accounts.
- **Scheduled publishing:** configured, but no timed run was observed.

## Remaining

- Two-step sign-in for staff.
- Staging deployment.
- Checks in Safari and Firefox and on real phones, and a screen reader pass.

## Architecture

A single Next.js 16 application with Payload 3 and PostgreSQL 16. See [ARCHITECTURE.md](ARCHITECTURE.md).

## Database and local start

```bash
pnpm install
cp .env.example .env        # set PAYLOAD_SECRET (openssl rand -hex 32)
pnpm db:up
pnpm migrate
pnpm seed:demo
pnpm owner:create
pnpm dev
```

## Admin access

`pnpm owner:create` makes the first owner and asks for the password, or reads `OWNER_EMAIL`, `OWNER_NAME` and `OWNER_PASSWORD`. It refuses when an owner exists. No default account or password exists. Sign in at `/admin`.

## Environment variables

Required: `DATABASE_URL`, `PAYLOAD_SECRET`, and `NEXT_PUBLIC_SITE_URL` outside local work. On Vercel also `CRON_SECRET` and `TRUSTED_PROXY_COUNT=1`. The rest is optional and listed in `.env.example`.

Credentials still needed: Neon, Cloudflare R2, Resend, SSLCommerz (sandbox first), Vercel.

## Test results

| Check | Result |
| --- | --- |
| Migration and seed on an empty database, seed twice | Passed |
| TypeScript, ESLint | Passed |
| Unit and database tests | 37 of 37 passed |
| Browser tests, Chromium, production build | 18 of 18 passed |
| Production build | Passed, also without a reachable database |
| Schema against migration | No difference |

The browser tests load the home page at 320x568, 360x740, 390x844, 430x932, 768x1024, 1024x768, 1440x900 and 844x390, and fail on script errors, sideways scrolling or an overfull navigation bar. 1920x1080 was checked once by hand. The test for synchronized playback uses a stand-in for the audio engine, because there are no recordings.

Compared with the original at 1440x900 and 390x844 with motion reduced, each section kept its size and differed in 0 to 1.34% of pixels. Booking differs more, because its form is longer. Scroll motion was compared by eye at both sizes.

Fixed on the way: orders placed at the same moment could block each other, and the bag stayed open over the checkout page.

## Known limitations

- Not invented, so missing: public booking contacts, the band number and member details that the original marked as placeholders. Contacts stay hidden until they are entered in the website settings.
- Checkout is closed after a plain `pnpm seed`. Set the real delivery charges in the shop settings, then open it. The demo charges are samples.
- Online refunds are made in the SSLCommerz panel and then recorded by hand.
- Search engines are asked not to list the site until that is turned on in the website settings.

## Next steps

1. Review the site locally, then upload the recordings.
2. Enter contacts, real concerts, products and delivery charges.
3. Set up staging with Neon and R2, then test Resend and the SSLCommerz sandbox.

## Readiness

| Level | Ready | Why |
| --- | --- | --- |
| Local demo | Yes | The steps above were run and tested |
| Staging | Not yet | The build passes, but no hosted database, storage or deployment was tried |
| Production | No | Needs staging, recordings, real content and tested external services |
