// The field and particles share the photograph's coordinate system. The opaque
// machine masks the poles and the section of the belt behind its casing.
const fieldLines = [
  "M405 551 C338 683 381 833 534 828 S954 641 1055 431",
  "M452 547 C392 680 444 815 568 801 S948 613 1020 441",
  "M502 533 C458 653 487 785 602 774 S933 592 989 444",
  "M552 521 C510 637 539 758 632 744 S908 571 952 453",
  "M606 511 C569 620 596 727 665 711 S874 555 914 460",
  "M657 498 C624 597 643 696 693 676 S837 540 875 465"
];

export function MagneticFieldVisual() {
  return (
    <svg id="cowin-separation-demo" className="cowin-home-field" viewBox="0 0 1440 644" fill="none" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="cowin-field-depth" gradientUnits="userSpaceOnUse" x1="0" y1="490" x2="0" y2="828">
          <stop stopColor="#b2fbff" />
          <stop offset=".45" stopColor="#37e9f7" />
          <stop offset="1" stopColor="#17cde4" stopOpacity=".46" />
        </linearGradient>
        <linearGradient id="cowin-tramp-steel" x1="0" y1="0" x2=".35" y2="1">
          <stop stopColor="#e7f7fa" /><stop offset=".35" stopColor="#9caebb" />
          <stop offset=".55" stopColor="#5a6c78" /><stop offset="1" stopColor="#354852" />
        </linearGradient>
        <g id="cowin-flux-lines">{fieldLines.map(d => <path key={d} d={d} pathLength="1" />)}</g>
      </defs>
      <use href="#cowin-flux-lines" className="cowin-home-field-glow" />
      <use href="#cowin-flux-lines" className="cowin-home-field-lines" />
      <use href="#cowin-flux-lines" className="cowin-home-field-flow" />
      <g className="cowin-home-ferrous" fill="url(#cowin-tramp-steel)" stroke="#182b37" strokeWidth="2.3" strokeLinejoin="round">
        <g className="cowin-home-fragment cowin-home-fragment-nut">
          <path fillRule="evenodd" d="M-22 -3 -13 -17 7 -19 21 -8 21 8 7 19 -12 15 -21 8 Z M-9 -2 -4 -8 5 -8 10 -2 8 6 0 9 -8 5 Z" />
          <path className="cowin-home-metal-edge" d="M-19 -3 -11 -14 6 -16 17 -7 M-8 6 0 10 9 6" />
        </g>
        <g className="cowin-home-fragment cowin-home-fragment-bolt">
          <path d="M-25 -7 -19 -12 -9 -11 -5 -5 22 -5 26 0 22 5 -5 5 -9 12 -20 12 -25 6 Z" />
          <path className="cowin-home-metal-edge" d="M-21 -5 -17 -9 -11 -8 M-3 -2 20 -2 M13 -4 10 3 M19 -4 16 3" />
        </g>
        <g className="cowin-home-fragment cowin-home-fragment-strip">
          <path d="M-23 -3 -11 -9 0 -5 14 -12 22 -8 22 -2 1 9 -11 6 -20 12 Z" />
          <path className="cowin-home-metal-edge" d="M-19 -2 -11 -6 1 -2 16 -9" />
        </g>
      </g>
    </svg>
  );
}
