// Calcule les images des décors et écrit src/images.ts.
// Demande three et playwright (non installés par défaut) : npm i --no-save three@0.188 playwright && node tools/scenes/render.mjs
// La console donne aussi la matrice qui pose l'écran sur le capteur : à recopier dans SCREEN (src/card.ts) si le capteur bouge.
import { buildSync } from "esbuild";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const js = buildSync({ entryPoints: ["tools/scenes/scene.js"], bundle: true, write: false, logLevel: "error" }).outputFiles[0].text;
const args = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const render = async (view) => {
  const b = await chromium.launch({ args });
  const p = await b.newPage();
  p.setDefaultTimeout(0);
  p.on("pageerror", (e) => console.error(view, e.message));
  p.on("console", (m) => m.text().includes("matrice") && console.log(m.text()));
  await p.goto(`about:blank#${view}`);
  await p.addScriptTag({ content: js });
  const r = await p.evaluate(() => window.go());
  await b.close();
  for (const [k, u] of Object.entries(r)) console.log(view, k, Math.round((u.length * 0.75) / 1024), "Ko");
  return r;
};
const rooms = { living: "salon", bedroom: "chambre", kitchen: "cuisine", bathroom: "bain" };
const openings = ["door", "window", "motion"];
const sensor = await render("strip-capteur");
const blurred = await Promise.all(Object.entries(rooms).map(async ([k, v]) => [k, await render(`strip-${v}`)]));
const drawn = await Promise.all(openings.map(async (k) => [k, { ...(await render(`strip-${k}`)), badge: (await render(`obj-${k}`)).day }]));
const type = (list) => list.map((k) => `"${k}"`).join(" | ");
const body = (list) => list.map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join("\n");
writeFileSync(
  "src/images.ts",
  `// Fichier produit par tools/scenes/render.mjs, à ne pas modifier à la main.
export type Room = ${type(Object.keys(rooms))};
export type Opening = ${type(openings)};
/** Capteur numérique sur fond transparent, à l'écran vide. */
export const SENSOR = ${JSON.stringify(sensor)};
/** Pièces floues, derrière le capteur. */
export const ROOMS: Record<Room, { day: string; night: string }> = {
${body(blurred)}
};
/** Porte et fenêtre : cinq images de l'ouverture l'une sous l'autre, sept pour la pastille. */
export const OPENINGS: Record<Opening, { day: string; night: string; badge: string }> = {
${body(drawn)}
};
`,
);
