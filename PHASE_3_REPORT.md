# Phase 3 report

Date: 1 January 2027 (Dhaka). This phase worked on the open issues in [QA_REPORT.md](QA_REPORT.md). Nothing was deployed, bought or sent, and no real account was used.

**Result.** All open issues that can be solved without outside accounts are solved and tested, with one exception: the mobile performance score is 87, and the target was 90. The overall score is 93. The wish was 95 or more, and the evidence does not support that yet.

## 1. Issues addressed from QA_REPORT.md

| Issue in the audit | Priority | State |
| --- | --- | --- |
| No two-step sign-in for staff | P1 | Solved |
| An abandoned online payment keeps its stock, and the customer cannot retry | P1 | Solved against a local stand-in. SSLCommerz itself was not reached |
| Mobile performance around the target | P2 | Much better, target of 90 not reached (section 8) |
| No full script policy | P2 | Solved |
| No order email to customers | P2 | Solved up to the mail service. No real email was sent |
| Scheduling an incomplete draft fails silently | P3 | Solved |
| Several servers keep old content for up to 5 minutes | P3 | Solved, checked with two server processes |
| Wrong file names when R2 is switched on | P3 | Solved against a local S3 stand-in |
| Older photos have no smaller copy | P3 | Solved with a command |

## 2. Changes implemented

**Two-step sign-in.** Owners, managers and shop managers need a password and a code from an authenticator app. Content editors may turn it on. The check sits around the one function with which Payload recognises a user, so it also covers the REST API. There are ten recovery codes, a lock after five wrong codes, a fresh code for changes to accounts, a reset by another owner, and `pnpm mfa:reset` on the server as the last way back in. The plugin `payload-totp` was not used.

**Reservations and payment retry.** An online order holds its stock for 15 minutes (adjustable). After that the stock comes back exactly once, also when several servers run the work at the same time. The customer can pay again from the order page, with a new transaction ID for each attempt. A late payment takes the stock again if there is enough. If not, staff see it on the dashboard. Cash on delivery works as before. Online payment stays off by default.

**Customer emails.** Orders queue an email when they are received, paid, confirmed, sent, delivered or cancelled. Emails are sent outside the order, up to five times, and a mail problem never stops an order. Without a mail service they are marked as skipped.

**Scheduled publishing.** A draft with missing fields is refused at once, and the editor names the fields. If publishing fails later, the dashboard shows the reason and a button to try again.

**Cache.** Every change writes a row in the database, and that row is part of the cache key. All servers show a change on the next visit.

**Media.** Every file gets a unique name. `pnpm media:derivatives` makes missing sizes, and `pnpm media:to-r2` copies files to R2. Neither replaces or deletes a file.

**Content Security Policy.** Every page has its own nonce. Section 9 has the details.

**First screen on phones.** Section 8 has the details.

**Found and fixed on the way.**

- Switching online payment on or off had no effect for up to 5 minutes, because the old setting stayed in the cache.
- The JSON view in the dashboard loaded its editor from another company's server. It is now plain text from our own server.
- A new email could miss the delivery right after it by half a millisecond and then wait a minute.

## 3. Files modified

121 files against the audited commit `39861ea`: 59 new and 62 changed, plus this report. Much of the line count is generated migration snapshots. `git diff --stat 39861ea` gives the full list. The main ones:

