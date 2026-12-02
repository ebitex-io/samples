import { Link } from 'react-router'
import type { EbitexLink, EbitexOptions } from '@ebitex/starter-kit-react/react'

/** Client-side navigation for an address on this site; anything else is a plain anchor. */
export const RouterLink: EbitexLink = ({ href, children, ...rest }) =>
  href.startsWith('/') ? (
    <Link to={href} {...rest}>
      {children}
    </Link>
  ) : (
    <a href={href} {...rest}>
      {children}
    </a>
  )

/**
 * Everything this site changes about the kits, and nothing else: how links navigate. The product cards, the cart's links and the header all go through the same link, so the
 * whole shop navigates without a reload.
 *
 * To redraw one Template, register your own component for it in `renderers` (`src/lib/clients.ts`), keyed by the Template's external id. To change a colour, redefine a `--ebitex-*`
 * token in `index.css`.
 */
export const ebitexOptions: EbitexOptions = { link: RouterLink }
