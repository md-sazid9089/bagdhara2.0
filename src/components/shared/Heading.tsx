/** The two-language section heading. */
export function Heading({ en, bn, className = '' }: { en: string; bn: string; className?: string }) {
  return (
    <div className={`bi ${className}`.trim()}>
      <h2>{en}</h2>
      {bn && <p className="bn" lang="bn">{bn}</p>}
    </div>
  )
}
