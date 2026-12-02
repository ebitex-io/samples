// Writes public/sitemap.xml: the site's pages from the Content sitemap, plus an address for every product the store lists.
//
//   npm run sitemap          (reads .env; needs SITE_ORIGIN, the address the site is served from, e.g. https://shop.example)
//
// A product's generated page lives at a parameter address (`/shop/products/{key}`), so the Content sitemap reports it under `routes` and leaves the values to the site, which is the
// only one that knows them. `productSitemapEntries` reads them from the catalogue. A product with an authored page of its own is already in the sitemap as an ordinary page, so its
// key is left out of the expansion (the authored pages are the items of the `ebitex-products` stream, each pointing at a product).
//
// The script sends your site's origin as the request's Origin so that browser-safe keys, which are limited to it, work here too. A server key needs no such thing.

import { writeFileSync } from 'node:fs'

import { productSitemapEntries } from '@ebitex/commerce-kit-react'
import { createCommerceClient } from '@ebitex/commerce-sdk'
import { createDeliveryClient } from '@ebitex/content-sdk'
import { buildSitemapXml } from '@ebitex/content-sdk/sitemap'

const env = process.env
const origin = env.SITE_ORIGIN
const contentKey = env.VITE_CONTENT_DELIVERY_KEY
const commerceKey = env.VITE_COMMERCE_DELIVERY_KEY
if (!origin || !contentKey || !commerceKey) {
  console.error('Set SITE_ORIGIN (for example https://shop.example) and the two delivery keys in .env, then run this again.')
  process.exit(1)
}

const withOrigin: typeof fetch = (input, init) => fetch(input, { ...init, headers: { ...(init?.headers as Record<string, string> | undefined), Origin: origin } })
const delivery = createDeliveryClient({ apiKey: contentKey, baseUrl: env.VITE_CONTENT_BASE_URL || undefined, fetch: withOrigin })
const commerce = createCommerceClient({ apiKey: commerceKey, baseUrl: env.VITE_COMMERCE_BASE_URL || undefined, fetch: withOrigin })

const sites = await delivery.listSites()
const site = env.VITE_CONTENT_SITE_ID || sites[0]?.rootNodeId
const result = await delivery.getSitemap({ site })

/** The product keys that have an authored page: the pointer on each item of the stream. A site with no such stream (kit 1.2 or earlier) has none. */
async function authoredProductKeys(): Promise<string[]> {
  const keys: string[] = []
  try {
    let cursor: string | undefined
    do {
      const page = await delivery.queryStream('ebitex-products', { limit: 100, cursor, site })
      for (const item of page.items) {
        const pointer = (item.content as Record<string, { key?: string } | undefined> | undefined)?.product
        if (pointer?.key) keys.push(pointer.key)
      }
      cursor = page.nextCursor ?? undefined
    } while (cursor)
  } catch {
    // No stream: nothing to skip.
  }
  return keys
}

const products = await productSitemapEntries(commerce, { skip: await authoredProductKeys() })
const xml = buildSitemapXml(result, { origin, expand: (route) => (route.context === 'commerce.product' ? products : undefined) })

writeFileSync('public/sitemap.xml', xml)
console.log(`public/sitemap.xml: ${result.nodes.length} pages and ${products.length} generated product addresses.`)
