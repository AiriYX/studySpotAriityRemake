/** `position` picks one of the three spots and speeds in scenery.css. */
export const Cloud = ({ position }: { position: 1 | 2 | 3 }) => (
  <svg className={`cloud c${position}`} viewBox="0 0 160 70" aria-hidden="true">
    <path d="M28 66A24 24 0 0 1 30 18A36 36 0 0 1 96 14A28 28 0 0 1 136 30A18 18 0 0 1 134 66Z" />
  </svg>
);
