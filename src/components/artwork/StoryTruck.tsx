/** The "Bagdhara Paribahan" truck, with separately rotating wheels. Static artwork from the approved reference. */
export function StoryTruck() {
  return (
    <svg
      className="st-truck"
      viewBox="0 0 968 584"
      role="img"
      aria-label="Bagdhara Paribahan, the band's cartoon truck"
    >
      <defs>
        <image id="st-art" data-src="/assets/illustrations/truck.webp" width="968" height="561" />
        <clipPath id="st-h0">
          <circle cx="168" cy="480" r="44" />
        </clipPath>
        <clipPath id="st-h1">
          <circle cx="791" cy="480" r="44" />
        </clipPath>
      </defs>
      <circle cx="168" cy="480" r="92" />
      <circle cx="791" cy="480" r="100" />
      <g className="st-body">
        <use href="#st-art" />
      </g>
      <g className="st-hub" data-x="168">
        <circle cx="168" cy="480" r="47" fill="#000" />
        <use href="#st-art" clipPath="url(#st-h0)" />
      </g>
      <g className="st-hub" data-x="791">
        <circle cx="791" cy="480" r="47" fill="#000" />
        <use href="#st-art" clipPath="url(#st-h1)" />
      </g>
    </svg>
  )
}
