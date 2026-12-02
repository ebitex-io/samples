# Storefront

A small shop on the **ebitex storefront kit**, for a developer who wants an ebitex Content site that sells what is in a Commerce store.

It draws the shop with [`@ebitex/commerce-kit-react`](https://developers.ebitex.io/getting-started/storefront-kit/) beside the starter kit's renderer, the Content SDK and Tailwind CSS 4. It is a static single-page site: the kit is browser code, and the point of the sample is how little a host has to decide. There is no page for a product and no route table at all; one catch-all route asks Content what lives at the address.

## What it teaches

| Area | Where to look |
|---|---|
| Two clients, one provider tree | `src/lib/clients.ts`: the Content client, the Commerce client, both kits' renderers spread together, and `src/pages/ContentPage.tsx`, which nests the providers |
| One catch-all route | `src/pages/ContentPage.tsx`: `<Experience path={pathname} routeData={[productData]} />` is all the routing a product address needs, for the generated page and for a product's own authored page |
| What a host decides | `src/lib/ebitex.tsx` (how links navigate) and `src/index.css` (Tailwind and the `--ebitex-*` tokens: one change recolours the whole shop) |
| Order history | `src/lib/clients.ts`: the Content client's `audience` option and the visitors SDK, switched on by an Audience key |
| A sitemap that includes the generated product pages | `scripts/sitemap.ts`: `buildSitemapXml` with `expand` fed by `productSitemapEntries` |
| Testing a storefront | `src/App.test.tsx` and `src/test/`: pages rendered from real Delivery API answers, scripted Commerce and Content clients, and axe |

## Prerequisites

- Node 22 or later.
- An ebitex organization you control, with a Commerce store and at least one product. The storefront kit builds on the Content starter kit and reads the store through the Commerce Delivery API.
- Kit 1.3.0 for the curated list and authored product pages (the shop works with 1.1 and later). Installing 1.3.0 needs the permission to manage streams, because the kit installs one.

## 1. Seed the content

There is no bundle to import: the content is the two kits' own installs, plus your own store.

1. In Content, open **Starter kits** and install the **ebitex starter kit**, then the **ebitex storefront kit**. Leave "Include the demo" on, and connect Assets and Commerce when the page asks.
2. Connect your Commerce store to Content (the Commerce provider) and make sure a shipping rate and a default tax rate exist, and that the demo's **Storefront** holder is published.
3. Publish the demo: the site root `ebitex demo`. The pages are `shop`, `shop/cart`, `shop/order`, `shop/account`, `shop/curated` and the product page every product address uses.
4. Publish the **Site chrome** Component too (the header and footer), or the site draws none. Publishing the demo does not publish it.
5. For an authored product page, create a page with the **Product experience** Template, choose a product, and publish it at an address such as `shop/products/trail-runner`. It is served instead of the generated page for that product, and the curated page lists it.

## 2. Configure

    cp .env.example .env

| Variable | Where to get it |
|---|---|
| `VITE_CONTENT_DELIVERY_KEY` | Content → Settings → API Keys → New delivery key |
| `VITE_COMMERCE_DELIVERY_KEY` | Commerce → your store → Delivery keys → New key, allowing carts and checkout |
| `VITE_AUDIENCE_DELIVERY_KEY` (optional) | An Audience browser-safe key (one that does not allow resolving identity). Switches the order history's sign-in on |
| `VITE_AUDIENCE_CONSENT` (optional) | `granted` while you try the order history; a real site passes its own consent tool's answer in `src/lib/clients.ts` |

Both keys ship inside the JavaScript bundle. Locally an unrestricted Content key is fine; for a deployed site use **browser-safe** keys restricted to your own origin, and add `http://localhost:5191` as an allowed origin while you develop. This repository contains no key and `.env` is never committed.

## 3. Run

    npm install
    npm run dev

Open <http://localhost:5191/shop>. Without the two keys the site says what to set.

To list the generated product pages in a sitemap, set `SITE_ORIGIN` in `.env` (the address you serve the site from) and run:

    npm run sitemap

It writes `public/sitemap.xml` with your pages and an address for every product the store lists. A product with an authored page is already a page, so it is not added twice.

## Tests

    npm test

The tests render the shop, an authored product page, the curated list and the order history from `src/test/fixtures/*.json`, which are real Delivery API answers (an organization with both kits installed and published, read back through the real endpoint), with a scripted Commerce client. A fixture written by hand can pass while the real server draws nothing, so refresh them from a real response if a kit's shape changes: `resolvePath(path, { resolve: 10 })` for a page, `queryStream('ebitex-products')` and `getStreamFacet('ebitex-products', 'category')` for the curated list.

## Following the tutorial

This sample has no tutorial series yet. Its tag namespace is `storefront/step-NN`, and `storefront/step-01` is the complete sample. It needs no seed bundle, so there are no `seed/` files.

## Structure

| Path | What it is |
|---|---|
| `src/lib/clients.ts` | The clients, the visitors SDK, `productData` and the renderers |
| `src/lib/ebitex.tsx` | How links navigate |
| `src/pages/` | `ContentPage` (every page on the site), `NotConfigured`, `NotFound` |
| `src/components/ModeToggle.tsx` | A corner switch for light, dark or system colour mode |
| `scripts/sitemap.ts` | The sitemap with the generated product addresses |
| `src/test/` | The captured fixtures and the scripted clients |