| Area | Files |
| --- | --- |
| Two-step sign-in | `src/services/mfa.ts`, `mfa-crypto.ts`, `src/endpoints/mfa.ts`, `src/hooks/accounts.ts`, `src/collections/security.ts`, `src/components/admin/*Step*.tsx`, `src/seed/reset-mfa.ts` |
| Orders and payments | `src/services/payments.ts`, `sslcommerz.ts`, `orders.ts`, `order-problem.ts`, `src/hooks/commerce.ts`, `src/collections/commerce.ts`, `src/components/order/PayAgain.tsx`, routes under `src/app/api/site` |
| Emails | `src/services/order-emails.ts`, `order-email-template.ts`, `src/lib/email-capture.ts` |
| Background work | `src/services/maintenance.ts`, `src/app/api/site/maintenance/route.ts`, `src/instrumentation.ts` |
| Publishing and cache | `src/services/scheduling.ts`, `src/endpoints/scheduling.ts`, `src/hooks/revalidate.ts`, `src/services/content.ts` |
| Media | `src/lib/media-names.ts`, `src/hooks/media.ts`, `src/services/media-maintenance.ts` |
| Security policy | `src/proxy.ts`, `src/lib/csp.ts`, `next.config.ts` |
| First screen | `src/app/(frontend)/layout.tsx`, `src/lib/client/gsap.ts`, `motion.ts`, `src/styles/refinements.css`, `src/components/hero`, `FooterBloom.tsx` |

`reference/` and `src/styles/reference.css` are unchanged.

## 4. New migrations

| Migration | Content |
| --- | --- |
| `20270101_054943_phase_3` | Tables for two-step sign-in, the security log, customer emails and content changes. Order columns for reservations. **It ends all staff sessions, so everyone signs in again** |
| `20270101_060822_picture_size` | Columns for the 720 px picture size. Run `pnpm media:derivatives` once afterwards |

The first was also rolled back and applied again on a filled database. All four migrations ran on an empty one.

## 5. New environment variables

| Variable | Use | Needed |
| --- | --- | --- |
| `MFA_ENCRYPTION_KEY` | Encrypts authenticator keys, 32 characters or more | Recommended in production. Otherwise the key comes from `PAYLOAD_SECRET` |
| `PAYMENT_RESERVATION_MINUTES` | How long an online order holds stock | No, 15 |
| `MEDIA_DIR` | Folder for uploads without R2 | No, `./media` |
| `EMAIL_CAPTURE_DIR` | Local only. Writes emails to a folder | No |
| `SSLCOMMERZ_LOCAL_URL` | Local only. Address of the payment stand-in | No |

A server with a public address refuses to start with either of the last two. `CRON_SECRET` existed before and now also protects `/api/site/maintenance`.

## 6. New automated tests

68 new tests, 57 in `pnpm test` and 11 in the browser. No test was removed or skipped. Existing tests were adapted in three places: the owner's browser test now goes through two-step sign-in, one import path changed, and the cache test now reads the new database value.

| File | Covers |
| --- | --- |
| `tests/integration/mfa.test.ts` | Roles, setup, wrong and repeated codes, lock, recovery codes, resets, encryption, the API with only a password |
| `tests/integration/payments.test.ts` | Expiry, several workers at once, late, double and wrong payments, retry, emails |
| `tests/integration/publishing.test.ts` | Incomplete drafts, failed jobs, retry, cache value |
| `tests/integration/media.test.ts`, `bucket.test.ts` | Unique names, missing sizes, copy to a bucket, nothing overwritten |
| `tests/unit/rules.test.ts` | Dates, amounts, policy rules |
| `tests/e2e/admin.spec.ts` | Two-step screens, recovery code, a change reaching a second server, upload, schedule warning |
| `tests/e2e/payment.spec.ts` | Failed payment, retry, cancelled payment |
| `tests/e2e/security.spec.ts` | Policy and nonce on each page, blocked injected code |
| `tests/e2e/site.spec.ts` | Small pictures on phones, the page without the animation library |

## 7. Test results

| Command | Audit | Now |
| --- | --- | --- |
| `pnpm install --frozen-lockfile` | passed | passed |
| `pnpm migrate` on an empty database | 2 migrations | 4 migrations |
| `pnpm seed:demo`, twice | 76, then 0 records | 76, then 0 records |
| `pnpm typecheck` | 0 errors | 0 errors |
| `pnpm lint` | 0 errors, 0 warnings | 0 errors, 0 warnings |
| `pnpm test` | 45 passed | 102 passed |
| `pnpm test:e2e` | 20 passed | 31 passed, Chromium |
| `pnpm build` | passed | passed |
| `pnpm audit` | nothing known | nothing known |

