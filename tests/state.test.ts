import { test } from "node:test";
import assert from "node:assert/strict";
import { curve, timeline } from "../src/chart.ts";
import type { Words } from "../src/chart.ts";
import { screen } from "../src/lcd.ts";
import { DAY, HOUR, MINUTE, duration, leaves, openingOf, perDay, points, roomOf, spans, thin, trend, value } from "../src/state.ts";

const NOW = +new Date(2026, 11, 28, 18, 0);

test("un état illisible n'a jamais de valeur", () => {
  for (const s of [undefined, "unavailable", "unknown", "", " "]) assert.equal(value(s), null);
  assert.deepEqual(["21.4", "-3", "0", "on", "off"].map(value), [21.4, -3, 0, 1, 0]);
});

test("décor choisi d'après le type et la zone", () => {
  assert.deepEqual(["window", "occupancy", "opening", undefined].map(openingOf), ["window", "motion", "door", "door"]);
  assert.deepEqual(["Salon", "Chambre Léa", "Cuisine", "Salle de bain", undefined].map(roomOf), ["living", "bedroom", "kitchen", "bathroom", "living"]);
});

test("feuilles des COV, en ppb, ppm et µg/m³", () => {
  assert.deepEqual([40, 65, 66, 340, 900, 2600].map((v) => leaves(v, "ppb")), [5, 5, 4, 3, 2, 1]);
  assert.equal(leaves(0.34, "ppm"), 3);
  assert.equal(leaves(400, "µg/m³"), 4);
  assert.equal(leaves(0.4, "mg/m³"), 4);
});

test("périodes ouvertes : coupées au début, fermées quand le capteur ne répond plus", () => {
  const p = points([{ s: "on", lu: 0 }, { s: "off", lu: 100 }, { s: "on", lu: 200 }, { s: "on", lu: 250 }, { s: "unavailable", lu: 300 }, { s: "on", lu: 400 }]);
  assert.deepEqual(spans(p, 50_000, 500_000), [{ from: 50_000, to: 100_000 }, { from: 200_000, to: 300_000 }, { from: 400_000, to: 500_000 }]);
  assert.deepEqual(spans([], 0, 1), []);
});

test("ouvertures par jour, aujourd'hui en dernier", () => {
  const d = perDay([{ from: NOW - HOUR, to: NOW }, { from: NOW - 2 * HOUR, to: NOW }, { from: NOW - DAY, to: NOW }, { from: NOW - 9 * DAY, to: NOW }], NOW);
  assert.deepEqual(d.map((x) => x.count), [0, 0, 0, 0, 0, 1, 2]);
});

test("allègement : les pics et les coupures restent", () => {
  const all = Array.from({ length: 5000 }, (_, i) => ({ t: i, v: i === 1234 ? 99 : i === 4000 ? -5 : i === 2500 ? null : i % 7 }));
  const out = thin(all, 100);
  assert.ok(out.length <= 301);
  assert.ok(out.some((p) => p.v === 99) && out.some((p) => p.v === -5) && out.some((p) => p.v === null));
  assert.ok(out.every((p, i) => !i || p.t >= out[i - 1]!.t));
});

test("tendance sur une heure", () => {
  const p = [{ t: NOW - 2 * HOUR, v: 20 }, { t: NOW - HOUR - 1, v: 21 }, { t: NOW - MINUTE, v: 30 }];
  assert.equal(trend(p, 22, NOW), 1);
  assert.equal(trend(p.slice(2), 22, NOW), undefined);
});

test("durées", () => {
  assert.deepEqual([10e3, 5 * MINUTE, HOUR, 65 * MINUTE, 3 * DAY].map((x) => duration(x, "j")), ["< 1 min", "5 min", "1 h", "1 h 05", "3 j"]);
});

const W: Words = { on: "Ouverte", off: "Fermée", one: "ouverture", many: "ouvertures", none: "Aucune", total: "%1, %2 au total", week: "% en 7 jours", today: "auj.", between: "De %1 à %2", day: "j" };
const frame = { width: 300, now: NOW, days: 1, lang: "fr" };

test("graphiques", () => {
  const fmt = (v: number): string => String(v);
  assert.equal(curve([{ t: NOW, v: null }], frame, 1, fmt, W), undefined);
  const c = curve([{ t: NOW - 30 * HOUR, v: 18 }, { t: NOW - 5 * HOUR, v: null }, { t: NOW - 4 * HOUR, v: 20 }, { t: NOW, v: 21 }], frame, 1, fmt, W)!;
  assert.equal(c.summary, "De 18 à 21");
  assert.equal(c.at!(300).text.endsWith("21"), true);
  assert.ok(!/NaN|undefined/.test(c.svg));
  assert.ok(!/NaN/.test(curve([{ t: NOW - HOUR, v: 5 }, { t: NOW, v: 5 }], frame, 0, fmt, W)!.svg));
  const day = timeline([{ t: NOW - 2 * HOUR, v: 1 }, { t: NOW - HOUR, v: 0 }], frame, W);
  assert.equal(day.summary, "1 ouverture, 1 h au total");
  assert.equal(timeline([], frame, W).summary, "Aucune");
  assert.equal(timeline([{ t: NOW - 2 * HOUR, v: 1 }], { ...frame, days: 7 }, W).summary, "1 ouverture en 7 jours");
});

test("écran : valeur inconnue en tirets, unité protégée, feuilles seulement avec des COV", () => {
  const r = { value: null, digits: 1, unit: "<b>", voc: false };
  const s = screen(r, undefined, undefined);
  assert.ok(s.includes("&#60;b&#62;") && !s.includes("NaN") && !s.includes("leaf-on"));
  const voc = { value: 340, digits: 0, unit: "ppb", voc: true };
  assert.equal(screen(voc, r, voc).match(/leaf-on/g)?.length, 3);
});
