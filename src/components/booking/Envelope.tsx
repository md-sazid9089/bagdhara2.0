/** The drawn parts of the envelope. None of them takes clicks, and the words on them are decoration. */

/** Folded flaps of the front. The V at the top is cut out in CSS, so the letter shows through it. */
export function PocketPaper() {
  return (
    <div className="pocket-art" aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <path className="flap-left" d="M0 0 50 46 0 100Z" />
        <path className="flap-right" d="M100 0 50 46 100 100Z" />
        <path className="flap-low" d="M0 100 46 48Q50 43 54 48L100 100Z" />
        <path className="crease" d="M0 100 46 48Q50 43 54 48L100 100" />
      </svg>
      <svg className="lip" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 0 50 100 100 0" /></svg>
    </div>
  )
}

/** Circles and wavy lines of a hand stamp. The words are set straight, so that Bengali letters keep their joins. */
function Postmark({ className, lines }: { className: string; lines: [string, string] }) {
  return (
    <svg className={className} viewBox="0 0 230 120" aria-hidden="true">
      <g fill="none" stroke="currentColor">
        <circle cx="60" cy="60" r="55" strokeWidth="2.6" />
        <circle cx="60" cy="60" r="49" strokeWidth="1" />
        <path d="M17 40H103M17 82H103" strokeWidth="1.2" />
        <path d="M116 30q14-9 28 0t28 0 28 0 26-2M119 46q14-9 28 0t28 0 28 0 23-2M119 62q14-9 28 0t28 0 28 0 23-2M118 78q14-9 28 0t28 0 28 0 24-2M113 94q14-9 28 0t28 0 28 0 28-2" strokeWidth="2.2" />
      </g>
      <text x="60" y="59" textAnchor="middle">{lines[0]}</text>
      <text x="60" y="76" textAnchor="middle">{lines[1]}</text>
      <path d="M60 18l2.6 6.3 6.8.5-5.2 4.4 1.7 6.6-5.9-3.6-5.9 3.6 1.7-6.6-5.2-4.4 6.8-.5zM44 96h32" fill="currentColor" stroke="currentColor" strokeWidth="1" />
    </svg>
  )
}

export function Stamp() {
  return (
    <div className="postage" aria-hidden="true" lang="bn">
      <div className="stamp">
        <div className="stamp-print">
          <span className="stamp-year">২০১৩</span>
          <span className="art crest" />
          <span className="stamp-name">বাগধারা</span>
        </div>
      </div>
      <Postmark className="postmark" lines={['চট্টগ্রাম', 'বাংলাদেশ']} />
    </div>
  )
}

/** Pressed onto the closed envelope. A rehearsal says so on the mark itself. */
export function ArrivalMark({ rehearsal }: { rehearsal: boolean }) {
  return <Postmark className="arrival" lines={rehearsal ? ['PREVIEW', 'ONLY'] : ['চট্টগ্রাম', 'বাংলাদেশ']} />
}

export function Address() {
  return (
    <div className="address" lang="bn" aria-hidden="true">
      <span>প্রতি</span>
      <span className="art wm" />
      <span>চট্টগ্রাম, বাংলাদেশ</span>
    </div>
  )
}
