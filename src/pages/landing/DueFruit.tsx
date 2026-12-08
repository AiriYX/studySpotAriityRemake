export type DueMood = 'today' | 'soon' | 'later';

const SKINS: Record<DueMood, string> = { today: '#F39A2E', soon: '#F7C948', later: '#A9C95F' };

/** The fruit on each countdown note. Its face changes as the due date gets closer. */
export function DueFruit({ mood }: { mood: DueMood }) {
  return (
    <svg className="due-fruit" viewBox="-70 -80 140 140" aria-hidden="true">
      <circle r="52" fill={SKINS[mood]} />
      <path
        d="M0 -50C2 -60 6 -64 10 -66"
        stroke="#47622B"
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M7 -60C14 -78 34 -80 46 -70C38 -56 20 -52 7 -60Z" fill="#6E9440" />
      <Face mood={mood} />
    </svg>
  );
}

function Face({ mood }: { mood: DueMood }) {
  if (mood === 'today') {
    return (
      <>
        <g fill="#103A3B">
          <circle cx="-18" cy="-4" r="8" />
          <circle cx="18" cy="-4" r="8" />
          <ellipse cx="0" cy="18" rx="8" ry="10" />
        </g>
        <g fill="#fff">
          <circle cx="-15" cy="-7" r="2.5" />
          <circle cx="21" cy="-7" r="2.5" />
        </g>
        <g fill="#E4661B">
          <ellipse cx="-32" cy="12" rx="8" ry="5" />
          <ellipse cx="32" cy="12" rx="8" ry="5" />
        </g>
      </>
    );
  }
  if (mood === 'soon') {
    return (
      <>
        <g fill="none" stroke="#103A3B" strokeWidth="4" strokeLinecap="round">
          <circle cx="-18" cy="-4" r="13" />
          <circle cx="18" cy="-4" r="13" />
          <path d="M-5 -4H5" />
          <path d="M-9 20Q0 27 9 20" />
        </g>
        <g fill="#103A3B">
          <circle cx="-18" cy="-4" r="4" />
          <circle cx="18" cy="-4" r="4" />
        </g>
        <g fill="#F39A2E">
          <ellipse cx="-34" cy="16" rx="8" ry="5" />
          <ellipse cx="34" cy="16" rx="8" ry="5" />
        </g>
      </>
    );
  }
  return (
    <>
      <path
        d="M-26 -4Q-18 -13 -10 -4M10 -4Q18 -13 26 -4"
        stroke="#103A3B"
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M-12 15Q0 31 12 15Z" fill="#103A3B" />
      <g fill="#F39A2E">
        <ellipse cx="-33" cy="12" rx="8" ry="5" />
        <ellipse cx="33" cy="12" rx="8" ry="5" />
      </g>
    </>
  );
}
