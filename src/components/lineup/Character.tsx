import type { CSSProperties } from 'react'

import type { CharacterKey } from '@/types/content'

import { CHARACTERS } from './characters'

type Props = { character: CharacterKey; id: string; hit?: boolean; halo?: boolean; htmlId?: string; style?: CSSProperties }

/** One cartoon band member, cut out of the shared artwork. */
export function Character({ character, id, hit, halo, htmlId, style }: Props) {
  const { color, centre, path } = CHARACTERS[character]
  return (
    <svg id={htmlId} aria-hidden="true" viewBox={`${centre - 123} 0 246 504`} style={style}>
      {halo && <circle cx={centre} cy="300" r="204" fill={color} opacity=".24" />}
      <clipPath id={id}><path d={path} /></clipPath>
      <use href="#lu-art" clipPath={`url(#${id})`} />
      {hit && <path className="lu-hit" d={path} />}
    </svg>
  )
}
