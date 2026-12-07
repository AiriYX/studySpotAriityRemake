/** The green tablecloth with coffee, a book and a stack of textbooks on it. */
export const TableTop = () => (
  <g pointerEvents="none" aria-hidden="true">
    <rect x="-3000" y="236" width="6640" height="90" fill="#174B4C" />
    <rect x="-3000" y="236" width="6640" height="7" fill="#2A6C6D" />
    <g transform="translate(0 222)">
      <CoffeeCup />
      <OpenBook />
      <BookStack />
    </g>
  </g>
);

const CoffeeCup = () => (
  <>
    <g className="steam" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round">
      <path d="M186 18q-6-7 0-14t0-13" />
      <path d="M200 18q-6-7 0-14t0-13" />
    </g>
    <path d="M174 24H212V46A12 12 0 0 1 200 58H186A12 12 0 0 1 174 46Z" fill="#FFFBEF" />
    <path d="M212 31h5a8 8 0 0 1 0 16h-5" fill="none" stroke="#FFFBEF" strokeWidth="5" />
  </>
);

const OpenBook = () => (
  <>
    <path d="M276 58Q298 44 320 56Q342 44 364 58V28Q342 16 320 27Q298 16 276 28Z" fill="#FFFBEF" />
    <path
      d="M320 27V56M286 33Q300 27 312 33M286 42Q300 36 312 42M328 33Q340 27 354 33M328 42Q340 36 354 42"
      fill="none"
      stroke="#8FC3E6"
      strokeWidth="2.5"
    />
  </>
);

const BookStack = () => (
  <>
    <rect x="424" y="46" width="78" height="13" rx="3" fill="#8FC3E6" />
    <rect x="430" y="33" width="66" height="13" rx="3" fill="#D7520A" />
    <rect x="426" y="20" width="70" height="13" rx="3" fill="#CFE6F5" />
  </>
);
