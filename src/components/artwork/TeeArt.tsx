import { useId } from 'react'

/** The "No Problem" T-shirt. Static artwork from the approved reference. */
export function TeeArt() {
  const id = useId().replace(/\W/g, '')
  return (
    <svg className="pd-tee" viewBox="0 0 440 450" aria-hidden="true">
      <defs>
        <filter id={`soft${id}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <clipPath id={`cut${id}`}>
          <path d="M160 40C178 62 262 62 280 40L346 62C364 69 374 80 382 97L426 196 359 226 338 180C335 252 338 340 345 418 268 434 172 434 95 418 102 340 105 252 102 180L81 226 14 196 58 97C66 80 76 69 94 62Z" />
        </clipPath>
      </defs>
      <path
        d="M160 40C178 62 262 62 280 40L346 62C364 69 374 80 382 97L426 196 359 226 338 180C335 252 338 340 345 418 268 434 172 434 95 418 102 340 105 252 102 180L81 226 14 196 58 97C66 80 76 69 94 62Z"
        fill="#141917"
      />
      <g clipPath={`url(#cut${id})`}>
        <g filter={`url(#soft${id})`} fill="none" strokeLinecap="round">
          <g stroke="#39423E" strokeWidth="9">
            <path d="M112 172C128 220 122 300 108 400M330 168C312 226 322 310 336 402M100 98C120 120 128 142 128 168M342 96C322 118 312 140 312 170M40 190 66 122M402 190 376 122" />
            <path
              d="M150 396C186 380 214 384 240 408M268 372C292 356 312 352 330 330M128 330C150 320 160 300 166 282"
              strokeWidth="7"
            />
          </g>
          <g stroke="#050706" strokeWidth="12">
            <path d="M96 182C104 250 100 320 88 414M346 182C338 250 342 320 354 414M170 412C200 400 226 404 250 426M288 390C308 376 322 366 338 348M140 100C150 112 150 130 142 150M300 100C290 112 290 130 298 150" />
          </g>
        </g>
        <path
          d="M102 180 94 98M338 180 346 98"
          stroke="#000"
          strokeWidth="2.4"
          fill="none"
          opacity=".75"
        />
        <path
          d="M95 407C172 423 268 423 345 407M20 184 86 213M420 184 354 213"
          stroke="#3E4843"
          strokeWidth="1.4"
          strokeDasharray="4 3"
          fill="none"
        />
      </g>
      <path d="M160 40C178 62 262 62 280 40L290 43C270 78 170 78 150 43Z" fill="#232B28" />
      <path d="M160 40C178 62 262 62 280 40 262 50 178 50 160 40Z" fill="#070A09" />
      <path
        d="M153 45C172 74 268 74 287 45"
        fill="none"
        stroke="#46514C"
        strokeWidth="1.2"
        strokeDasharray="3 3"
      />
      <g fontFamily="Paint" fontWeight="700" textAnchor="middle">
        <g fill="#A1262D">
          <text x="223" y="205" fontSize="42">
            {'কোনো সমস্যা'}
          </text>
          <text x="223" y="273" fontSize="74">
            {'নাই'}
          </text>
        </g>
        <g fill="#DDE08F">
          <text x="220" y="202" fontSize="42">
            {'কোনো সমস্যা'}
          </text>
          <text x="220" y="270" fontSize="74">
            {'নাই'}
          </text>
        </g>
      </g>
      <path d="M138 296h164v7H138zM138 308h164v7H138z" fill="#BABD70" />
      <g
        clipPath={`url(#cut${id})`}
        filter={`url(#soft${id})`}
        fill="none"
        strokeLinecap="round"
        opacity=".5"
      >
        <path
          d="M150 170C160 210 156 260 146 310M286 176C276 220 286 270 296 312"
          stroke="#050706"
          strokeWidth="9"
        />
      </g>
    </svg>
  )
}
