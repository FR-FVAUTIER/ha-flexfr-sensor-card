import { curve, timeline } from "./chart.ts";
import type { Chart, Words } from "./chart.ts";
import { OPENINGS, ROOMS, SENSOR } from "./images.ts";
import type { Opening, Room } from "./images.ts";
import { screen } from "./lcd.ts";
import type { Reading } from "./lcd.ts";
import { DAY, MINUTE, duration, openingOf, points, roomOf, trend, value } from "./state.ts";
import type { Entity, Point } from "./state.ts";
import { STYLE } from "./style.ts";

interface Config {
  type?: string;
  /** Des mesures (sensor), ou un seul capteur d'ouverture ou de mouvement (binary_sensor). */
  entities: string[];
  name?: string;
  scene?: Room | Opening;
  battery?: string;
  /** L'historique est ouvert au chargement. */
  expanded?: boolean;
  animation?: boolean;
}
interface Hass {
  language: string;
  states: Record<string, Entity | undefined>;
  themes?: { darkMode?: boolean };
  areas?: Record<string, { name: string } | undefined>;
  entities?: Record<string, { area_id?: string | null; device_id?: string | null; display_precision?: number } | undefined>;
  devices?: Record<string, { area_id?: string | null } | undefined>;
  callWS<T>(message: object): Promise<T>;
}

const fr = {
  measures: "%s mesures", measure: "1 mesure", gone: "Indisponible", missing: "Entité introuvable", since: "depuis %s", now: "à l'instant", stable: "Stable", hour: "%s en 1 h",
  battery: "Pile %s %", low: "Pile faible, %s %", weak: "pile faible", details: "Détails", history: "Historique", day24: "24 h", week: "7 jours", empty: "Pas encore d'historique", failed: "Historique indisponible",
  labels: { temperature: "Température", humidity: "Humidité", moisture: "Humidité du sol", co2: "CO₂", voc: "COV", pressure: "Pression", light: "Luminosité", dust: "Particules" },
  scenes: { living: "Salon", bedroom: "Chambre", kitchen: "Cuisine", bathroom: "Salle de bain", door: "Porte", window: "Fenêtre", motion: "Mouvement" },
  opening: { on: "Ouverte", off: "Fermée", one: "ouverture", many: "ouvertures", none: "Aucune ouverture", title: "Ouvertures" },
  motion: { on: "Détecté", off: "Calme", one: "passage", many: "passages", none: "Aucun passage", title: "Passages" },
  chart: { total: "%1, %2 au total", week: "% en 7 jours", today: "auj.", between: "De %1 à %2", day: "j" },
};
const en: typeof fr = {
  measures: "%s measurements", measure: "1 measurement", gone: "Unavailable", missing: "Entity not found", since: "for %s", now: "just now", stable: "Steady", hour: "%s in 1 h",
  battery: "Battery %s%", low: "Low battery, %s%", weak: "low battery", details: "Details", history: "History", day24: "24 h", week: "7 days", empty: "No history yet", failed: "History unavailable",
  labels: { temperature: "Temperature", humidity: "Humidity", moisture: "Moisture", co2: "CO₂", voc: "VOC", pressure: "Pressure", light: "Illuminance", dust: "Particles" },
  scenes: { living: "Living room", bedroom: "Bedroom", kitchen: "Kitchen", bathroom: "Bathroom", door: "Door", window: "Window", motion: "Motion" },
  opening: { on: "Open", off: "Closed", one: "opening", many: "openings", none: "No opening", title: "Openings" },
  motion: { on: "Detected", off: "Clear", one: "detection", many: "detections", none: "No detection", title: "Detections" },
  chart: { total: "%1, %2 in total", week: "% in 7 days", today: "today", between: "From %1 to %2", day: "d" },
};
const words = (lang: string | undefined): typeof fr => (!lang || lang.startsWith("fr") ? fr : en);

