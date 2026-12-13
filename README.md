# WSRetail Storefront

A public online store built with Next.js on top of a WSRetail backend's
Customer API (`/api/v1/customer/*`). Visitors browse without signing in.
The store has a home page, shop with search, filters and sorting, category
pages, product pages, a slide-out cart, a cart page, a wishlist, checkout,
and an account area with order history. The store name, logo, hero
banner, menu and colors come from WSRetail's appearance settings.

## How it connects to WSRetail

This app is the **client** — it needs a running WSRetail installation to
talk to. Two things from that installation's `.env` matter here:

- `CUSTOMER_API_INTEGRATION_KEY` — the shared secret WSRetail's
  `/connect` endpoint requires. **This must stay server-side.** It
  authenticates the storefront itself, not one shopper — if it leaked
  into client JS, anyone could extract it from the browser's network
  tab or bundle and connect as if they were this storefront.
- The public API base URL, e.g. `https://your-store.com/api/v1/customer`.

That's why there are two different env var pairs (see `.env.local.example`):
`NEXT_PUBLIC_WSRETAIL_API_URL` (safe to ship to the browser — it's just an
address) vs `WSRETAIL_API_URL` + `WSRETAIL_INTEGRATION_KEY` (server-only,
read only on the server, by `app/api/connect/route.ts` and
`lib/catalog.ts`). Orders and account pages use the per-customer Bearer
token `/connect` returns, which is safe to hold client-side the same way
any logged-in session token is.

### What the storefront needs from WSRetail

- **Catalog and branding:** `GET /public/products`, `GET /public/categories`
  and `GET /appearance`. These are public (no token). The storefront reads
  them on its server and caches them for 60 seconds, so a change in
  WSRetail shows up within about a minute.
- **A WSRetail that doesn't have those public endpoints yet** answers 404.
  Then the store uses default branding, and shows "store temporarily
  unavailable" instead of products. As a stopgap, set
  `WSRETAIL_GUEST_PHONE` (see `.env.local.example`): the storefront server
  then signs in as one "guest" customer and loads the catalog with that
  token. This creates (or matches) a real customer with that phone number
  in WSRetail.
- **Checkout:** a first-time shopper enters name, phone and address, and
  is signed in through `/connect` without a password. The order is sent
  with payment term `cash`, the chosen payment method (from
  `GET /payment-methods`, or Cash on Delivery for a guest) and the
  shipping address. There is no credit/on-account option. Shipping is
  calculated by WSRetail and shown on the order confirmation.

## What it does not do (yet)

- **No tags, sale prices, category images or reviews.** WSRetail's
  Customer API doesn't return them, so the store can't show them. Category
  tiles use a product photo from that category.
- **Wishlist is stored in the browser only.** There is no wishlist API, so
  it doesn't follow a shopper to another device.
- **The whole catalog is loaded at once.** There is no paging or
  single-product endpoint, so every page filters the full product list on
  the server. Next.js won't cache a response over 2 MB, so a very large
  catalog would be fetched on every request.
- **Variant products need WSRetail with variant ordering.** The product
  page lets the shopper pick an option (e.g. Color and Size) and each
  cart line keeps its chosen variant, sent as `product_variant_id`. A
  WSRetail without this support doesn't list `variants` in the catalog, so
  variant products can't be added to the cart there.
- **No payment gateway.** Checkout submits a draft order for the store to
  confirm (same as a phoned-in order) — it doesn't collect payment
  online. Wire in a gateway here if you need that.

## URLs

| URL | Page |
| --- | --- |
| `/` | Home: hero, categories, new arrivals, top categories |
| `/shop` | All products; `?q=` search, `?sort=`, `?min=`/`?max=` price, `?stock=1`, `?page=` |
| `/product-category/<slug>` | One category (same shape as WooCommerce, so old category links keep working) |
| `/<product-slug>` | Product page |
| `/product/<old-slug>` | Old WooCommerce product URLs, 308-redirected using WSRetail's redirect map |
| `/products`, `/products/<id>` | Older storefront URLs, 308-redirected to `/shop` and the product page |
| `/cart`, `/checkout`, `/wishlist` | Shopping |
| `/login`, `/account`, `/orders`, `/orders/<id>` | Account (sign in with name + phone) |
| `/sitemap.xml`, `/robots.txt` | Generated from the catalog; set `NEXT_PUBLIC_SITE_URL` |

## Local development

```bash
npm install
cp .env.local.example .env.local   # fill in your WSRetail URL + integration key
npm run dev
```

## Deploying

### Option A — Vercel (recommended, genuinely "a few clicks")

Next.js is built by Vercel and deploys there with the least friction of
any host: push this folder to its own GitHub repo, import it at
[vercel.com/new](https://vercel.com/new), and set the env vars from
`.env.local.example` in the project's Settings → Environment Variables.
Point your domain's DNS (a CNAME, or an A record if using an apex domain)
at Vercel per their custom-domain instructions, and it's live.

### Option B — cPanel with Node.js App support

Most modern cPanel installs (CloudLinux-based) include "Setup Node.js
App." If yours does:

1. cPanel → Setup Node.js App → Create Application. Point the application
   root at wherever you've uploaded this folder, and the application URL
   at your subdomain (e.g. `store.yourdomain.com`).
2. Set the startup file to `server.js`. `next.config.ts` already sets
   `output: 'standalone'`, so `npm run build` creates
   `.next/standalone/server.js`. Copy `public/` and `.next/static/` next
   to it (into `.next/standalone/public` and
   `.next/standalone/.next/static`), because the standalone build doesn't
   include them. If your panel allows a custom start command, you can run
   `npm run start` instead.
3. Add the environment variables from `.env.local.example` in the
   Node.js App's environment variables section (not a `.env` file — cPanel
   Node.js apps read env vars from its own UI).
4. Run `npm install && npm run build` via the panel's "Run NPM Install"
   button or SSH, then start the app.

**If your host has no Node.js support at all**, this app cannot run
there — Next.js needs a JavaScript runtime, unlike the PHP WSRetail
backend. Vercel's free tier is the practical fallback in that case.
