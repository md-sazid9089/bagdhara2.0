'use client'

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="content" className="page">
      <h1>Something stopped the train</h1>
      <p className="lede tw:!my-6">This page could not load. Your bag is safe.</p>
      <button type="button" className="btn" onClick={reset}>Try again</button>
    </main>
  )
}