const icon = (d: string): string => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const battery = (p: number): string => icon(`<rect x="3" y="8" width="16" height="9" rx="2"/><path d="M21.5 11v3"/><path d="M5.5 12.5h${(0.11 * p).toFixed(1)}" stroke-width="5" stroke-linecap="butt"/>`);
const UP = icon('<path d="M5 17 17 6M9 6h8v8"/>');
const DOWN = icon('<path d="M5 7l12 11M9 18h8v-8"/>');
const FLAT = icon('<path d="M4 12h15M14 7l5 5-5 5"/>');
const CLOCK = icon('<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>');

type Hue = keyof (typeof fr)["labels"];
const ICONS: Record<Hue | "other", string> = {
  temperature: icon('<path d="M14 13.5V6a2 2 0 0 0-4 0v7.5a4 4 0 1 0 4 0zM12 9v7"/>'),
  humidity: icon('<path d="M12 4c3.5 4.2 5.5 7 5.5 9.8a5.5 5.5 0 0 1-11 0C6.5 11 8.5 8.2 12 4z"/>'),
  moisture: icon('<path d="M12 4c3.5 4.2 5.5 7 5.5 9.8a5.5 5.5 0 0 1-11 0C6.5 11 8.5 8.2 12 4z"/>'),
  co2: icon('<path d="M4 9h10a2.5 2.5 0 1 0-2.5-2.5M4 13h14a2.5 2.5 0 1 1-2.5 2.5M4 17h7"/>'),
  voc: icon('<path d="M5.5 18.5C4 10 9 5 19 5c0 10-5 15-12 13M5 20c2-5 5-8 9-10"/>'),
  pressure: icon('<circle cx="12" cy="12" r="8"/><path d="m12 12 3.5-3.5M7.5 12h.01M12 7.5h.01M16.5 12h.01"/>'),
  light: icon('<circle cx="12" cy="12" r="3.5"/><path d="M12 4v1.5M12 18.5V20M4 12h1.5M18.5 12H20M6.3 6.3l1.1 1.1M16.6 16.6l1.1 1.1M6.3 17.7l1.1-1.1M16.6 7.4l1.1-1.1"/>'),
  dust: icon('<circle cx="8" cy="8" r="2"/><circle cx="16" cy="10" r="1.5"/><circle cx="10" cy="15.5" r="1.5"/><circle cx="16.5" cy="16" r="2"/>'),
  other: icon('<path d="M4 17a8 8 0 1 1 16 0M12 17l3.5-5"/>'),
};
/** Par device_class : mesure, décimales, marge du graphique et écart en dessous duquel elle est dite stable. */
const KINDS: Record<string, { hue: Hue; digits: number; margin: number; still: number }> = {
  temperature: { hue: "temperature", digits: 1, margin: 0.5, still: 0.3 },
  humidity: { hue: "humidity", digits: 0, margin: 3, still: 2 },
  moisture: { hue: "moisture", digits: 0, margin: 3, still: 2 },
  carbon_dioxide: { hue: "co2", digits: 0, margin: 40, still: 40 },
  volatile_organic_compounds: { hue: "voc", digits: 0, margin: 20, still: 15 },
  volatile_organic_compounds_parts: { hue: "voc", digits: 0, margin: 20, still: 15 },
  pressure: { hue: "pressure", digits: 0, margin: 2, still: 1 },
  atmospheric_pressure: { hue: "pressure", digits: 0, margin: 2, still: 1 },
  illuminance: { hue: "light", digits: 0, margin: 20, still: 15 },
  pm1: { hue: "dust", digits: 0, margin: 2, still: 2 },
  pm25: { hue: "dust", digits: 0, margin: 2, still: 2 },
  pm10: { hue: "dust", digits: 0, margin: 2, still: 2 },
};

/** Place l'écran (360 x 200) sur le capteur dessiné : matrice donnée par tools/scenes/render.mjs. */
const SCREEN = "0.7451 0.0593 0 0.8115 965.75 126.73";
/** Au-delà, l'historique affiché est redemandé à Home Assistant. */
const STALE = 5 * MINUTE;
const LOW = 15;

