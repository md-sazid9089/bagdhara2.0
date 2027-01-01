# Architecture

One Next.js application holds the website, the dashboard and the API. Payload stores everything in PostgreSQL.

```mermaid
flowchart LR
  Visitor --> Site["Website (App Router)"]
  Staff --> Admin["Dashboard /admin (Payload)"]
  Site --> Content["services/content"]
  Site -->|forms, bag, events| Routes["/api/site/*"]
  Routes --> Services["services: orders, bookings, analytics, payments"]
  Admin --> Collections["Payload collections, access rules, hooks"]
  Content --> Collections
  Services --> Collections
  Collections --> DB[(PostgreSQL)]
  Collections --> Media["Cloudflare R2, or ./media locally"]
  Services -.-> Resend
  Services -.-> SSLCommerz
```

## Modules

| Folder | Content |
| --- | --- |
| `src/app/(frontend)` | Public pages |
| `src/app/(payload)` | Dashboard and Payload REST API |
| `src/app/api/site` | Public write endpoints |
| `src/collections`, `src/globals` | Data model |
| `src/access`, `src/hooks` | Roles, cache refresh, stock and order rules |
| `src/services` | Business logic on the server |
| `src/components` | One folder per section of the site |
| `src/lib/client` | GSAP setup, motion preference, player, tracking |
| `src/styles` | `reference.css` is the approved CSS as delivered. All changes are in `refinements.css`; new pages are in `site.css` |
| `src/seed`, `src/migrations` | First content and database changes |

`scripts/extract-reference.mjs` takes the images and fonts out of the original HTML, byte for byte, into `public/assets`.

## Data

```mermaid
erDiagram
  albums ||--o{ tracks : has
  tracks }o--o| media : audio
  venues ||--o{ concerts : hosts
  organizer-contacts |o--o{ booking-requests : sends
  booking-requests |o--o| concerts : becomes
  products ||--o{ product-variants : has
  product-variants ||--o{ inventory-movements : records
  orders ||--o{ inventory-movements : causes
  orders ||--o{ payments : "has, one for each attempt"
  orders ||--o{ order-emails : sends
  users ||--o| mfa-credentials : has
  users ||--o{ mfa-sessions : confirms
  orders }o--o{ product-variants : contains
```

Also stored: hero slides, gallery, band members, story milestones, live videos, press assets, subscribers, analytics events, users, rate limits, content changes and the security log. Globals hold the hero, section texts, navigation, website, player, press kit and shop settings.

An order keeps its own copy of names and prices, so later product changes do not alter it.

## Routes

Public: `/`, `/press-kit`, `/join`, `/checkout`, `/order/[token]`, `/sitemap.xml`, `/robots.txt`. `/api/health` tells an uptime monitor whether the app and its database answer.

Public endpoints under `/api/site`: `bookings`, `orders`, `subscribe`, `orders/[token]/pay`, `track`, `payments/ipn`, `payments/return`, and `maintenance` for a cron service. The form endpoints check the origin, validate with Zod and limit the rate per visitor.

Staff: `/admin`, `/admin/two-step`, `/admin/calendar`, `/admin/analytics` and every collection. Payload's `/api/*` applies the same access rules.

## Sign-in and roles

Payload signs staff in with an HTTP-only cookie. The first owner is created only with `pnpm owner:create`; the public first-user endpoint always answers 403. Owners add other people.

### Two-step sign-in

Owners, managers and shop managers need a password and a code from an authenticator app. Content editors may turn it on.

- `guardSignIn` in `src/services/mfa.ts` wraps the sign-in check that Payload runs for every request. Until the code is right, the server treats the person as a stranger everywhere, also in the REST API. The server refuses to start if it cannot find that check after an update of Payload.
- The authenticator key is encrypted with `MFA_ENCRYPTION_KEY`. Recovery codes are stored as hashes. A code works once.
- Five wrong codes lock the second step for 15 minutes. Setting up, resetting and failing are written to the security log.
- Changing accounts, roles, passwords or these settings needs a code from the last 10 minutes.
- Lost phone: a recovery code, then a reset by another owner under Users, then `pnpm mfa:reset` on the server.

| Area | Owner | Manager | Content editor | Shop manager |
| --- | --- | --- | --- | --- |
| Website, music, band, press | yes | yes | yes | no |
| Concerts and bookings | yes | yes | no | no |
| Products, stock, orders | yes | yes | no | yes |
| Subscribers and analytics | yes | yes | no | no |
| Users and roles | yes | no | no | no |

The server checks each role in the access rules, not only in the interface.

## Publishing

Content has drafts, versions and scheduled publishing. Publishing refreshes the website's cached content, so no deployment is needed. Every change adds a row to `content_changes`, and the cached pages carry the newest row in their key. So all servers on the same database show a change on the next visit, without talking to each other.

