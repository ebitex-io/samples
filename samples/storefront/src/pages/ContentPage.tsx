import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { ContentProvider, Experience } from '@ebitex/content-sdk/react'
import { CommerceProvider } from '@ebitex/commerce-kit-react/react'
import { EbitexMarkdown, EbitexProvider } from '@ebitex/starter-kit-react/react'

import { commerce, content, productData, renderers, visitors } from '@/lib/clients'
import { ebitexOptions } from '@/lib/ebitex'
import { NotConfigured } from '@/pages/NotConfigured'
import { NotFound } from '@/pages/NotFound'

/**
 * Every page on this site. There is no route table of pages and none of products: the CMS decides what lives at a path, and this component asks it. A product address
 * (`/shop/products/trail-runner`) is the same call, because Content hands the generated product page the address's value and the kit's sections read it from `routeData`.
 * A product with an authored page of its own is served at that page's address instead, with no code here.
 */
export function ContentPage() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const onRedirect = useCallback((to: string) => navigate(to, { replace: true }), [navigate])

  if (!content || !commerce || !productData) return <NotConfigured />

  return (
    <EbitexProvider {...ebitexOptions} client={content}>
      {/* `cart` turns the cart on (the header button, the drawer, the pay form). `visitors` is optional and only the order history and sign-in use it. */}
      <CommerceProvider commerce={commerce} content={content} productData={productData} cart={{}} visitors={visitors}>
        <ContentProvider client={content} renderers={renderers} markdown={EbitexMarkdown}>
          <Experience path={pathname} routeData={[productData]} onRedirect={onRedirect} notFound={<NotFound />} loading={<div aria-hidden className="min-h-svh" />} />
        </ContentProvider>
      </CommerceProvider>
    </EbitexProvider>
  )
}

export default ContentPage