const HTML = `<style>${STYLE}</style><ha-card>
<div class="band"><div class="scene"></div><button class="open"><span class="txt"><span class="l1"><span class="name"></span><span class="chip"></span></span><span class="sub"></span></span><span class="chev">${icon('<path d="m6 9.5 6 6 6-6"/>')}</span></button><div class="badge"><span><img alt=""></span></div></div>
<div class="fold"><div class="clip"><div class="body"><div class="tiles"></div><div class="foot"><div class="trend"></div><div class="battery"></div></div>
<div><div class="head"><button class="title"></button><div class="seg"><button data-days="1"></button><button data-days="7"></button></div></div><div class="plot"><svg role="img"></svg><div class="tip" hidden></div></div><div class="sum"></div></div>
</div></div></div></ha-card>`;

interface Measure extends Reading {
  id: string;
  hue: Hue | "other";
  label: string;
  margin: number;
  still: number;
  gone: boolean;
}
interface Past {
  asked: number;
  points?: Point[];
  failed?: boolean;
}

const isBinary = (id: string): boolean => id.startsWith("binary_sensor.");

class FlexfrSensorCard extends HTMLElement {
  private config?: Config;
  private _hass?: Hass;
  private expanded = false;
  private selected = 0;
  private days = 1;
  private readonly past = new Map<string, Past>();
  private shown?: Chart;
  private scene = "";
  private clock?: number;
  private readonly resize = new ResizeObserver(() => this.chart());

