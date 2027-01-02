import { useId, type ReactNode } from 'react'

type Control = { id: string; name: string; className: string; 'aria-describedby': string | undefined; 'aria-invalid': true | undefined; 'aria-required': true | undefined }

/** One underlined gap in the letter. The label stands below the line, as on a printed form, with the error under it. */
export function Blank({ name, label, size, error, required, stop, children }: { name: string; label: string; size: string; error?: string; required?: boolean; stop?: string; children: (control: Control) => ReactNode }) {
  const id = useId()
  const gap = (
    <span className={`blank ${size}`}>
      {children({ id, name, className: 'ink', 'aria-describedby': error ? `${id}-error` : undefined, 'aria-invalid': error ? true : undefined, 'aria-required': required || undefined })}
      <label htmlFor={id}>{label}{required && ' (needed)'}</label>
      {error && <span className="err" id={`${id}-error`}>{error}</span>}
    </span>
  )
  // The comma or full stop after a gap never moves to the next line alone.
  return stop ? <span className="keep">{gap}<i className="stop">{stop}</i></span> : gap
}
