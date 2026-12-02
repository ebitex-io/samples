const code = 'rounded bg-muted px-1.5 py-0.5'

export function NotConfigured() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-24">
      <h1 className="text-3xl font-semibold text-ink">Not configured yet</h1>
      <p className="mt-4 text-ink-muted">
        Copy <code className={code}>.env.example</code> to <code className={code}>.env</code> and set <code className={code}>VITE_CONTENT_DELIVERY_KEY</code> and{' '}
        <code className={code}>VITE_COMMERCE_DELIVERY_KEY</code>. The Content key comes from an organization that has installed the starter and storefront kits; the Commerce key
        comes from a store in that organization that the site&apos;s Commerce connection points at.
      </p>
    </main>
  )
}
