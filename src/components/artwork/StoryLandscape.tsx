/** Parallax hills, village and electric poles behind the truck. Static artwork from the approved reference. */
export function StoryLandscape() {
  return (
    <div className="st-land">
      <svg
        className="st-lay l1"
        viewBox="0 0 1800 220"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        <defs>
          <g id="st-tree">
            <path
              fill="#7E8A6C"
              d="M-4 0Q-1-30-3-62H2Q1-30 5 0M0-30L-22-58M1-38L20-66"
              stroke="#7E8A6C"
              strokeWidth="3"
            />
            <path d="M-24-48q-34 0-24-22-4-20 20-19 6-18 28-9 18-14 32 8 24 6 13 22 6 19-22 14-22 14-47 6z" />
          </g>
          <g id="st-palm">
            <path d="M-3 0Q4-50-2-92L3-92Q9-48 5 0z" fill="#73805F" />
            <path d="M0-92Q-20-112-42-92-22-101 0-90-26-88-34-68-18-86 0-89 2-78-6-62 9-76 3-90 22-90 32-70 28-90 4-93 24-104 42-92 24-114 2-94-2-112-16-118 0-108 0-92z" />
            <circle cx="-3" cy="-87" r="4" fill="#73805F" />
            <circle cx="4" cy="-86" r="4" fill="#73805F" />
          </g>
          <g id="st-house">
            <path fill="#B9B58E" d="M2 0V-30H74V0z" />
            <path fill="#8F7A5E" d="M-8-28L12-52H64L84-28z" />
            <path d="M-3-31H79M2-37H74M7-43H69" stroke="#7B684F" strokeWidth="1.5" />
            <path fill="#6C6A4F" d="M32 0V-21H44V0zM12-20H23V-10H12zM54-20H65V-10H54z" />
            <path d="M-2 0V-28M78 0V-28" stroke="#7B684F" strokeWidth="3" />
          </g>
          <g id="st-pole" stroke="#4D6350" fill="none">
            <path d="M0 0V-128" strokeWidth="4" />
            <path d="M-17-118H17M-12-108H12" strokeWidth="3" />
            <path d="M-15-118v-6M0-128v-5M15-118v-6" strokeWidth="3" />
          </g>
        </defs>
        <path
          fill="#E9E3BD"
          d="M0 118Q150 72 320 122T700 108Q880 44 1050 104T1430 96 1800 112V220H0z"
        />
        <path fill="#DDDDB4" d="M0 152Q200 104 430 150T900 142 1330 136Q1560 86 1800 140V220H0z" />
        <g fill="none" stroke="#56685A" strokeWidth="2.2" strokeLinecap="round">
          <path d="M1010 52q8-9 14 0 8-10 16-1M1060 34q7-8 12 0 7-9 14-1M960 30q6-7 11 0 6-8 12-1M1098 60q5-6 9 0 5-7 10-1" />
        </g>
      </svg>
      <svg
        className="st-lay l2"
        viewBox="0 0 1800 220"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        <path fill="#C3C99C" d="M0 160Q230 184 470 168T950 172 1400 164 1800 170V220H0z" />
        <use href="#st-tree" transform="translate(40 186) scale(1.15)" fill="#A3AE86" />
        <use href="#st-tree" transform="translate(128 186) scale(0.78)" fill="#A3AE86" />
        <use href="#st-tree" transform="translate(388 186) scale(0.66)" fill="#A3AE86" />
        <use href="#st-tree" transform="translate(700 186) scale(0.9)" fill="#A3AE86" />
        <use href="#st-tree" transform="translate(772 186) scale(0.62)" fill="#A3AE86" />
        <use href="#st-tree" transform="translate(1190 186) scale(0.8)" fill="#A3AE86" />
        <use href="#st-tree" transform="translate(1262 186) scale(0.58)" fill="#A3AE86" />
        <use href="#st-tree" transform="translate(1610 186) scale(0.95)" fill="#A3AE86" />
        <use href="#st-tree" transform="translate(1690 186) scale(0.7)" fill="#A3AE86" />
        <use href="#st-palm" transform="translate(300 186) scale(0.92)" fill="#93A17A" />
        <use href="#st-palm" transform="translate(340 188) scale(0.7)" fill="#93A17A" />
        <use href="#st-palm" transform="translate(1110 186) scale(0.86)" fill="#93A17A" />
        <use href="#st-house" transform="translate(588 189) scale(0.92)" />
        <use href="#st-house" transform="translate(846 191) scale(0.74)" />
        <use href="#st-house" transform="translate(1400 190) scale(0.9)" />
        <use href="#st-palm" transform="translate(1498 188) scale(0.8)" fill="#93A17A" />
        <path
          d="M75 81Q305 124.92 506.2 90.92M506.2 90.92Q725 124.92 916.2 90.92M916.2 90.92Q1130 124.92 1315.6 85.96000000000001M1315.6 85.96000000000001Q1535 119.96000000000001 1725 81M90 72Q305 116.64 520 82.64M520 82.64Q725 116.64 930 82.64M930 82.64Q1130 116.64 1330 77.32000000000001M1330 77.32000000000001Q1535 111.32000000000001 1740 72M105 81Q305 124.92 533.8 90.92M533.8 90.92Q725 124.92 943.8 90.92M943.8 90.92Q1130 124.92 1344.4 85.96000000000001M1344.4 85.96000000000001Q1535 119.96000000000001 1755 81"
          fill="none"
          stroke="#7C8C76"
          strokeWidth="1.5"
        />
        <use href="#st-pole" transform="translate(90 206) scale(1)" />
        <use href="#st-pole" transform="translate(520 206) scale(0.92)" />
        <use href="#st-pole" transform="translate(930 206) scale(0.92)" />
        <use href="#st-pole" transform="translate(1330 206) scale(0.96)" />
        <use href="#st-pole" transform="translate(1740 206) scale(1)" />
      </svg>
      <svg
        className="st-lay l3"
        viewBox="0 0 1800 220"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        <path fill="#9FAE82" d="M0 194Q240 178 520 196T1060 194 1500 190 1800 196V220H0z" />
        <path fill="#6F8767" d="M0 208Q300 198 640 210T1290 206 1800 209V220H0z" />
        <g stroke="#6F8767" strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M60 212q-3-14-11-21M60 212q0-16 1-26M60 212q4-13 12-19" />
          <path d="M210 212q-3-14-11-21M210 212q0-16 1-26M210 212q4-13 12-19" />
          <path d="M455 212q-3-14-11-21M455 212q0-16 1-26M455 212q4-13 12-19" />
          <path d="M760 212q-3-14-11-21M760 212q0-16 1-26M760 212q4-13 12-19" />
          <path d="M1005 212q-3-14-11-21M1005 212q0-16 1-26M1005 212q4-13 12-19" />
          <path d="M1240 212q-3-14-11-21M1240 212q0-16 1-26M1240 212q4-13 12-19" />
          <path d="M1475 212q-3-14-11-21M1475 212q0-16 1-26M1475 212q4-13 12-19" />
          <path d="M1700 212q-3-14-11-21M1700 212q0-16 1-26M1700 212q4-13 12-19" />
        </g>
      </svg>
    </div>
  )
}
