import next from 'eslint-config-next/core-web-vitals'
import typescript from 'eslint-config-next/typescript'

const config = [
  { ignores: ['.next/**', '.netlify/**', 'reference/**', 'media/**', 'src/migrations/**', 'src/types/payload.ts', 'src/app/(payload)/**', 'next-env.d.ts'] },
  ...next,
  ...typescript,
  {
    rules: {
      // The artwork is pre-sized WebP served from our own media route, so next/image adds nothing.
      '@next/next/no-img-element': 'off',
    },
  },
]
export default config