In the first final run of `pnpm test`, 2 of 102 tests failed. One expected two picture sizes where there are now three. The other showed the half-millisecond problem from section 2. Both were corrected, and the full run after that passed.

Also checked by hand or script: the list and one record of 19 collections and 4 settings pages in the dashboard, without a policy violation or script error, the QR code read by an independent decoder, and the email in a browser.

**Design.** Nine sections were compared with the audited build at 412x823 and 1440x900. Page heights are the same. On desktop, eight sections are identical to the pixel. On the phone they differ in at most 0.65% of pixels, and by eye not at all. The petals in the footer are now image files instead of markup in the page, and their edges are drawn slightly differently (4.00% and 8.65% of pixels, not visible in a side-by-side view). The positions of the animated parts are the same at all eight scroll depths that were compared on both sizes.

## 8. Performance before and after

Lighthouse 12, production build. Before and after were measured on the same machine. The audit's 82 to 89 came from another machine, so the two cannot be compared directly.

| Mobile, median | Before | After | Target | Met |
| --- | --- | --- | --- | --- |
| Score, three runs | 65 (64 to 65) | **87 (86 to 87)** | 90 | **No** |
| Largest picture, estimated for a slow phone | 6.5 s | 3.8 s (3.77 to 3.81) | below 2.5 s | **No** |
| First content | 2.7 s | 1.7 s | none set | |
| Blocking time | 328 to 347 ms | 137 ms (126 to 158) | none set | |
| Layout shift | 0 | 0 | below 0.1 | Yes |
| Page (HTML), compressed | 80 KB | 32 KB | none set | |

| Other measurements | Before | After |
| --- | --- | --- |
| Mobile, network and processor really slowed down instead of estimated | 71 and 74, largest picture 2.5 and 2.2 s | 83 in three runs, largest picture 1.8 s |
| Mobile through HTTP/2, as most hosts serve it | 73 (one run) | 89 (89 to 91), largest picture 3.2 s |
| Desktop score | 96 (95 to 96) | 95 in three runs. The target was above 95, so just missed |
| Desktop largest picture | 1.4 s | 1.4 s |
| Frame time while scrolling, phone and desktop size | 16.7 ms, none above 50 ms | the same |
| Accessibility, best practices | 100, 100 (audit) | 100, 100 |

One of the HTTP/2 runs overlapped with another measurement. The frame times come from this machine's processor, not from a phone. INP and field data need real visitors and were not measured.

**What was slow.** The largest picture is the metal of the train. Its file is small. It waited because the browser fetched and worked on everything else first: a long page, five fonts, large pictures, the animation library, and the layout of all sections.

**What changed.** The metal is requested first. Sections below the first screen are laid out after it is painted, one by one. GSAP loads after the first paint. The petals moved out of the page, where they were sent twice. The Latin letters of the same typeface have a file of their own. Phones get pictures in the size they show. Date and currency formatting no longer blocks the start. The animations, the artwork and the typefaces are all still there, and nothing depends on whether Lighthouse is looking.

**Why not 90.** Lighthouse's estimate counts everything that arrives before the first paint. On a local server that is nearly everything. What is left is mostly the framework itself (about 170 KB), two fonts and the train. Going further would mean cutting artwork or fonts, which was ruled out.

## 9. Security improvements

- Two-step sign-in, encrypted authenticator keys, hashed recovery codes, a security log, and a fresh code for account changes.
- Scripts run only with a nonce that changes on every visit. `unsafe-inline`, `unsafe-eval` and wildcards are not allowed for scripts in production. Injected code was tried and blocked.
- The website and the dashboard have separate policies. Uploads may go only to the configured bucket, and videos may come only from YouTube.
- Files and API answers can never run as a page.
- New headers: `Cross-Origin-Opener-Policy`, and payment and USB switched off in `Permissions-Policy`. HSTS is sent only with an `https` address.
- Two exceptions remain on purpose. Style attributes are allowed, because GSAP and CMS pictures need them. The dashboard allows style elements without a nonce, because Payload creates them.

