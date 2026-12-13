# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
npm run dev       # dev server (http://localhost:3000)
npm run build     # production build (output: 'standalone' -> .next/standalone/server.js)
npm run start     # serve the production build
npm run lint      # ESLint 9 flat config (next core-web-vitals + typescript)
npx next typegen  # regenerate route types (PageProps<'/route'>) after adding a route
npx tsc --noEmit  # type-check only (run typegen first if .next/ is missing)
```

There is no test framework set up. Verify changes with `lint`, `tsc` and `build`, and by running the app. To test without a live backend, point the `*_WSRETAIL_API_URL` env vars at a mock of the Customer API. Shell env vars override `.env.local`. Note that `NEXT_PUBLIC_*` values are inlined at build time, so a build made against a mock must not be deployed.

Next.js 16 / React 19 / Tailwind v4 (CSS-first config in `app/globals.css`, no `tailwind.config`). Per AGENTS.md, check `node_modules/next/dist/docs/` before using Next APIs. Notes: `params`/`searchParams` are Promises. Pages type their props with the generated global `PageProps<'/route'>` and the root layout with `LayoutProps<'/'>`. Cache Components is **not** enabled, so caching uses `fetch(..., { next: { revalidate } })`. The ESLint config includes the React Compiler rules, e.g. `react-hooks/set-state-in-effect`.

## What this is

A public retail online store (anyone can browse; no credit or on-account ordering) built on the **WSRetail** backend's Customer API (`/api/v1/customer/*`). It holds no data of its own. WSRetail is a Laravel app, checked out locally at `C:\xampp\htdocs\wsretail`. The API routes are in `routes/api/customer.php` there, the controllers in `app/Http/Controllers/Api/Customer/`, and the developer docs in `resources/views/admin/system/api-docs.blade.php`. Store settings (brand, logo, hero, menu, colors, backorders) are meant to be managed in WSRetail's admin. When a feature needs data the API doesn't return (tags, sale prices, category images, paging), the change belongs on the backend.

## Data flow

- **Catalog and branding are fetched on the server** in `lib/catalog.ts` (server-only; import it only from server components). `getProducts`, `getCategories` and `getAppearance` call the public `/public/products`, `/public/categories` and `/appearance` with `revalidate: 60`. If the backend answers 404 (it predates those routes), appearance falls back to defaults. The catalog then falls back to the token-protected `/products` and `/categories`, using a server-held guest token, but only when `WSRETAIL_GUEST_PHONE` is set. Otherwise `available: false`, and pages render `StoreUnavailable`.
- There is no single-product or paging endpoint. Product pages, the shop and category listings all filter the full product list on the server. `components/ProductListing.tsx` does search, filter, sort and paging from URL params.
- **Customer actions run in the browser** through `lib/api.ts`. They use the Bearer token from `/connect`, kept in localStorage as `wsretail_customer_token`. `request()` unwraps WSRetail's `{ success, message, data, errors }` envelope and throws `ApiError` with the first field error. `placeOrder` always sends `payment_term: 'cash'`.
- **Two secrets with different scopes.** `WSRETAIL_INTEGRATION_KEY` authenticates the storefront itself. It is read only in `app/api/connect/route.ts` (a proxy that forwards an allowlist of profile fields with `X-Integration-Key`) and in `lib/catalog.ts`. It must never get a `NEXT_PUBLIC_` prefix or be imported into client code. `/connect` has no password: name + phone create or match a WSRetail Customer.
- **Checkout** (`app/checkout/page.tsx`): a guest is connected first, using their checkout details, and then the order is posted with `payment_method` and `shipping_address`. Payment methods need a token, so guests only see Cash on Delivery. Shipping is calculated by the backend and appears on the order page.
- **Client state:** `AuthProvider`, `WishlistProvider` and `CartProvider` in `app/layout.tsx`. The cart (`wsretail_cart`, which also controls the slide-out drawer) and the wishlist (`wsretail_wishlist`) live in localStorage. Server pages pass `toCartProduct(product)` to client buttons. This slim copy has no description or gallery, which keeps the RSC payload and localStorage small.
- Signed-in pages wrap their content in `components/AccountShell.tsx`. It redirects guests to `/login?next=…` (validated by `safeNext` in `lib/format.ts`) and renders the account sidebar.

## Conventions

- **Theme colors** come from `appearance.section_colors`. `lib/colors.ts` validates them as hex and sets them as CSS variables on `<body>`, choosing readable text colors automatically. `globals.css` maps them to Tailwind colors: `bg-accent`, `bg-header`/`text-header-fg`, `bg-footer`/`text-footer-fg`, `bg-hero`/`text-hero-fg`. Use these, not hard-coded brand colors.
- **Images:** the API returns paths relative to the backend's `public/`. Always resolve them with `imageUrl()` from `lib/config.ts` (backend root = API URL minus `/api/v1/customer`), or render them with `components/ProductImage.tsx`. It uses a plain `<img>`, because the backend host varies per install.
- **Product description HTML** is rendered only after `sanitizeHtml()` (`lib/format.ts`). Prices go through `formatPrice()` / `productPrice()`.
- Category URLs use slugs derived from the category name (`withCategorySlugs`), because the API returns only `{id, name}`.

## URL / SEO layout

- The canonical product URL is the **root slug**, `app/[slug]/page.tsx` (with JSON-LD and metadata). Any top-level static route (`/shop`, `/cart`, `/wishlist`, …) takes precedence over it, so it hides any product with the same slug.
- `/product-category/[slug]` matches WooCommerce's category URL shape. `/shop?category=<slug>` (from the header search) redirects there.
- `app/product/[...slug]` catches old WooCommerce `/product/...` URLs. It looks them up through the public `GET /redirect?path=` endpoint and issues a real 308 `permanentRedirect`. `app/products` and `app/products/[id]` 308-redirect older storefront URLs. Keep these redirects on the server, because client-side redirects don't pass search ranking.
- `app/sitemap.ts` and `app/robots.ts` use `NEXT_PUBLIC_SITE_URL`.

## Deployment

The app runs on Vercel or on cPanel "Setup Node.js App" (startup file `server.js` from the standalone build; copy `public/` and `.next/static/` next to it; env vars go in the panel's UI). See README. `output: 'standalone'` in `next.config.ts` is there for cPanel, so don't remove it.