`src/instrumentation.ts` starts the timer for scheduled publishing with the server. A draft with missing fields cannot be scheduled, and the editor says what is missing. If publishing fails later, the dashboard shows the reason and a button to try again. Finished jobs stay for 30 days. A concert also needs "Approved for the public website". A photo, venue or album in use cannot be deleted. Records marked as samples appear only with `DEMO_CONTENT=true`.

## Media

Files go to Cloudflare R2 when all four `R2_*` values are set, straight from the browser. The bucket needs a CORS rule that allows `PUT` from the website's address. Without them files go to `./media`, which suits local work only. The R2 columns always exist in the database, so switching needs no migration.

Photos also get copies of up to 2000 and 720 px. The website shows the first, and phones get the second in the train windows. The press kit offers the original. `pnpm media:derivatives` makes sizes that are missing.

Every file gets a random part in its name, such as `poster-3f9a1c07b2.webp`, so two uploads never share an address. Staff still see the original name. To move to R2 later, set the `R2_*` values, run `pnpm media:to-r2` and check the site before you remove `./media`. The command only adds files.

A song plays its uploaded recording. Without one, the player offers the official YouTube video. If neither works, it says so and never shows a playing state.

## Booking

A request is validated and stored first, then the band gets an email when Resend is configured. Staff move it through its statuses, add private notes and, once it is confirmed, turn it into a concert. The new concert stays private until someone approves it for the website.

## Orders and payments

1. The browser sends variant IDs, quantities and the total it showed. The server recalculates every price.
2. One transaction locks the variants, checks stock, saves the order and payment, and reduces the stock. A repeated submission returns the same order.
3. Cash on delivery ends here. With SSLCommerz the visitor continues to the hosted payment page, and the stock is held for `PAYMENT_RESERVATION_MINUTES`.
4. An online order becomes paid only after the SSLCommerz validation API confirms the transaction, amount and currency. A return to the website proves nothing by itself.
5. A failed or cancelled payment can be tried again from the order page. Each attempt is a payment of its own with its own transaction ID, up to the limit in `src/lib/constants.ts`.
6. When the time is over, the maintenance round asks SSLCommerz once more and then gives the stock back once. A payment that arrives later takes the stock again if there is enough. If not, or if the order was cancelled or paid twice, the order is marked for staff on the dashboard. Nothing is refunded automatically.
7. Cancelling or returning an order gives the stock back once.

Customers with an email address hear when an order is received, paid, confirmed, sent, delivered or cancelled. Emails wait in `order-emails` and are sent outside the order's transaction, up to five times. An email problem never stops an order.

The order page uses a random token and shows no phone number or street address.

## Maintenance

`src/services/maintenance.ts` ends old reservations, checks open payments, sends waiting emails and deletes old sign-in records. Several servers may run it at the same time: each row is claimed with a database lock.

| Host | How it runs |
| --- | --- |
| A server that runs all the time | By itself every minute |
| Serverless, such as Vercel | A cron job calls `/api/site/maintenance` with `Authorization: Bearer <CRON_SECRET>`. It also publishes on schedule |
| Your own system cron | `pnpm maintenance` |

## Browser security

`src/proxy.ts` gives every page a Content Security Policy with a new nonce. The rules are in `src/lib/csp.ts`, one set for the website and one for the dashboard. Files and API answers get a fixed policy from `next.config.ts`.

- Scripts need the nonce. There is no `unsafe-inline` and no wildcard for scripts. `unsafe-eval` is added in development only, because React needs it there.
- The website may set style attributes, because GSAP and the CMS pictures use them. Style elements need the nonce.
- The dashboard allows style elements without a nonce, because Payload's text editor and menus create them.
- Videos may come only from YouTube. Uploads from the dashboard may go only to the configured bucket.
- Payload's theme script is allowed by its exact text. If an update of Payload changes it, `tests/e2e/security.spec.ts` fails and shows the new value to put in `csp.ts`.

## First screen

The first screen is painted before anything else gets attention. The script in the page head holds back pictures and the layout of the sections below it, and lays the sections out one by one after the load. GSAP loads after that, through `withGsap` in `src/lib/client/gsap.ts`. Code that animates must run inside `withGsap` or ask `canAnimate` first. Without GSAP the whole page stays readable.

## Analytics

The site counts events in its own database. It stores no IP address or visitor ID.

## Configuration

`.env.example` lists every variable. `src/lib/env.ts` validates them at startup.

## Deployment (Vercel and Neon)

Not done yet. When approved:

1. Create the Neon database and the R2 bucket, and set the variables from `.env.example`. Set `DEMO_CONTENT=false` and `TRUSTED_PROXY_COUNT=1`.
2. Run `pnpm migrate`, `pnpm seed` and `pnpm owner:create` from a trusted machine with the production `DATABASE_URL`.
3. Set `CRON_SECRET` and add a cron job that calls `/api/site/maintenance`, every minute if the plan allows it. It publishes on schedule, ends old reservations and sends waiting emails. Vercel's free plan limits how often cron jobs run. A long-running Node server runs the jobs by itself.
4. Turn on "Let search engines list the site" in the website settings when the site is ready.