  constructor() {
    super();
    this.attachShadow({ mode: "open" }).innerHTML = HTML;
    this.one(".open").addEventListener("click", () => {
      this.expanded = !this.expanded;
      this.draw();
    });
    this.one(".tiles").addEventListener("click", (e) => {
      const i = (e.target as Element).closest<HTMLElement>("button")?.dataset.i;
      if (i === undefined) return;
      this.selected = +i;
      this.draw();
    });
    this.one(".seg").addEventListener("click", (e) => {
      const days = (e.target as Element).closest<HTMLElement>("button")?.dataset.days;
      if (!days) return;
      this.days = +days;
      this.draw();
    });
    this.one(".title").addEventListener("click", () => this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: this.entity } })));
    const plot = this.one(".plot");
    const follow = (e: PointerEvent): void => this.point(e.clientX - plot.getBoundingClientRect().left);
    plot.addEventListener("pointermove", follow);
    plot.addEventListener("pointerdown", follow);
    for (const end of ["pointerleave", "pointercancel"]) plot.addEventListener(end, () => this.unpoint());
  }

  setConfig(config: Config): void {
    const ids = config?.entities;
    if (!Array.isArray(ids) || !ids.length || !ids.every((id) => typeof id === "string" && /^(binary_)?sensor\./.test(id))) throw new Error("entities : indiquez au moins un capteur, par exemple sensor.salon_temperature");
    if (ids.some(isBinary) && ids.length > 1) throw new Error("entities : une porte, une fenêtre ou un détecteur de mouvement va seul dans sa carte");
    const scenes = Object.keys(isBinary(ids[0]!) ? OPENINGS : ROOMS);
    if (config.scene !== undefined && !scenes.includes(config.scene)) throw new Error(`scene : choisissez parmi ${scenes.join(", ")}`);
    if (config.battery !== undefined && typeof config.battery !== "string") throw new Error("battery : indiquez un capteur, par exemple sensor.salon_pile");
    if (config.expanded !== this.config?.expanded) this.expanded = config.expanded === true;
    if (this.selected >= ids.length) this.selected = 0;
    this.config = config;
    this.toggleAttribute("still", config.animation === false);
    this.draw();
  }

  set hass(hass: Hass) {
    const old = this._hass;
    this._hass = hass;
    const c = this.config;
    if (!c) return;
    // Chaque nouvelle valeur complète l'historique déjà chargé.
    for (const id of c.entities) {
      const e = hass.states[id];
      if (!e || !old || old.states[id] === e) continue;
      for (const days of [1, 7]) {
        const past = this.past.get(`${id}|${days}`);
        // Carte repliée : l'historique sera redemandé, inutile de le laisser grossir.
        if (past && Date.now() - past.asked < 2 * STALE) past.points?.push({ t: Date.parse(e.last_updated), v: value(e.state) });
      }
    }
    const seen = [...c.entities, c.battery, "sun.sun"];
    if (!old || old.language !== hass.language || old.themes !== hass.themes || old.areas !== hass.areas || old.entities !== hass.entities || seen.some((id) => id && old.states[id] !== hass.states[id])) this.draw();
  }

  connectedCallback(): void {
    this.resize.observe(this.one(".plot"));
    // Fait avancer les durées et l'historique même si aucun état ne change.
    this.clock = window.setInterval(() => this.draw(), MINUTE);
    this.draw();
  }

  disconnectedCallback(): void {
    this.resize.disconnect();
    clearInterval(this.clock);
    this.past.clear();
  }

  getCardSize(): number {
    return this.expanded ? 7 : 2;
  }

  getGridOptions(): object {
    return { columns: 12, min_columns: 6, rows: "auto" };
  }

  static getStubConfig(hass: Hass): Partial<Config> {
    const find = (c: string): string[] => Object.keys(hass.states).filter((id) => id.startsWith("sensor.") && hass.states[id]?.attributes.device_class === c).slice(0, 1);
    const ids = [...find("temperature"), ...find("humidity")];
    return { entities: ids.length ? ids : ["sensor.salon_temperature"] };
  }

  static getConfigForm(): object {
    const t = words(document.querySelector<HTMLElement & { hass?: Hass }>("home-assistant")?.hass?.language);
    const labels: Record<string, string> =
      t === fr
        ? { entities: "Capteurs", name: "Nom affiché", scene: "Décor", battery: "Pile", expanded: "Historique ouvert au départ", animation: "Animations" }
        : { entities: "Sensors", name: "Name", scene: "Scene", battery: "Battery", expanded: "History open at start", animation: "Animations" };
    const help =
      t === fr
        ? { entities: "Plusieurs mesures d'un même capteur, ou une seule porte, fenêtre ou détection de mouvement.", scene: "Vide : choisi d'après la pièce ou le type de capteur." }
        : { entities: "Several measurements of one sensor, or a single door, window or motion sensor.", scene: "Empty: chosen from the area or the sensor type." };
    return {
      schema: [
        { name: "entities", required: true, selector: { entity: { multiple: true, filter: [{ domain: "sensor" }, { domain: "binary_sensor" }] } } },
        { name: "name", selector: { text: {} } },
        { name: "scene", selector: { select: { mode: "dropdown", options: Object.entries(t.scenes).map(([v, label]) => ({ value: v, label })) } } },
        { name: "battery", selector: { entity: { domain: "sensor", device_class: "battery" } } },
        { name: "expanded", default: false, selector: { boolean: {} } },
        { name: "animation", default: true, selector: { boolean: {} } },
      ],
      computeLabel: (s: { name: string }) => labels[s.name],
      computeHelper: (s: { name: string }) => (help as Record<string, string>)[s.name],
    };
  }

  private one<T extends Element = HTMLElement>(q: string): T {
    return this.shadowRoot!.querySelector<T>(q)!;
  }

  private get entity(): string {
    return this.config!.entities[this.selected]!;
  }

  private area(id: string): string | undefined {
    const h = this._hass!;
    const entry = h.entities?.[id];
    return h.areas?.[entry?.area_id ?? h.devices?.[entry?.device_id ?? ""]?.area_id ?? ""]?.name;
  }

  private measure(id: string): Measure {
    const h = this._hass!;
    const e = h.states[id];
    const kind = KINDS[e?.attributes.device_class ?? ""];
    const v = value(e?.state);
    const digits = h.entities?.[id]?.display_precision ?? kind?.digits ?? Math.min(2, e?.state.split(".")[1]?.length ?? 0);
    const scale = Math.abs(v ?? 0);
    return {
      id, value: v, digits,
      unit: e?.attributes.unit_of_measurement ?? "",
      voc: kind?.hue === "voc",
      hue: kind?.hue ?? "other",
      label: kind ? words(h.language).labels[kind.hue] : (e?.attributes.friendly_name ?? id),
      margin: kind?.margin ?? (scale * 0.02 || 1),
      still: kind?.still ?? scale * 0.02,
      gone: !e || e.state === "unavailable",
    };
  }

  private draw(): void {
    const { config: c, _hass: h } = this;
    if (!c || !h) return;
    const t = words(h.language);
    const first = c.entities[0]!;
    const e = h.states[first];
    const binary = isBinary(first);
    const area = this.area(first);
    const measures = binary ? [] : c.entities.map((id) => this.measure(id));
    const state = value(e?.state);
    const active = binary && state === 1;
    const gone = binary ? state === null : measures.every((m) => m.gone);
    const night = h.states["sun.sun"]?.state === "below_horizon";
    const scene = c.scene ?? (binary ? openingOf(e?.attributes.device_class) : roomOf(area));
    this.dress(scene, binary);
    this.style.colorScheme = h.themes?.darkMode ? "dark" : "light";
    const card = this.one("ha-card");
    for (const [k, x] of Object.entries({ active, gone, numeric: !binary, exp: this.expanded })) card.classList.toggle(k, x);
    this.one(".band").classList.toggle("dark", night);

    // Bandeau
    const ago = Date.now() - Date.parse(e?.last_changed ?? "");
    const since = !Number.isFinite(ago) ? "" : ago < MINUTE ? t.now : t.since.replace("%s", duration(ago, t.chart.day));
    const charge = c.battery ? value(h.states[c.battery]?.state) : null;
    const low = charge !== null && charge <= LOW;
    const kind = scene === "motion" ? t.motion : t.opening;
    const word = !e ? t.missing : gone ? t.gone : active ? kind.on : kind.off;
    const name = c.name || (binary ? undefined : area) || e?.attributes.friendly_name || first;
    this.one(".name").textContent = name;
    this.one(".chip").hidden = !binary;
    this.one(".chip").textContent = word;
    this.one(".badge").hidden = !binary;
    const where = binary && area !== name ? area : undefined;
    const info = gone ? (binary ? undefined : word) : binary ? since : measures.length > 1 ? t.measures.replace("%s", String(measures.length)) : t.measure;
    const sub = this.one(".sub");
    sub.innerHTML = low ? battery(charge) : "";
    if (low) {
      sub.append(t.weak);
      if (where) sub.prepend(`${where} ·`);
    } else sub.append([where, info].filter(Boolean).join(" · "));
    this.one(".open").setAttribute("aria-expanded", String(this.expanded));
    const current = measures[this.selected];
    if (current) {
      const voc = measures.find((m) => m.voc);
      this.one(".lcd g").innerHTML = `<rect class="light-on" width="360" height="200" rx="3"/>${screen(current, measures.find((m) => m !== current && m !== voc), voc)}`;
      this.one(".open").setAttribute("aria-label", `${name} : ${measures.map((m) => `${m.label} ${this.format(m, m.value, true)}`).join(", ")}`);
    } else this.one(".open").removeAttribute("aria-label");

    // Partie dépliée
    this.one(".body").dataset.hue = current?.hue ?? "opening";
    this.one(".tiles").hidden = binary;
    this.tiles(measures);
    const pile = this.one(".battery");
    pile.hidden = charge === null;
    pile.classList.toggle("low", low);
    pile.innerHTML = `${battery(charge ?? 0)}<span></span>`;
    pile.lastElementChild!.textContent = (low ? t.low : t.battery).replace("%s", Math.round(charge ?? 0).toLocaleString(h.language));
    this.one(".title").textContent = current?.label ?? kind.title;
    this.one(".title").title = t.details;
    this.one(".seg").ariaLabel = t.history;
    for (const b of this.shadowRoot!.querySelectorAll<HTMLElement>(".seg button")) {
      b.textContent = b.dataset.days === "1" ? t.day24 : t.week;
      b.ariaPressed = String(+b.dataset.days! === this.days);
    }
    const line = this.one(".trend");
    const text = (svg: string, s: string): void => {
      line.innerHTML = `${svg}<span></span>`;
      line.lastElementChild!.textContent = s;
    };
    line.hidden = binary ? !since || gone : true;
    if (binary) text(CLOCK, since.charAt(0).toUpperCase() + since.slice(1));
    else if (current?.value != null) {
      const past = this.past.get(`${current.id}|1`)?.points;
      const d = past && trend(past, current.value, Date.now());
      if (d !== undefined) {
        line.hidden = false;
        if (Math.abs(d) < current.still) text(FLAT, t.stable);
        else text(d > 0 ? UP : DOWN, t.hour.replace("%s", `${d > 0 ? "+" : "−"}${this.format(current, Math.abs(d), true)}`));
      }
    }
    if (this.expanded) this.load();
    this.chart();
  }

  /** Pose les images du décor, seulement quand il change. */
  private dress(scene: string, binary: boolean): void {
    if (this.scene === scene) return;
    this.scene = scene;
    const card = this.one("ha-card");
    card.classList.remove(...Object.keys(ROOMS), ...Object.keys(OPENINGS), "leaf");
    card.classList.add(scene);
    card.classList.toggle("leaf", scene === "door" || scene === "window");
    const img = (src: string, kind: string): string => `<img class="${kind}" src="${src}" alt="">`;
    const box = this.one(".scene");
    if (binary) {
      const o = OPENINGS[scene as Opening];
      box.innerHTML = img(o.day, "day") + img(o.night, "night") + (scene === "motion" ? '<div class="wave"><i></i><i></i><i></i></div>' : "");
      this.one<HTMLImageElement>(".badge img").src = o.badge;
    } else {
      const r = ROOMS[scene as Room];
      box.innerHTML = `${img(r.day, "day")}${img(SENSOR.day, "day")}${img(r.night, "night")}${img(SENSOR.night, "night")}<svg class="lcd" viewBox="0 0 1500 370" aria-hidden="true"><g transform="matrix(${SCREEN})"></g></svg>`;
    }
  }

  /** Les boutons ne sont refaits que si la liste change, pour garder le focus. */
  private tiles(measures: Measure[]): void {
    const box = this.one(".tiles");
    const key = JSON.stringify(measures.map((m) => [m.id, m.hue, m.label]));
    if (box.dataset.key !== key) {
      box.dataset.key = key;
      box.replaceChildren(
        ...measures.map((m, i) => {
          const b = document.createElement("button");
          b.innerHTML = `<span class="label">${ICONS[m.hue]}<span></span></span><b></b>`;
          b.dataset.i = String(i);
          b.dataset.hue = m.hue === "moisture" ? "humidity" : m.hue;
          b.querySelector(".label span")!.textContent = m.label;
          return b;
        }),
      );
    }
    measures.forEach((m, i) => {
      const b = box.children[i] as HTMLElement;
      b.ariaPressed = String(i === this.selected);
      b.querySelector("b")!.replaceChildren(this.format(m, m.value, false), Object.assign(document.createElement("small"), { textContent: m.value === null ? "" : m.unit }));
    });
  }

  private format(m: Measure, v: number | null, unit: boolean): string {
    if (v === null) return "–";
    const s = v.toLocaleString(this._hass!.language, { minimumFractionDigits: m.digits, maximumFractionDigits: m.digits }).replace("-", "−");
    return unit && m.unit ? `${s} ${m.unit}` : s;
  }

  private load(): void {
    const h = this._hass!;
    const id = this.entity;
    // La tendance sur une heure vient toujours de l'historique de 24 h.
    for (const days of new Set([1, this.days])) {
      const key = `${id}|${days}`;
      const known = this.past.get(key);
      const now = Date.now();
      if (known && now - known.asked < STALE) continue;
      const past: Past = { ...known, asked: now };
      this.past.set(key, past);
      h.callWS<Record<string, { s: string; lu: number }[]>>({
        type: "history/history_during_period",
        start_time: new Date(now - days * DAY).toISOString(),
        entity_ids: [id],
        minimal_response: true,
        no_attributes: true,
        significant_changes_only: false,
      }).then(
        (r) => {
          past.points = points(r[id]);
          past.failed = false;
        },
        () => (past.failed = true),
      ).then(() => this.isConnected && this.draw());
    }
  }

  private chart(): void {
    const { config: c, _hass: h } = this;
    const plot = this.one(".plot");
    const width = plot.clientWidth;
    if (!c || !h || !width || !this.expanded) return;
    const t = words(h.language);
    const past = this.past.get(`${this.entity}|${this.days}`);
    const now = Date.now();
    const binary = isBinary(this.entity);
    const w: Words = { ...t.chart, ...(this.scene === "motion" ? t.motion : t.opening) };
    const frame = { width, now, days: this.days, lang: h.language };
    let chart: Chart | undefined;
    if (past?.points) {
      const all = [...past.points, { t: now, v: value(h.states[this.entity]?.state) }];
      const m = this.measure(this.entity);
      const short = m.unit === "%" ? " %" : m.unit.startsWith("°") ? "°" : "";
      chart = binary ? timeline(all, frame, w) : curve(all, frame, m.margin, (v, full) => (full ? this.format(m, v, true) : this.format(m, v, false) + short), w);
    }
    this.shown = chart;
    plot.classList.toggle("rail-only", binary && this.days === 1);
    plot.classList.toggle("week", binary && this.days > 1);
    const svg = this.one<SVGSVGElement>(".plot svg");
    svg.innerHTML = chart?.svg ?? "";
    svg.ariaLabel = chart?.summary ?? "";
    this.one(".sum").textContent = chart ? (binary ? chart.summary : "") : past?.failed ? t.failed : past?.points ? t.empty : "";
    this.unpoint();
  }

  private point(px: number): void {
    const plot = this.one(".plot");
    const at = this.shown?.at?.(Math.max(0, Math.min(plot.clientWidth, px)));
    if (!at) return;
    const cursor = this.one<SVGGElement>(".cursor");
    cursor.setAttribute("opacity", "1");
    cursor.setAttribute("transform", `translate(${at.x} 0)`);
    if (at.y !== undefined) cursor.querySelector("circle")?.setAttribute("cy", String(at.y));
    const tip = this.one(".tip");
    tip.hidden = false;
    tip.textContent = at.text;
    tip.style.left = `${Math.max(0, Math.min(plot.clientWidth - tip.offsetWidth, at.x - tip.offsetWidth / 2))}px`;
  }

  private unpoint(): void {
    this.one(".tip").hidden = true;
    this.shadowRoot!.querySelector(".cursor")?.setAttribute("opacity", "0");
  }
}

const NAME = "flexfr-sensor-card";
if (!customElements.get(NAME)) {
  customElements.define(NAME, FlexfrSensorCard);
  const w = window as Window & { customCards?: object[] };
  (w.customCards ??= []).push({
    type: NAME,
    name: "Flexfr Sensor Card",
    description: "Un capteur en 3D, ses mesures sur son écran et leur historique.",
    preview: true,
    documentationURL: "https://github.com/FR-FVAUTIER/ha-flexfr-sensor-card",
  });
}
