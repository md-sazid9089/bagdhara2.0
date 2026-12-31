# QA report: Bagdhara website

Independent audit of the first build, 1 January 2027 (Asia/Dhaka). The audit started from branch `claude/project-thread-s6xjjt` (commit `d876db7`) and treated its own reports as claims, not evidence. Fixes are on `claude/project-thread-9ifm57`.

## 1. Executive summary

The first build was sound in structure and very close to the approved design, but it was not as finished as its report said. The audit found 27 defects, one of them critical, and fixed all 27. The final regression passes from an empty database: 45 of 45 unit and database tests, 20 of 20 browser tests, types, lint and production build.

The site is ready to demonstrate, locally and to a client. It is not ready for production: no hosted environment has been tried, the outside services have only met local stand-ins, staff have no two-step sign-in, and the band's recordings, contacts, concerts and products are still missing.

| Readiness level | Verdict | Reason |
| --- | --- | --- |
| LOCAL DEMONSTRATION | Ready | Installed, migrated, seeded, built and tested from empty |
| CLIENT DEMONSTRATION | Ready, on a local machine | Say beforehand that concerts, products and prices are samples and that songs have no recordings yet |
| STAGING | NOT READY yet; no known code blocker | Needs a chosen host, a hosted database and file storage |
| PRODUCTION | NOT READY | See sections 7 and 17 |

| Area | Score /100 | Evidence |
| --- | --- | --- |
| Frontend completeness | 92 | All sections, checkout, press kit and sign-up work. Real recordings are missing |
| Visual fidelity | 97 | Outside Booking and the footer, at most 0.09% of pixels differ clearly (section 8) |
| Mobile responsiveness | 92 | 13 sizes in Chromium and 12 in Firefox and WebKit pass. No physical device was used |
| Backend completeness | 88 | Every workflow works. No two-step sign-in, customer emails or online payment retry |
| Admin dashboard | 90 | All 32 menu pages open, with full editing, publishing and roles |
| Database integrity | 93 | 101 foreign keys, locked stock, protected records in use, repeatable seed |
| Frontend-backend integration | 94 | Published, edited, unpublished and scheduled content reaches the site without a rebuild |
| Security readiness | 82 | Access rules pass everywhere. No two-step sign-in and no full script policy |
| Performance | 82 | Desktop 99. Mobile 82 to 89, with the largest picture at 2.8 s against a target of 2.5 s |
| **Overall** | **88** | The auditor's overall judgement of the rows above |

The scores are the auditor's judgement. The figures next to them are measured.

## 2. Original requirements completion matrix

Statuses: PASS, FAIL, PARTIAL, BLOCKED (cannot be verified here), NOT IMPLEMENTED.

