import type { JSONFieldServerProps } from 'payload'

/** The standard editor for this kind of field loads its code from another company's server. Reading needs no editor. */
export function PlainJson({ data, path, field }: JSONFieldServerProps) {
  const value = (data as Record<string, unknown> | undefined)?.[path ?? field.name]
  return value ? <details className="bd-json"><summary>Answer of the payment company</summary><pre>{JSON.stringify(value, null, 2)}</pre></details> : null
}
