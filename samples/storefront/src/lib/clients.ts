import { createCommerceClient, type CommerceClient } from '@ebitex/commerce-sdk'
import { createContentClient, type ContentClient } from '@ebitex/content-sdk'
import { createProductData } from '@ebitex/commerce-kit-react'
import { commerceRenderers } from '@ebitex/commerce-kit-react/react'
import { ebitexRenderers } from '@ebitex/starter-kit-react/react'
import { createVisitors, type Visitors } from '@ebitex/visitors-sdk'

/**
 * The one place this app reads its configuration and builds its clients. `null` when a required key is missing, which is the normal state of a fresh clone: every consumer shows
 * the setup page rather than a 404, because "not configured yet" and "that page does not exist" are different messages.
 *
 * Two keys make a shop: a Content delivery key (the pages) and a Commerce delivery key (the products, the cart and the checkout). Both ship inside the bundle, so for a deployed site
 * make them browser-safe and limit them to your own origin.
 */
const contentKey = import.meta.env.VITE_CONTENT_DELIVERY_KEY
const commerceKey = import.meta.env.VITE_COMMERCE_DELIVERY_KEY
const audienceKey = import.meta.env.VITE_AUDIENCE_DELIVERY_KEY

/**
 * The visitors SDK, only when an Audience key is set. The order history needs it to know which device belongs to which customer; selling works without it. Visitors are recognised
 * only with the visitor's consent. This sample has no consent banner, so it reads the answer from `VITE_AUDIENCE_CONSENT` (`granted` for local testing). A real site passes its own
 * consent tool's answer here, and the SDK keeps a recognition token only while it is `granted`.
 */
export const visitors: Visitors | undefined = audienceKey
  ? createVisitors({ key: audienceKey, consent: { cmp: import.meta.env.VITE_AUDIENCE_CONSENT === 'granted' ? 'granted' : 'denied' } })
  : undefined

export const content: ContentClient | null = contentKey
  ? createContentClient({
      apiKey: contentKey,
      baseUrl: import.meta.env.VITE_CONTENT_BASE_URL || undefined,
      site: import.meta.env.VITE_CONTENT_SITE_ID || undefined,
      cache: { persist: true },
      // With the `audience` option the order history can email a sign-in link, and the page learns when a followed link signs the visitor in.
      audience: audienceKey && visitors ? { apiKey: audienceKey, visitors, consent: { cmp: import.meta.env.VITE_AUDIENCE_CONSENT === 'granted' ? 'granted' : 'denied' } } : undefined,
    })
  : null

export const commerce: CommerceClient | null = commerceKey ? createCommerceClient({ apiKey: commerceKey, baseUrl: import.meta.env.VITE_COMMERCE_BASE_URL || undefined }) : null

/**
 * What a product address needs: the definition of the route's data (`createProductData(commerce)`), given both to `<Experience routeData>` and to `CommerceProvider`, so a section
 * with no product chosen draws the product the address names.
 */
export const productData = commerce ? createProductData(commerce) : null

/**
 * Both kits' Template renderers, the storefront's after the starter's. Add Templates of your own beside them, or replace an entry to redraw one. `commerceRenderers()` also
 * returns the site header with the cart button in its end slot; delete that entry to keep the starter's plain header.
 */
export const renderers = { ...ebitexRenderers(), ...commerceRenderers() }
