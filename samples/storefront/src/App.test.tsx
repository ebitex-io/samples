import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import axe from 'axe-core'
import { ContentProvider, Experience } from '@ebitex/content-sdk/react'
import type { ExperienceResult } from '@ebitex/content-sdk'
import { createProductData } from '@ebitex/commerce-kit-react'
import { CommerceProvider } from '@ebitex/commerce-kit-react/react'
import { EbitexMarkdown, EbitexProvider } from '@ebitex/starter-kit-react/react'
import { describe, expect, it } from 'vitest'

import { ebitexOptions } from '@/lib/ebitex'
import { renderers } from '@/lib/clients'
import { ContentPage } from '@/pages/ContentPage'
import account from '@/test/fixtures/account-delivery.json'
import authored from '@/test/fixtures/authored-delivery.json'
import curated from '@/test/fixtures/curated-delivery.json'
import shop from '@/test/fixtures/shop-delivery.json'
import { scriptedCommerce, scriptedContent } from '@/test/scripted'

/**
 * The fixtures are real answers from the Delivery API (an organization with both kits installed and published, read back through the real endpoint). `account-delivery.json` is the
 * kit's own captured answer for the install's account page. A page proved on a hand-written fixture can pass while drawing nothing against the real server, so refresh them from a real
 * response if a kit's shape changes (`resolvePath` with `resolve: 10`, and `queryStream('ebitex-products')` for the stream).
 */
// The SDK wraps a path result with the site it came from and the resolve strategy it asked for; the server sends neither.
const asExperience = (result: unknown) =>
  ({ ...(result as { nodeId: string }), site: { rootNodeId: (result as { nodeId: string }).nodeId, name: 'ebitex demo', hosts: [], deliveryEnvironmentId: 'delivery' }, strategy: { strategy: 'full', depth: 10 } }) as unknown as ExperienceResult

/** The tree `ContentPage` builds, over the scripted clients, so a test can hand it a captured page. */
function renderPage(delivery: unknown, commerce = scriptedCommerce()) {
  const content = scriptedContent()
  const productData = createProductData(commerce)
  return render(
    <MemoryRouter>
      <EbitexProvider {...ebitexOptions} client={content}>
        <CommerceProvider commerce={commerce} content={content} productData={productData} cart={{}}>
          <ContentProvider client={content} renderers={renderers} markdown={EbitexMarkdown}>
            <Experience result={asExperience(delivery)} routeData={[productData]} notFound={<p>not found</p>} />
          </ContentProvider>
        </CommerceProvider>
      </EbitexProvider>
    </MemoryRouter>,
  )
}

async function violations(container: HTMLElement) {
  const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } })
  return result.violations.map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join(' | ')}`)
}

describe('the storefront site', () => {
  it('draws the shop from a captured answer, with the live price of its products', async () => {
    const { container } = renderPage(shop)

    expect(await screen.findByRole('heading', { level: 1, name: 'Shop' })).toBeInTheDocument()
    expect((await screen.findAllByRole('heading', { level: 3, name: 'Ash Break Cue' })).length).toBeGreaterThan(0)
    await waitFor(() => expect(container.querySelector('[data-ebitex-product-card]')).toHaveTextContent('$45.00'))
    expect(await violations(container)).toEqual([])
  })

  it('draws an authored product page at its own address, with no route parameter and the price from Commerce', async () => {
    const { container } = renderPage(authored)

    expect(await screen.findByRole('heading', { level: 1, name: 'Ash Break Cue' })).toBeInTheDocument()
    expect(await screen.findByText('$45.00')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Add to cart/ })).toBeInTheDocument()
    expect(await violations(container)).toEqual([])
  })

  it('draws the curated list from the stream: a card for each authored page with its category facets', async () => {
    const { container } = renderPage(curated)

    expect(await screen.findByRole('heading', { level: 2, name: 'Curated by the shop' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { level: 3, name: 'Ash Break Cue' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { level: 3, name: 'Break Edition Cue' })).toBeInTheDocument()
    expect(await screen.findByRole('checkbox', { name: /Featured/ })).toBeInTheDocument()
    expect(screen.getByRole('searchbox')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('heading', { level: 3, name: 'Ash Break Cue' }).closest('article')).toHaveTextContent('$45.00'))
    expect(await violations(container)).toEqual([])
  })

  it('a card whose product Commerce does not return is drawn without a price, never as an error', async () => {
    renderPage(curated, scriptedCommerce([]))

    const card = (await screen.findByRole('heading', { level: 3, name: 'Ash Break Cue' })).closest('article')!
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
    expect(card).not.toHaveTextContent('$')
  })

  it('the order history shows its words and no email box when the site has no Audience key', async () => {
    const { container } = renderPage(account)

    expect(await screen.findByRole('heading', { name: /orders/i })).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Email me a link/ })).not.toBeInTheDocument()
    expect(await violations(container)).toEqual([])
  })

  it('says what to set when the keys are missing, and draws nothing else', () => {
    // The tests run with no VITE_* variables, which is exactly a fresh clone.
    render(
      <MemoryRouter>
        <ContentPage />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'Not configured yet' })).toBeInTheDocument()
    expect(screen.getByText('VITE_CONTENT_DELIVERY_KEY')).toBeInTheDocument()
    expect(screen.getByText('VITE_COMMERCE_DELIVERY_KEY')).toBeInTheDocument()
  })

  it('must not draw a price for a product the store does not list', async () => {
    renderPage(shop, scriptedCommerce([]))

    expect(await screen.findByRole('heading', { level: 1, name: 'Shop' })).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText('$45.00')).not.toBeInTheDocument())
    expect(screen.queryByRole('heading', { level: 3, name: 'Ash Break Cue' })).not.toBeInTheDocument()
  })
})
