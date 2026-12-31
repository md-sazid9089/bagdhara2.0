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
  orders ||--|| payments : has
  orders }o--o{ product-variants : contains
```

Also stored: hero slides, gallery, band members, story milestones, live videos, press assets, subscribers, analytics events, users and rate limits. Globals hold the hero, section texts, navigation, website, player, press kit and shop settings.

An order keeps its own copy of names and prices, so later product changes do not alter it.

## Routes

Public: `/`, `/press-kit`, `/join`, `/checkout`, `/order/[token]`, `/sitemap.xml`, `/robots.txt`. `/api/health` tells an uptime monitor whether the app and its database answer.

Public endpoints under `/api/site`: `bookings`, `orders`, `subscribe`, `track`, `payments/ipn`, `payments/return`. The form endpoints check the origin, validate with Zod and limit the rate per visitor.

Staff: `/admin`, `/admin/calendar`, `/admin/analytics` and every collection. Payload's `/api/*` applies the same access rules.

## Sign-in and roles

Payload signs staff in with an HTTP-only cookie. The first owner is created only with `pnpm owner:create`; the public first-user endpoint always answers 403. Owners add other people.

| Area | Owner | Manager | Content editor | Shop manager |
| --- | --- | --- | --- | --- |
| Website, music, band, press | yes | yes | yes | no |
| Concerts and bookings | yes | yes | no | no |
| Products, stock, orders | yes | yes | no | yes |
| Subscribers and analytics | yes | yes | no | no |
| Users and roles | yes | no | no | no |

The server checks each role in the access rules, not only in the interface.

## Publishing

Content has drafts, versions and scheduled publishing. Publishing refreshes the website's cached content, so no deployment is needed. `src/instrumentation.ts` starts the timer for scheduled publishing with the server. A concert also needs "Approved for the public website". A photo, venue or album in use cannot be deleted. Records marked as samples appear only with `DEMO_CONTENT=true`.

## Media

Files go to Cloudflare R2 when all four `R2_*` values are set, straight from the browser. The bucket needs a CORS rule that allows `PUT` from the website's address. Without them files go to `./media`, which suits local work only. The R2 columns always exist in the database, so switching needs no migration. Start R2 with an empty `./media`.

Photos also get a copy of up to 2000 px, which the website shows. The press kit offers the original.

A song plays its uploaded recording. Without one, the player offers the official YouTube video. If neither works, it says so and never shows a playing state.

## Booking

A request is validated and stored first, then the band gets an email when Resend is configured. Staff move it through its statuses, add private notes and, once it is confirmed, turn it into a concert. The new concert stays private until someone approves it for the website.

## Orders and payments

1. The browser sends variant IDs, quantities and the total it showed. The server recalculates every price.
2. One transaction locks the variants, checks stock, saves the order and payment, and reduces the stock. A repeated submission returns the same order.
3. Cash on delivery ends here. With SSLCommerz the visitor continues to the hosted payment page.
4. An online order becomes paid only after the SSLCommerz validation API confirms the transaction, amount and currency. A return to the website proves nothing by itself.
5. Cancelling or returning an order gives the stock back once.

The order page uses a random token and shows no phone number or street address.

## Analytics

The site counts events in its own database. It stores no IP address or visitor ID.

## Configuration

`.env.example` lists every variable. `src/lib/env.ts` validates them at startup.

## Deployment (Vercel and Neon)

Not done yet. When approved:

1. Create the Neon database and the R2 bucket, and set the variables from `.env.example`. Set `DEMO_CONTENT=false` and `TRUSTED_PROXY_COUNT=1`.
2. Run `pnpm migrate`, `pnpm seed` and `pnpm owner:create` from a trusted machine with the production `DATABASE_URL`.
3. For scheduled publishing, add a cron job for `/api/payload-jobs/run` and set `CRON_SECRET`. Vercel's free plan limits how often cron jobs run. A long-running Node server runs the jobs by itself.
4. Turn on "Let search engines list the site" in the website settings when the site is ready.
