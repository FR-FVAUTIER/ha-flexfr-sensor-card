export interface Entity {
  state: string;
  last_changed: string;
  last_updated: string;
  attributes: { friendly_name?: string; unit_of_measurement?: string; device_class?: string };
}
/** Une valeur de l'historique ; null quand le capteur ne répondait pas. */
export interface Point {
  t: number;
  v: number | null;
}
export interface Span {
  from: number;
  to: number;
}

export const MINUTE = 6e4;
export const HOUR = 36e5;
export const DAY = 24 * HOUR;

/** État affichable : nombre, 1 ou 0 pour un capteur ouvert/fermé, null si le capteur ne répond pas. */
export function value(state: string | undefined): number | null {
  if (state === "on") return 1;
  if (state === "off") return 0;
  return state === undefined || state.trim() === "" || !Number.isFinite(+state) ? null : +state;
}

const OPENINGS: Record<string, "door" | "window" | "motion"> = {
  door: "door", garage_door: "door", opening: "door", lock: "door",
  window: "window",
  motion: "motion", moving: "motion", occupancy: "motion", presence: "motion",
};
export const openingOf = (deviceClass: string | undefined): "door" | "window" | "motion" => OPENINGS[deviceClass ?? ""] ?? "door";

const ROOMS: [RegExp, "bedroom" | "kitchen" | "bathroom"][] = [
  [/chambre|bed|dortoir|nursery/i, "bedroom"],
  [/cuisine|kitchen|cellier/i, "kitchen"],
  [/bain|douche|toilet|\bwc\b|bath|shower|buanderie|laundry/i, "bathroom"],
];
/** Pièce dessinée derrière le capteur, d'après le nom de la zone. */
export const roomOf = (area: string | undefined): "living" | "bedroom" | "kitchen" | "bathroom" => ROOMS.find(([r]) => r.test(area ?? ""))?.[1] ?? "living";

/** Feuilles de 1 (mauvais) à 5 (excellent), selon les paliers de COV de l'agence allemande de l'environnement (UBA). */
export function leaves(v: number, unit: string | undefined): number {
  const u = (unit ?? "").replace("μ", "µ");
  const [x, steps] = u.includes("/m") ? [u.startsWith("mg") ? v * 1000 : v, [300, 1000, 3000, 10000]] : [u === "ppm" ? v * 1000 : v, [65, 220, 660, 2200]];
  return 5 - steps.filter((s) => x > s).length;
}

/** Réponse de history/history_during_period : s est l'état, lu l'heure en secondes. */
export const points = (raw: { s: string; lu: number }[] | undefined): Point[] => (raw ?? []).map((p) => ({ t: p.lu * 1000, v: value(p.s) }));

/** Au plus deux points (minimum et maximum) par tranche, pour garder les pics sans dessiner des milliers de points. */
export function thin(all: Point[], slices: number): Point[] {
  if (all.length <= slices * 2) return all;
  const from = all[0]!.t;
  const size = (all.at(-1)!.t - from) / slices || 1;
  const out: Point[] = [];
  let slice: Point[] = [];
  const flush = (): void => {
    const known = slice.filter((p) => p.v !== null);
    const gap = slice.find((p) => p.v === null);
    if (known.length) {
      const lo = known.reduce((a, b) => (b.v! < a.v! ? b : a));
      const hi = known.reduce((a, b) => (b.v! > a.v! ? b : a));
      out.push(...[...new Set([lo, hi, ...(gap ? [gap] : [])])].sort((a, b) => a.t - b.t));
    } else if (gap) out.push(gap);
    slice = [];
  };
  let at = 0;
  for (const p of all) {
    const i = Math.min(slices - 1, Math.floor((p.t - from) / size));
    if (i !== at) flush();
    at = i;
    slice.push(p);
  }
  flush();
  return out;
}

/** Périodes où le capteur était ouvert, ou détectait un mouvement. */
export function spans(all: Point[], from: number, now: number): Span[] {
  const out: Span[] = [];
  let open: number | undefined;
  for (const p of all) {
    if (p.v && open === undefined) open = p.t;
    else if (!p.v && open !== undefined) {
      out.push({ from: open, to: p.t });
      open = undefined;
    }
  }
  if (open !== undefined) out.push({ from: open, to: now });
  return out.filter((s) => s.to > from).map((s) => ({ from: Math.max(from, s.from), to: s.to }));
}

/** Nombre de périodes commencées chacun des sept derniers jours, aujourd'hui en dernier. */
export function perDay(all: Span[], now: number): { day: number; count: number }[] {
  return Array.from({ length: 7 }, (_, i) => {
    const a = new Date(now);
    a.setHours(0, 0, 0, 0);
    a.setDate(a.getDate() - 6 + i);
    const b = new Date(a);
    b.setDate(b.getDate() + 1);
    return { day: +a, count: all.filter((s) => s.from >= +a && s.from < +b).length };
  });
}

/** Écart avec la valeur d'il y a une heure ; undefined si l'historique ne remonte pas jusque-là. */
export function trend(all: Point[], current: number, now: number): number | undefined {
  const old = all.findLast((p) => p.t <= now - HOUR)?.v;
  return old == null ? undefined : current - old;
}

export function duration(ms: number, day: string): string {
  const m = Math.round(ms / MINUTE);
  if (m < 1) return "< 1 min";
  if (m < 60) return `${m} min`;
  if (m < 1440) return `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, "0")}` : ""}`;
  return `${Math.floor(m / 1440)} ${day}`;
}
