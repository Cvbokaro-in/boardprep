import type { ReactNode } from "react";

/*
 * Stand-in portraits: the BoardPrep owl, once per person, with a prop for the role. They say nothing about what anyone
 * looks like, and a real photo (see teamData.ts) replaces them. Drawn in a 100 x 100 box, flush with the bottom edge.
 */
type Look = { light: string; mid: string; dark: string; tile: [string, string]; prop: ReactNode };

const ink = "#1b1a20";

const LOOKS: Record<number, Look> = {
  // Frontend: headphones
  1: {
    light: "#4a5a9c", mid: "#27346b", dark: "#141c42", tile: ["#ffc59c", "#f3925a"],
    prop: (
      <g>
        <path d="M17 50C14 8 86 8 83 50" fill="none" stroke="#fff4e8" strokeWidth="5" strokeLinecap="round" />
        <path d="M18.500 44C18 12 82 12 81.500 44" fill="none" stroke="#d9c3ae" strokeWidth="1.200" />
        <rect x="10.500" y="41" width="12" height="21" rx="6" fill="#f1601f" />
        <rect x="77.500" y="41" width="12" height="21" rx="6" fill="#f1601f" />
        <rect x="12.500" y="44" width="3" height="11" rx="1.500" fill="#ffb58a" />
        <rect x="79.500" y="44" width="3" height="11" rx="1.500" fill="#ffb58a" />
      </g>
    ),
  },
  // Database: round glasses
  2: {
    light: "#b98158", mid: "#85502f", dark: "#4d2a17", tile: ["#cfdcbc", "#98b183"],
    prop: (
      <g fill="none" stroke={ink} strokeWidth="2.600">
        <circle cx="36.500" cy="48" r="15.500" />
        <circle cx="63.500" cy="48" r="15.500" />
        <path d="M21 46l-3.500-2M79 46l3.500-2" strokeLinecap="round" />
      </g>
    ),
  },
  // Mentor: mortarboard
  3: {
    light: "#fff6ea", mid: "#efd3b2", dark: "#bd8f64", tile: ["#ff9455", "#d94c0d"],
    prop: (
      <g>
        <path d="M30 20v9c8 6 32 6 40 0v-9z" fill="#15141a" />
        <path d="M50 4L90 17 50 30 10 17z" fill="#2c2a33" />
        <path d="M50 4L90 17 50 19 10 17z" fill="#413e4a" />
        <path d="M50 17C64 18 76 19 82 22v13" fill="none" stroke="#ffc46b" strokeWidth="1.800" />
        <path d="M79.500 34h5l1 9h-7z" fill="#ffc46b" />
      </g>
    ),
  },
  // Backend: beanie
  4: {
    light: "#4c9a94", mid: "#236a67", dark: "#103c3d", tile: ["#f7dc9e", "#e6b552"],
    prop: (
      <g>
        <circle cx="50" cy="5" r="6" fill="#fff1df" />
        <path d="M22 31C20 2 80 2 78 31z" fill="#c8431a" />
        <path d="M34 13c-3 5-4 10-4 16M50 9v20M66 13c3 5 4 10 4 16" fill="none" stroke="#9c2f0e" strokeWidth="1.500" />
        <rect x="18.500" y="25" width="63" height="9.500" rx="4.750" fill="#ec6a33" />
      </g>
    ),
  },
  // Testing and security: magnifying glass over one eye
  5: {
    light: "#a06a96", mid: "#6b3c65", dark: "#3b1d3a", tile: ["#f7c9bd", "#e0947f"],
    prop: (
      <g>
        <path d="M75 61l13 17" stroke="#7a3312" strokeWidth="6.500" strokeLinecap="round" />
        <circle cx="64" cy="48" r="18" fill="#ffffff" fillOpacity="0.2" stroke="#ffc46b" strokeWidth="4" />
        <path d="M53 41c2-4 6-6 10-6" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      </g>
    ),
  },
  // Performance: racing goggles pushed up
  6: {
    light: "#ff9a5c", mid: "#e2591a", dark: "#8d2d06", tile: ["#c3cfdb", "#8298ae"],
    prop: (
      <g>
        <path d="M18.500 30C32 18 68 18 81.500 30" fill="none" stroke={ink} strokeWidth="6" />
        <rect x="27" y="12.500" width="46" height="17" rx="8.500" fill={ink} />
        <rect x="30" y="15.500" width="18.500" height="11" rx="5.500" fill="#ffc46b" />
        <rect x="51.500" y="15.500" width="18.500" height="11" rx="5.500" fill="#ffc46b" />
        <path d="M34 23l5-6M55.500 23l5-6" stroke="#fff3d8" strokeWidth="2" strokeLinecap="round" />
      </g>
    ),
  },
};

export const tileOf = (n: number) => `linear-gradient(160deg, ${LOOKS[n].tile[0]}, ${LOOKS[n].tile[1]})`;

export default function TeamOwl({ n, uid }: { n: number; uid: string }) {
  const { light, mid, dark, prop } = LOOKS[n];
  const id = (part: string) => `owl-${uid}-${n}-${part}`;
  return (
    <svg className="ly-owl" viewBox="0 0 100 100" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <defs>
        <radialGradient id={id("head")} cx="0.36" cy="0.24" r="0.85">
          <stop offset="0" stopColor={light} />
          <stop offset="0.5" stopColor={mid} />
          <stop offset="1" stopColor={dark} />
        </radialGradient>
        <linearGradient id={id("body")} x1="0" y1="0" x2="0.300" y2="1">
          <stop offset="0" stopColor={dark} />
          <stop offset="0.45" stopColor={mid} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
        <radialGradient id={id("eye")} cx="0.42" cy="0.35" r="0.7">
          <stop offset="0.55" stopColor="#ffffff" />
          <stop offset="1" stopColor="#d8d2cf" />
        </radialGradient>
        <linearGradient id={id("beak")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffc46b" />
          <stop offset="1" stopColor="#e8761f" />
        </linearGradient>
      </defs>
      <path d="M11 101C12 78 27 69 50 69s38 9 39 32z" fill={`url(#${id("body")})`} />
      <path d="M31 101c0-13 7-21 19-21s19 8 19 21z" fill={light} fillOpacity="0.55" />
      <path d="M39 88l3.500 3 3.500-3M54 88l3.500 3 3.500-3M46.500 94.500l3.500 3 3.500-3" fill="none" stroke={dark} strokeOpacity="0.55" strokeWidth="1.600" strokeLinecap="round" />
      <path d="M23 13c4 8 9 10 15 9 8-2 16-2 24 0 6 1 11-1 15-9 5 11 6 24 5 37-1.500 18-15 28-32 28S19.500 68 18 50c-1-13 0-26 5-37z" fill={`url(#${id("head")})`} />
      <circle cx="36.500" cy="48" r="15" fill={`url(#${id("eye")})`} />
      <circle cx="63.500" cy="48" r="15" fill={`url(#${id("eye")})`} />
      <circle cx="39" cy="49" r="7.600" fill={ink} />
      <circle cx="61" cy="49" r="7.600" fill={ink} />
      <circle cx="41.600" cy="46" r="2.500" fill="#fff" />
      <circle cx="63.600" cy="46" r="2.500" fill="#fff" />
      <path d="M50 54c4 1.500 6 4 4.500 7.500L50 69l-4.500-7.500C44 58 46 55.500 50 54z" fill={`url(#${id("beak")})`} />
      {prop}
    </svg>
  );
}