| Requirement | Status | File or module | Verification | Result | Remaining issue |
| --- | --- | --- | --- | --- | --- |
| Approved HTML preserved | PASS | `reference/` | Byte comparison with the upload | Identical | None |
| Navigation and mobile menu | PASS | `components/layout` | Browser tests, 13 sizes | No overlap, focus returns | None |
| Hero windows | PASS | `components/hero` | Pixel comparison | 0.00% differ | None |
| Music section and player | PARTIAL | `components/music`, `lib/client/player.ts` | Test tone in Chromium | One sound source, controls agree | No recordings. YouTube playback not seen |
| Tour and filter | PASS | `components/tour` | Browser test, content test | Works | Real concerts to be entered |
| Lineup and profiles | PASS | `components/lineup` | Browser test, motion comparison | Works | Some biographies were placeholders and are left out |
| Story journey | PASS | `components/story` | Motion comparison at 4 positions | 0.00% differ | None |
| Live videos | PARTIAL | `components/live` | Browser test with YouTube blocked | Frame opens, music pauses | Real playback not seen |
| Merch, quick view, bag | PASS | `components/merch`, `bag` | Browser test | Works, survives a reload | Real products to be entered |
| Booking form | PASS | `components/booking`, `services/bookings.ts` | 54 workflow checks (with commerce) | Stored, validated, no duplicates | Real contacts to be entered |
| Section transitions | PASS | `styles/refinements.css` | 13 scroll positions, 2 sizes | No seams | None |
| Responsive layout | PASS | `styles` | Three browser engines | No sideways scroll or cut-off text | Physical devices not tested |
| Collections and globals | PASS | `src/collections`, `src/globals` | 26 content checks | Create, draft, publish, edit, unpublish, delete | None |
| Dashboard and metrics | PASS | `components/admin` | 15 browser checks | Works, also at 390 px | None |
| Four staff roles | PASS | `src/access` | Every role against every collection and global | No wrong permission left | None |
| Drafts and versions | PASS | `collections/shared.ts` | API and browser | Works | None |
| Scheduled publishing | PASS | `instrumentation.ts`, `hooks/revalidate.ts` | Timed run on a freshly started server | Song appeared within 5 s of the minute | An incomplete draft fails with only a server log entry |
| Booking to concert | PASS | `services/bookings.ts` | API, database test | Stays private until approved | None |
| Checkout, cash on delivery | PASS | `services/orders.ts` | API, browser, simultaneous buyers | 6 buyers for 2 items gave 2 orders | Real delivery charges to be entered |
| Online payment (SSLCommerz) | BLOCKED | `services/sslcommerz.ts` | Local stand-in only | 15 of 15 checks with email | Sandbox account needed |
| Email (Resend) | BLOCKED | `services/notify.ts` | Local stand-in only | Failure never loses a booking | Account needed |
| File storage (R2) | BLOCKED | `payload.config.ts` | Local S3 stand-in | Uploads work after a critical fix | Account needed |
| Press kit | PASS | `app/(frontend)/press-kit` | Browser, three engines | Works | None |
| Analytics | PASS | `services/analytics.ts` | Database and dashboard | No IP address or visitor ID stored | None |
| Two-step staff sign-in ("where feasible") | NOT IMPLEMENTED | none | Code review | Missing | Decision needed (section 7) |
| Search engine basics | PASS | `sitemap.ts`, `robots.ts`, `lib/structured-data.ts` | Output read, Lighthouse | 100 with listing turned on | None |
| Unit, database and browser tests | PASS | `tests/` | Run | 45 and 20 pass | Browser tests run in Chromium only |
| Documentation | PASS | `*.md` | Compared with behaviour | Updated | None |
| Hosting independence | PASS | whole project | Ran as a plain Node server | No Vercel service needed | Docker was not available to test `pnpm db:up` |

## 3. Features implemented

Website with nine sections in English and Bengali, shared music player, member profiles, tour filter, product quick view, bag, checkout, private order page, booking form, press kit and mailing list. Dashboard with overview, booking inbox, calendar, orders, stock, analytics, media library, drafts, versions and scheduling. Server rules for prices, stock, order states, roles, rate limits and duplicate submissions.

Added by this audit: `/api/health`, `/sitemap.xml`, `/robots.txt`, structured data, basic security policy headers, a large copy of each uploaded photo, protection for records in use and the 12-character password rule.

## 4. Missing features

- Two-step sign-in for staff.
- Email to the customer after an order. Only the band is told.
- Retry of a failed online payment from the order page.
- The home page shows one album. More can be stored.
- A full script security policy. The present one covers framing, base address and plugins.

## 5. Bugs discovered and 6. Bugs fixed

All 27 were reproduced, fixed and checked again.

| Severity | Defect | Fix |
| --- | --- | --- |
| P0 | Turning on R2 storage broke every page with media, because database columns were missing | Columns always exist; migration added |
| P1 | Deleting a photo, venue or album in use silently emptied the records that used it | Deletion is refused and names the record |
| P1 | Deleting a product or variant failed with a server error | Unsold variants are removed with it |
| P1 | An approved concert with a draft venue never appeared, without a message | Publishing explains what to do |
| P1 | Staff passwords of 3 characters were accepted | At least 12 characters |
| P1 | Scheduled publishing never ran after a restart until someone opened the dashboard | The timer starts with the server |
| P1 | "Turn motion off" was cut off on tablets and landscape phones | Footer wraps |
| P1 | No sitemap, robots file, canonical address or structured data | Added; samples are never included |
| P1 | Slow on phones (63), and the page was requested twice | Later pictures and sections wait; header limited to the dashboard |
| P1 | 5 known vulnerabilities in dependencies, 3 of them high | Fixed versions pinned; the audit is now empty |
| P2 | Scheduled content reached the site up to 5 minutes late | Every change renews the cached content |
| P2 | Seeding again could duplicate 16 photos when old files were in `./media` | Photos are found under their stored name |
| P2 | Press kit, checkout and order pages had lost their section spacing | Spacing restored |
| P2 | The press kit introduction was centred away from its heading | Aligned |
| P2 | A shop manager could change or hide the band's photos | Refused |
| P2 | A song could play over a live video | Starting one stops the other |
| P2 | A delivery charge with decimals blocked checkout | Whole taka only |
| P2 | Very large photos were sent to visitors as uploaded | A 2000 px copy is used |
| P2 | Sample content could be switched on for a public site | The server refuses to start |
| P2 | Press kit links were 19 px high on phones | 44 px |
| P2 | No health address for monitoring | Added |
| P3 | An empty stock change gave a server error | Clear message |
| P3 | Required booking fields were not explained | Sentence added above the form |
| P3 | The dashboard dropped a concert at its starting hour | Counted until the day ends in Dhaka |
| P3 | The song list stayed old in an open player after an edit | Player follows the content |
| P3 | No warning when the server cannot tell visitors apart behind a proxy | Warning at start |
| P3 | No size or card type for shared links | Added |

