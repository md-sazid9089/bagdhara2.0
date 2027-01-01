/** What browsers may load, per area. The proxy adds a fresh nonce to every page. */
type Options = {
  nonce: string
  https: boolean
  development: boolean
  /** Addresses the browser uploads to, when files are kept in a bucket. */
  uploads?: string[]
}

const write = (rules: Record<string, string[] | false>) =>
  Object.entries(rules).filter(([, sources]) => sources).map(([name, sources]) => [name, ...(sources as string[])].join(' ')).join('; ')

/** Scripts need the nonce, or must be started by a script that has it. React's development build needs eval. */
const scripts = ({ nonce, development }: Options) => ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'", ...(development ? ["'unsafe-eval'"] : [])]
const everywhere = ({ https }: Options) => ({
  'default-src': ["'self'"],
  'object-src': ["'none'"],
  'base-uri': ["'self'"],
  'form-action': ["'self'"],
  'frame-ancestors': ["'self'"],
  'upgrade-insecure-requests': https && [],
})

export function publicPolicy(options: Options) {
  return write({
    ...everywhere(options),
    'script-src': scripts(options),
    'script-src-attr': ["'none'"],
    // Animations and CMS pictures set style attributes. Style elements are limited to our own files.
    'style-src': ["'self'", ...(options.development ? ["'unsafe-inline'"] : [`'nonce-${options.nonce}'`])],
    'style-src-attr': ["'unsafe-inline'"],
    'img-src': ["'self'", 'data:'],
    'font-src': ["'self'"],
    'media-src': ["'self'"],
    'connect-src': ["'self'", ...(options.development ? ['ws:'] : [])],
    'frame-src': ['https://www.youtube-nocookie.com', 'https://www.youtube.com'],
    'worker-src': ["'none'"],
  })
}

/**
 * Payload's small script that picks the light or dark dashboard before the first paint. It has no nonce.
 * The text belongs to the installed version of Payload. tests/e2e/security.spec.ts fails when an update changes it.
 */
const THEME_SCRIPT = "'sha256-eW4XVtkvWTCtmjlnNAPE5rZMcNdfXCcVtmT7b4zs/SM='"

export function adminPolicy(options: Options) {
  return write({
    ...everywhere(options),
    'script-src': [...scripts(options), THEME_SCRIPT],
    'script-src-attr': ["'none'"],
    // Payload's text editor, menus and date picker add style elements without a nonce.
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:', 'blob:'],
    'font-src': ["'self'", 'data:'],
    'media-src': ["'self'", 'blob:'],
    'connect-src': ["'self'", ...(options.uploads ?? []), ...(options.development ? ['ws:'] : [])],
    'frame-src': ["'self'"],
    'worker-src': ["'self'", 'blob:'],
  })
}

/** For data and files. Nothing in an uploaded file may run as a page of this site. */
export const filePolicy = "default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'; object-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'"

/** Browsers reach a bucket either by path or by its own host name, depending on the provider. */
export function uploadAddresses(endpoint?: string, bucket?: string): string[] {
  if (!endpoint || !bucket) return []
  const url = new URL(endpoint)
  return [url.origin, `${url.protocol}//${bucket}.${url.host}`]
}
