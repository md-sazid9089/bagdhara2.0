export const PlayPauseIcon = () => (
  <svg className="pp" viewBox="0 0 24 24" aria-hidden="true">
    <path className="p1" d="M7 4.5v15l12.5-7.5z" />
    <path className="p2" d="M6 5h4.2v14H6zM13.8 5H18v14h-4.2z" />
  </svg>
)
export const ArrowIcon = ({ back = false }: { back?: boolean }) => (
  <svg viewBox="0 0 20 20" aria-hidden="true">
    <path d={back ? 'M13 3l-7 7 7 7' : 'M7 3l7 7-7 7'} fill="none" stroke="currentColor" strokeWidth="3" />
  </svg>
)
