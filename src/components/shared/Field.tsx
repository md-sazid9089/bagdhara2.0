'use client'

import { useId, type ReactNode } from 'react'

type Control = { id: string; name: string; 'aria-describedby': string; 'aria-invalid': true | undefined; 'aria-required': true | undefined }

/** A labelled form field with one error message below it. */
export function Field({ name, label, error, required, hint, children }: { name: string; label: string; error?: string; required?: boolean; hint?: string; children: (control: Control) => ReactNode }) {
  const id = useId()
  return (
    <div className="f">
      <label htmlFor={id}>{label}{hint && <small> {hint}</small>}</label>
      {children({ id, name, 'aria-describedby': `${id}-error`, 'aria-invalid': error ? true : undefined, 'aria-required': required || undefined })}
      <span className="err" id={`${id}-error`}>{error}</span>
    </div>
  )
}