## 10. Remaining known limitations

- Mobile performance is 87, not 90.
- Not checked: real phones, a screen reader, real video playback (YouTube cannot be reached from here).
- SSLCommerz: the format of the transaction query and the spelling of the cancelled status could not be confirmed in official documents. Both known spellings are accepted. This must be checked in the sandbox before online payment is switched on.
- If a server stops in the moment between sending an email and noting it, the customer can get that email twice.
- Refunds are never automatic. Staff decide.
- With R2, files that go straight from the browser show their cleaned-up name as the original name.
- After an update of Payload, the tests must run before a release. They show when the sign-in check or the theme script has changed.

## 11. External integrations awaiting credentials or content

| Item | Code | Tested with | Still needed |
| --- | --- | --- | --- |
| SSLCommerz | ready, off | local stand-in | sandbox account |
| Resend | ready | emails written to a folder | account and sender domain |
| Cloudflare R2 | ready | local S3 stand-in | account, bucket, CORS rule |
| Hosted database, hosting | independent of the host | local PostgreSQL 16 | a choice |
| Content | fields ready | samples | recordings, booking contacts, concerts, products, delivery charges |

## 12. Start locally

You need Node 22 or later, pnpm 10 and Docker.

```bash
git checkout claude/project-thread-vupxbu
pnpm install
cp .env.example .env         # new setup only; then set PAYLOAD_SECRET: openssl rand -hex 32
pnpm db:up
pnpm migrate
pnpm seed:demo               # new setup only
pnpm media:derivatives       # existing setup only: makes the new picture size
pnpm owner:create            # new setup only
pnpm build && pnpm start     # or: pnpm dev
```

Website: http://localhost:3000. Dashboard: http://localhost:3000/admin. At the first sign-in, connect an authenticator app and keep the recovery codes.

Browser tests, with your own server stopped:

```bash
E2E_OWNER_EMAIL=you@example.com E2E_OWNER_PASSWORD='your password' pnpm test:e2e
```

To try a payment without SSLCommerz, run `node tests/support/gateway.mjs 4010` and start the site with `SSLCOMMERZ_ENABLED=true SSLCOMMERZ_STORE_ID=local SSLCOMMERZ_STORE_PASSWORD=local SSLCOMMERZ_LOCAL_URL=http://127.0.0.1:4010`.

## 13. Git

- Branch: `claude/project-thread-vupxbu`, based on `39861ea` of `claude/project-thread-9ifm57`.
- The pull request targets `claude/project-thread-9ifm57`. Merge pull request 1, then 2, then this one. None was merged here.
- `git log 39861ea..claude/project-thread-vupxbu` lists the commits.

## Scores

These are judgements by the author of the changes, not by an independent auditor.

| Area | Previous | Current | Evidence |
| --- | --- | --- | --- |
| Frontend completeness | 92 | 93 | Payment retry and order states added. Real recordings are still missing |
| Visual fidelity | 97 | 97 | Unchanged. Section 7 |
| Mobile responsiveness | 92 | 92 | Unchanged. The same eight screen sizes pass. No real phone |
| Backend completeness | 88 | 95 | Reservations, retry, emails and maintenance, with 57 more tests. Outside services not reached |
| Admin dashboard | 90 | 94 | Two-step screens, schedule warnings, payments that need attention |
| Database integrity | 93 | 95 | Rollback tested, stock returned once with several workers. No hosted database |
| Frontend-backend integration | 94 | 96 | A change reaches a second server, and the payment round trip works in the browser |
| Security readiness | 82 | 94 | Two-step sign-in and a nonce policy. No outside security test |
| Performance | 82 | 87 | Same machine: 65 before, 87 after. Target of 90 not reached |
| **Overall** | **88** | **93** | Judgement over the rows above |

## Readiness

| Stage | Ready |
| --- | --- |
| Local implementation | Yes, apart from the missed performance target |
| Setting up hosting, database and accounts | Yes |
| Production | No. It needs the accounts and content of section 11, a test in staging, and real phones |
