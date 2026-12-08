import { BuddyOutfit, hasLeaf } from './buddies/BuddyOutfit';

/** The smiling clementine on the floating button, wearing the costume you picked. */
export function Clementine({ number }: { number: number }) {
  return (
    <svg viewBox="-62 -80 124 132" aria-hidden="true">
      <circle r="50" fill="#DD7416" />
      <path d="M-50 0A50 50 0 1 1 33 37.6A58 58 0 0 1 -50 0Z" fill="#F39A2E" />
      {hasLeaf(number) && (
        <>
          <path
            d="M0 -47C1 -54 3 -58 7 -62"
            stroke="#47622B"
            strokeWidth="5"
            fill="none"
            strokeLinecap="round"
          />
          <path d="M4 -55C10 -74 30 -77 44 -68C37 -53 19 -47 4 -55Z" fill="#6E9440" />
        </>
      )}
      <g className="eyes" fill="#173B3C">
        <circle cx="-17" cy="-3" r="7" />
        <circle cx="17" cy="-3" r="7" />
        {/* The sparkle sits inside the eyes group, so it blinks with them. */}
        <circle cx="-14.5" cy="-5.5" r="2.5" fill="#fff" />
        <circle cx="19.5" cy="-5.5" r="2.5" fill="#fff" />
      </g>
      <path
        d="M-10 17Q0 28 10 17"
        stroke="#173B3C"
        strokeWidth="4.5"
        fill="none"
        strokeLinecap="round"
      />
      <g fill="#E4661B">
        <ellipse cx="-31" cy="12" rx="8" ry="5" />
        <ellipse cx="31" cy="12" rx="8" ry="5" />
      </g>
      <BuddyOutfit number={number} />
    </svg>
  );
}
