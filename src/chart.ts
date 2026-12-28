import { DAY, duration, perDay, spans, thin } from "./state.ts";
import type { Point } from "./state.ts";

export interface Words {
  on: string;
  off: string;
  one: string;
  many: string;
  none: string;
  total: string;
  week: string;
  today: string;
  between: string;
  /** Abréviation de jour, dans une durée. */
  day: string;
}
export interface Chart {
  svg: string;
  /** Résumé affiché sous le graphique et lu par les lecteurs d'écran. */
  summary: string;
  /** Ce que montre le graphique à cette abscisse : position du trait, texte et hauteur du point. */
  at?: (x: number) => { x: number; text: string; y?: number };
}
interface Frame {
  width: number;
  now: number;
  days: number;
  lang: string;
}

const time = (t: number, lang: string): string => new Date(t).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" });
const weekday = (t: number, lang: string): string => new Date(t).toLocaleDateString(lang, { weekday: "short" });
const label = (x: number, y: number, text: string, strong = false): string => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle"${strong ? ' class="strong"' : ""}>${text}</text>`;

/** Heures (0, 6, 12, 18 h) ou jours sous le graphique, sans dépasser des bords. */
function ticks({ width, now, days, lang }: Frame, y: number): string {
  const from = now - days * DAY;
  const x = (t: number): number => ((t - from) / (now - from)) * width;
  const d = new Date(from);
  d.setMinutes(0, 0, 0);
  if (days > 1) d.setHours(12);
  let out = "";
  for (; +d < now; days > 1 ? d.setDate(d.getDate() + 1) : d.setHours(d.getHours() + 1)) {
    if ((days === 1 && d.getHours() % 6) || x(+d) < 18 || x(+d) > width - 18) continue;
    out += label(x(+d), y, days > 1 ? weekday(+d, lang) : new Date(d).toLocaleTimeString(lang, { hour: "numeric" }));
  }
  return out;
}

/** Courbe d'une mesure, avec son minimum et son maximum. */
export function curve(all: Point[], frame: Frame, margin: number, format: (v: number, full: boolean) => string, w: Words): Chart | undefined {
  const { width, now, days, lang } = frame;
  const from = now - days * DAY;
  // Un point enregistré avant la période donne la valeur au bord gauche.
  const kept = thin(all.map((p) => ({ t: Math.max(from, p.t), v: p.v })), Math.max(40, Math.floor(width / 3)));
  const known = kept.filter((p): p is { t: number; v: number } => p.v !== null);
  if (known.length < 2) return undefined;
  const lo = known.reduce((a, b) => (b.v < a.v ? b : a));
  const hi = known.reduce((a, b) => (b.v > a.v ? b : a));
  const pad = Math.max(margin, (hi.v - lo.v) * 0.12) || 1;
  const x = (t: number): number => ((t - from) / (now - from)) * width;
  const y = (v: number): number => 80 - ((v - lo.v + pad) / (hi.v - lo.v + 2 * pad)) * 62;
  const runs: { t: number; v: number }[][] = [[]];
  for (const p of kept) p.v === null ? runs.push([]) : runs.at(-1)!.push({ t: p.t, v: p.v });
  const lines = runs.filter((r) => r.length > 1).map((r) => ({ r, d: r.map((p) => `${x(p.t).toFixed(1)} ${y(p.v).toFixed(1)}`).join("L") }));
  const mark = (p: { t: number; v: number }, dy: number): string => {
    const text = format(p.v, false);
    const half = text.length * 3.6;
    return `<circle class="dot" cx="${x(p.t)}" cy="${y(p.v)}" r="4"/>${label(Math.max(half, Math.min(width - half, x(p.t))), y(p.v) + dy, text, true)}`;
  };
  return {
    svg: `${lines.map(({ r, d }) => `<path class="area" d="M${d}L${x(r.at(-1)!.t)} 92L${x(r[0]!.t)} 92Z"/>`).join("")}<path class="axis" d="M0 92.5H${width}"/>${lines.map(({ d }) => `<path class="line" d="M${d}"/>`).join("")}${mark(hi, -9)}${hi.v > lo.v ? mark(lo, 17) : ""}${ticks(frame, 109)}<g class="cursor" opacity="0"><path d="M0 8V92"/><circle class="dot" r="4.5"/></g>`,
    summary: w.between.replace("%1", format(lo.v, true)).replace("%2", format(hi.v, true)),
    at: (px) => {
      const t = from + (px / width) * (now - from);
      const p = known.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a));
      return { x: x(p.t), y: y(p.v), text: `${days > 1 ? `${weekday(p.t, lang)} ` : ""}${time(p.t, lang)} · ${format(p.v, true)}` };
    },
  };
}

/** Frise des ouvertures ou des passages sur 24 h, ou leur nombre par jour sur une semaine. */
export function timeline(all: Point[], frame: Frame, w: Words): Chart {
  const { width, now, days, lang } = frame;
  const from = now - days * DAY;
  const count = (n: number): string => `${n} ${n > 1 ? w.many : w.one}`;
  if (days > 1) {
    const list = perDay(spans(all, from, now), now);
    const top = Math.max(1, ...list.map((d) => d.count));
    const step = width / 7;
    const bars = list.map(({ day, count: n }, i) => {
      const h = (n / top) * 56;
      const r = Math.min(4, h);
      const x = step * i + step / 2;
      const last = i === 6;
      return `${n ? `<path class="bar${last ? " now" : ""}" d="M${x - 11} 78v${r - h}q0 ${-r} ${r} ${-r}h${22 - 2 * r}q${r} 0 ${r} ${r}v${h - r}z"/>` : ""}${label(x, 73 - h, String(n), true)}${label(x, 95, last ? w.today : weekday(day, lang))}`;
    });
    return { svg: `${bars.join("")}<path class="axis" d="M0 78.5H${width}"/>`, summary: w.week.replace("%", count(list.reduce((n, d) => n + d.count, 0))) };
  }
  const list = spans(all, from, now);
  const x = (t: number): number => ((t - from) / (now - from)) * width;
  const near = (6 / width) * (now - from);
  return {
    svg: `<rect class="rail" y="10" width="${width}" height="28" rx="6"/>${list.map((s) => `<rect class="bar now" x="${Math.min(x(s.from), width - 3)}" y="10" width="${Math.max(3, x(s.to) - x(s.from))}" height="28" rx="1.5"/>`).join("")}${ticks(frame, 57)}<g class="cursor" opacity="0"><path d="M0 5V43"/></g>`,
    summary: list.length ? w.total.replace("%1", count(list.length)).replace("%2", duration(list.reduce((n, s) => n + s.to - s.from, 0), w.day)) : w.none,
    at: (px) => {
      const t = from + (px / width) * (now - from);
      const s = list.find((q) => t > q.from - near && t < q.to + near);
      return { x: px, text: s ? `${w.on} · ${time(s.from, lang)}, ${duration(s.to - s.from, w.day)}` : `${w.off} · ${time(t, lang)}` };
    },
  };
}

