import type { CommerceClient, Product } from '@ebitex/commerce-sdk'
import { ContentDeliveryError, type ContentClient, type StreamPage } from '@ebitex/content-sdk'

import stream from '@/test/fixtures/products-stream.json'
import facet from '@/test/fixtures/products-facet.json'

// Stand-ins for the network, so a test can say which calls were made. The pages themselves are real Delivery API answers (src/test/fixtures); only the two clients are scripted.
// Everything here is anonymous: the fictional brand Cue & Chalk and a made-up product.

const usd = (amountMinor: number) => ({ amountMinor, currency: 'USD', amount: (amountMinor / 100).toFixed(2), taxIncluded: false, compareAtMinor: null, compareAt: null })

/** The one product the fixtures point at: a single variant, so there is nothing to choose and the price is plain. */
export const ASH_CUE: Product = {
  key: 'ash-break-cue',
  name: 'Ash Break Cue',
  type: 'cue',
  attributes: {},
  media: [],
  axes: [],
  variants: [{ sku: 'ASH-1', options: {}, price: usd(4500), availability: 'inStock' }],
  primaryCategory: null,
  categories: [],
  createdUtc: '2026-01-01T00:00:00Z',
  updatedUtc: '2026-01-02T00:00:00Z',
}

export function scriptedCommerce(products: Product[] = [ASH_CUE]) {
  const find = (key: string) => products.find((product) => product.key === key) ?? null
  const calls = {
    product: async (key: string) => find(key),
    products: async () => ({ items: products, nextCursor: null }),
    productsByKeys: async (keys: readonly string[]) => ({ items: keys.flatMap((key) => (find(key) ? [find(key)!] : [])), missing: keys.filter((key) => find(key) === null) }),
    productTypes: async () => [],
    stock: async (skus: readonly string[]) => ({ items: skus.map((sku) => ({ sku, status: 'inStock' as const })), missing: [] }),
    store: async () => ({ key: 'cue-and-chalk', name: 'Cue & Chalk', currency: 'USD', pricesIncludeTax: false, currencies: ['USD'] }),
    categories: async () => ({ items: [] }),
  }
  return calls as unknown as CommerceClient
}

/** The storefront holder the kit installs: the product route, and no labels of its own (the kit's English applies). */
export const holder = {
  provider: 'core',
  key: 'ebitex-storefront',
  contract: { id: 'holder-contract', externalId: 'ebitex-storefront', version: 1 },
  content: {
    'product-route': { kind: 'experience', target: { provider: 'core', key: 'node-product' }, url: null, resolved: true, route: { pattern: '/shop/products/{key}', parameters: ['key'] } },
    labels: { contract: { id: 'labels-contract', externalId: 'ebitex-store-labels', version: 1 }, content: {} },
  },
}

/** A Content client that serves the holder, answers the stream and its category facet from the captured answers, and has no site chrome. */
export function scriptedContent() {
  const queryStream = async (): Promise<StreamPage> => structuredClone(stream) as unknown as StreamPage
  const getStreamFacet = async () => structuredClone(facet)
  const client = {
    resolveReference: async (descriptor: { provider: string; key: string }) => {
      if (descriptor.provider === 'core' && descriptor.key === 'ebitex-storefront') return structuredClone(holder)
      throw new ContentDeliveryError(404, { error: 'not_published' })
    },
    peekReference: () => undefined,
    resolveLocale: async () => 'en-US',
    queryStream,
    getStreamFacet,
    strategy: { strategy: 'full', depth: 10 },
  } as unknown as ContentClient
  return client
}
