/** Just the face and leaf, for blocks that are already orange. */
export const OrangeFace = () => (
  <svg className="face" viewBox="-34 -34 68 54" aria-hidden="true">
    <path d="M0 -14C5 -33 21 -36 33 -29C28 -15 13 -9 0 -14Z" fill="#47622B" />
    <path
      d="M-23 1Q-16 -8 -9 1M9 1Q16 -8 23 1M-7 9Q0 17 7 9"
      fill="none"
      stroke="#173B3C"
      strokeWidth="4.5"
      strokeLinecap="round"
    />
    <ellipse cx="-27" cy="11" rx="6" ry="4" fill="#D7520A" opacity=".55" />
    <ellipse cx="27" cy="11" rx="6" ry="4" fill="#D7520A" opacity=".55" />
  </svg>
);