## 7. Remaining issues by severity

- **P0:** none known.
- **P1, before production:** no two-step sign-in for staff. A plugin exists (`payload-totp`), but the current version was one day old at the time of the audit, so it was not added unreviewed.
- **P1, before online payment is switched on:** an abandoned online payment keeps its stock reserved until staff cancel the order, and the customer cannot retry. Online payment is off by default.
- **P2:** mobile performance is around the target instead of above it (section 16). No full script policy. No order email to customers.
- **P3:** scheduling an incomplete draft fails with only a server log entry. With several server processes, each keeps its own cached content for up to 5 minutes. When R2 is switched on where `./media` still holds files of the same name, new uploads can get a wrong name, so start with an empty folder. Only photos uploaded after this change get the 2000 px copy; older ones are served as uploaded.

## 8. Visual fidelity

The approved HTML and the site were photographed side by side in Chromium. The table gives the share of pixels that differ clearly (more than 48 of 255) with motion reduced.

| Section | 1440x900 | 390x844 | Same height |
| --- | --- | --- | --- |
| Hero | 0.00% | 0.00% | yes |
| Music | 0.00% | 0.00% | yes |
| Tour | 0.03% | 0.09% | yes |
| Lineup | 0.02% | 0.08% | yes |
| Story | 0.01% | 0.05% | yes |
| Live | 0.06% | 0.01% | yes |
| Merch | 0.06% | 0.00% | yes |
| Booking | 32.64% | 24.52% | no |
| Footer | 0.61% | 1.03% | yes |

Booking differs because the requested form has more fields than the original (1309 px high instead of 829 px on desktop). The footer has one more link, to the press kit. In motion, at 13 scroll positions, sections other than Booking differ by at most 0.03%.

## 9. Responsive results

**Emulated browsers.** Chromium: 320x568, 360x800, 375x812, 390x844, 412x915, 430x932, 768x1024, 1024x768, 1366x768, 1440x900, 1920x1080, 667x375 and 844x390, on the home page, press kit and sign-up page. Firefox 162 and WebKitGTK 2.52: the same sizes except 667x375, on the home page. No sideways scrolling, cut-off text, overlapping navigation or script errors, and all five fonts load.

**Physical devices: none tested.** WebKitGTK shares its engine with Safari but is not Safari on an iPhone.

## 10. Backend verification

54 of 54 workflow checks, 16 groups of permission checks and 26 content checks pass against the running server. Also checked: `/api/health` answers 200, and 503 without a database; private files stay private; fake images, SVG and HTML uploads are refused; errors reveal no SQL; requests from other sites are refused; the rate limit answers 429.

## 11. CMS integration

Songs, members, story, videos, concerts, products, hero slides, gallery, press items, albums and the settings for the website, texts, hero and navigation were created as drafts, published, edited, unpublished and deleted. Each change appeared on the site without a rebuild. A song scheduled for later appeared by itself.

## 12. Database

PostgreSQL 16. Both migrations run on an empty database and on a filled database from the first build. 72 tables, 101 foreign keys. The first seed creates 76 records and the second creates 0. Data survived every server restart. Tests use their own database, `bagdhara_test`. No real data was touched.

## 13. Authentication and permissions

The cookie is HTTP-only and SameSite=Lax and lasts 8 hours. Signing out ends the session on the server. Repeated wrong passwords lock the account, and an owner can unlock it. The password reminder does not reveal who has an account. The last owner cannot be removed, and the first owner can only be made from the command line. Waiting 8 hours for a session to expire was not tested, nor was a too-short password through the reset link.

