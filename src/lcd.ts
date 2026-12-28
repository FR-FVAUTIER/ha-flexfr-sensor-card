import { leaves } from "./state.ts";

/** Une mesure telle que l'écran du capteur l'affiche. */
export interface Reading {
  value: number | null;
  digits: number;
  unit: string;
  /** Composés organiques volatils : affichés en feuilles. */
  voc: boolean;
}

export const escape = (s: string): string => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Segments a à g d'un chiffre ; les segments éteints restent à peine visibles.
const ON: Record<string, string> = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg", "-": "g" };
const FLAT = "M4 0h42l4 4-5 5H5L0 4z";
const TALL = "M0 4l5 5v29l-5 5-5-5V9z";
const SEGMENTS: [string, string, number, number][] = [["a", FLAT, 0, 0], ["g", FLAT, 0, 45.5], ["d", FLAT, 0, 91], ["f", TALL, 0, 3], ["b", TALL, 50, 3], ["e", TALL, 0, 48.5], ["c", TALL, 50, 48.5]];
const width = (text: string): number => [...text].reduce((w, c) => w + (c === "," ? 11 : 72), 0);

function number(text: string, x: number, y: number, k: number): string {
  let at = 0;
  let out = "";
  for (const c of text) {
    if (c === ",") out += `<rect x="${at - 7}" y="91" width="9" height="9" rx="2"/>`;
    else for (const [s, d, a, b] of SEGMENTS) out += `<path d="${d}" transform="translate(${at + a} ${b})"${ON[c]?.includes(s) ? "" : ' opacity=".06"'}/>`;
    at += c === "," ? 11 : 72;
  }
  return `<g transform="translate(${x} ${y}) scale(${k.toFixed(3)})">${out}</g>`;
}

const line = (r: Reading, y: number, big: number, room: number, size: number): string => {
  const text = r.value === null ? "--" : r.value.toFixed(r.digits).replace(".", ",");
  const k = Math.min(big, room / width(text));
  // Un nombre réduit reste posé sur la même ligne de base.
  const top = y + (big - k) * 100;
  return `${number(text, 20, top, k)}<text x="${21 + width(text) * k}" y="${y + big * 100}" style="font-size:${size}px">${escape(r.unit)}</text>`;
};

const rating = (n: number): string =>
  [0, 1, 2, 3, 4]
    .map((i) => {
      const full = i < n;
      return `<g transform="translate(${186 + i * 32.8} 142) scale(.82)"><path class="${full ? "leaf-on" : "leaf-off"}" d="M7 34C-1 16 10 3 30 0c4 20-4 33-23 34z"/><path class="vein${full ? " light" : ""}" d="M3 40 22 12"/></g>`;
    })
    .join("");

/** Contenu de l'écran, 360 x 200 : la mesure choisie en grand, une deuxième en dessous, et les feuilles des COV. */
export function screen(current: Reading, second: Reading | undefined, voc: Reading | undefined): string {
  const rate = voc && voc.value !== null;
  return (
    line(current, 16, 0.98, 252, 33) +
    (second ? line(second, 132, 0.56, rate ? 122 : 230, rate ? 24 : 28) : "") +
    (rate ? rating(leaves(voc.value!, voc.unit)) : "")
  );
}