## 14. Booking

Storage, validation, Bengali text, double submission, simultaneous submission, status changes, private notes, conversion to a concert and organizer privacy pass. Without an email service, or when it fails, the booking is still stored and marked.

## 15. Commerce

Prices always come from the server. Invalid quantities and sold-out items are refused, stock never goes below zero, and cancelling returns it once. The order page shows no phone number or address. With a local payment stand-in, a wrong amount, currency, transaction or risk level is refused, three repeated confirmations count once, and staff cannot mark an online order as paid. No real or sandbox payment was made.

## 16. Performance measurements

Lighthouse, production build on the audit machine, Chromium, simulated slow phone, sample content on. The final build was measured six times on mobile.

| | Before | After | Target | Met |
| --- | --- | --- | --- | --- |
| Mobile performance | 63 | 82 to 89, median 84.5 | above 85 | Not reliably |
| Largest picture, mobile | 5.6 s | 2.8 s | below 2.5 s | No |
| Blocking time, mobile | 590 ms | 300 to 520 ms | none set | |
| Layout shift | 0 | 0 | below 0.1 | Yes |
| Desktop performance | 97 | 99 | above 90 | Yes |
| Largest picture, desktop | 1.2 s | 1.0 s | below 2.5 s | Yes |
| Accessibility | 100 | 100 | above 90 | Yes |
| Best practices | 100 | 100 | none set | |
| Search engines | 63 | 100 with listing on, 69 with it off | above 90 | Yes, when listed |

INP needs real visitors and was not measured. Listing is off on purpose until the band turns it on. An automated accessibility scan (axe) found no issue on the home page, press kit, sign-up, quick view, bag and checkout at 390 and 1440 px. No screen reader was used.

**Audio.** Playback was tested with a generated 12-second tone, not music: blocked autoplay is not faked, all controls agree, the disc turns only with sound, one sound source remains after repeated page changes, and a broken file is reported.

## 17. External credentials needed

| Integration | Implemented | Configured | Locally tested | Sandbox tested | Requires credentials | Production verified |
| --- | --- | --- | --- | --- | --- | --- |
| PostgreSQL | yes | locally | yes | not applicable | hosted database | no |
| Cloudflare R2 | yes | no | yes, S3 stand-in | no | yes | no |
| Resend | yes | no | yes, stand-in | no | yes, and a sender domain | no |
| SSLCommerz | yes | no, switched off | yes, stand-in | no | yes, sandbox first | no |
| YouTube | yes | not needed | opening only, playback blocked here | not applicable | no | no |

The band also has to supply recordings, booking contacts, concerts, products and delivery charges. None were invented.

## 18. Test commands and results

| Command | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | passed |
| `pnpm migrate` on an empty database | passed, 2 migrations |
| `pnpm seed:demo`, twice | 76, then 0 records |
| `pnpm typecheck` | 0 errors |
| `pnpm lint` | 0 errors, 0 warnings |
| `pnpm test` | 45 passed, 0 failed (37 before the audit) |
| `pnpm test:e2e` | 20 passed, 0 failed (18 before), Chromium |
| `pnpm build` | passed |
| `pnpm audit` | no known vulnerabilities |

The browser tests need a `seed:demo` database, a running production build, and `E2E_OWNER_EMAIL` and `E2E_OWNER_PASSWORD`. The comparison, permission, workflow, payment and storage checks in this report came from temporary audit scripts that are not part of the repository. The most useful cases were added to `tests/`.

## 19. Build and startup status

`pnpm build` and `pnpm start` work, and so does `pnpm dev`, without browser errors or hydration warnings. The server also starts without a database and reports it at `/api/health`. The database ran as a normal PostgreSQL service, because Docker was not available here, so `pnpm db:up` was not run.

## 20. Git

- Branch: `claude/project-thread-9ifm57`, on top of `claude/project-thread-s6xjjt` (pull request 1)
- Commits: `5fd7174`, `d68c59e`, `3220b1e`, and the commit that adds this report
- Nothing was deployed, and no secret is in the repository

Screenshots: [`docs/qa-evidence/`](docs/qa-evidence), in `desktop` (1440x900), `mobile` (390x844), `tablet` (768x1024) and `admin`. They show sample content.
