/*
 * Messkonzept 8 Heat Pump Card for Home Assistant
 *
 * The heat pump at a glance: what it is doing right now (heating, hot water,
 * pause), its temperatures, and per day, month or year how much electricity it
 * used, how much of that was your own PV power, when it ran and how often.
 *
 * In a two-meter cascade (German "Messkonzept 8") the heat pump sits between
 * the two meters and gets PV surplus before it reaches the grid. The card
 * works for any heat pump with an electricity meter: "own power" is optional.
 *
 * License: MIT
 */

const VERSION = "2026.12.03";

const PERIODS = ["day", "month", "year"];
const REFRESH_MS = 5 * 60 * 1000;
const NEUTRAL = "#8a8a8a";

const DEFAULTS = {
  title: "",
  period: "day",
  currency: "",
  kilo_threshold: 1000,
  min_power: 100,
  show_period: true,
  show_chart: true,
  show_timeline: true,
  show_stats: true,
  energy: {},
  temps: [],
  flags: [],
  heater_runtime: [],
  colors: {
    heating: "#a45fd6",
    dhw: "#ef6c5a",
    boost: "#ff9800",
    grid: "#488fc2",
    own: "#ff9800",
  },
};

/* Texte: Deutsch, sonst Englisch */
const I18N = {
  de: {
    day: "Tag", month: "Monat", year: "Jahr", today: "Heute", yesterday: "Gestern",
    now: "Gerade", heating: "Heizen", dhw: "Warmwasser", idle: "Pause", running: "Läuft",
    modulation: "Modulation", outdoor: "außen", target: "Soll", cop: "Leistungszahl",
    boost: "PV-Überschuss", consumption: "Verbrauch", own_share: "davon {p} eigener Strom",
    grid: "Netz", own: "Eigener Strom", cost: "Kosten", saved: "erspart",
    runtime: "Verdichter lief", starts: "Starts", heater: "Heizstab", per_start: "je Start",
    hours: "h", minutes: "min", timeline: "Verlauf", since: "Der Stromzähler hat erst seit {d} Statistik.", loading: "Lade Statistik …", no_data: "Keine Daten für diesen Zeitraum",
    prev: "Zurück", next: "Weiter", config_missing: "Konfiguration fehlt",
    description: "Die Wärmepumpe auf einen Blick: was sie gerade tut, ihre Temperaturen und je Tag, Monat oder Jahr Verbrauch, Anteil eigenen Stroms, Laufzeit und Starts.",
    labels: {
      title: "Überschrift (optional)",
      period: "Zeitraum beim Öffnen",
      power: "Elektrische Leistung (W oder kW)",
      compressor: "Verdichter läuft (an/aus)",
      modulation: "Modulation des Verdichters (%)",
      outdoor: "Außentemperatur",
      cop: "Leistungszahl (COP)",
      dhw_active: "Warmwasser wird geladen (an/aus)",
      boost: "Überschuss-Steuerung greift ein (an/aus)",
      boost_name: "Bezeichnung dafür (Vorgabe: PV-Überschuss)",
      grid: "Strom aus dem Netz, Zählerstand (kWh)",
      own: "Eigener Strom, Zählerstand (kWh, optional)",
      price_entity: "Strompreis: Sensor oder Helfer",
      price: "Strompreis als feste Zahl (je kWh, z. B. 0,2315)",
      starts: "Verdichterstarts (Zähler)",
      runtime: "Betriebsstunden des Verdichters (Zähler, h)",
      heater_runtime: "Betriebsstunden Heizstab (Zähler, h; mehrere Stufen möglich)",
      show_period: "Verbrauch je Zeitraum zeigen",
      show_chart: "Balken zeigen",
      show_timeline: "Tagesverlauf zeigen",
      show_stats: "Kennzahlen zeigen",
      min_power: "Darunter gilt die Wärmepumpe als aus, wenn kein Verdichter-Sensor da ist (W)",
      kilo_threshold: "Ab wie viel Watt in kW anzeigen",
      currency: "Währung (leer = wie in Home Assistant)",
      name: "Bezeichnung",
      entity: "Sensor",
      target: "Sollwert: Sensor oder Helfer (optional)",
      icon: "Symbol",
    },
    sec_now: "Betrieb",
    sec_dhw: "Warmwasser und Überschuss",
    sec_energy: "Stromverbrauch",
    sec_price: "Strompreis",
    sec_counters: "Zähler",
    sec_display: "Darstellung",
    temps_head: "Temperaturen",
    temps_hint: "Je Temperatur ein Eintrag, etwa Vorlauf, Rücklauf, Puffer, Warmwasser. Mit Sollwert erscheint er daneben.",
    temps_add: "Temperatur hinzufügen",
    flags_head: "Anzeigen",
    flags_hint: "Kleine Marken, die leuchten, wenn etwas an ist: Zirkulation, Heizstab, Abtauen …",
    flags_add: "Anzeige hinzufügen",
    remove: "Entfernen",
  },
  en: {
    day: "Day", month: "Month", year: "Year", today: "Today", yesterday: "Yesterday",
    now: "Right now", heating: "Heating", dhw: "Hot water", idle: "Pause", running: "Running",
    modulation: "Modulation", outdoor: "outside", target: "Target", cop: "COP",
    boost: "PV surplus", consumption: "Consumption", own_share: "{p} of it own power",
    grid: "Grid", own: "Own power", cost: "Costs", saved: "saved",
    runtime: "Compressor ran", starts: "Starts", heater: "Heating rod", per_start: "per start",
    hours: "h", minutes: "min", timeline: "Timeline", since: "The electricity meter only has statistics since {d}.", loading: "Loading statistics …", no_data: "No data for this period",
    prev: "Back", next: "Forward", config_missing: "Configuration missing",
    description: "The heat pump at a glance: what it is doing right now, its temperatures and, per day, month or year, consumption, share of own power, runtime and starts.",
    labels: {
      title: "Title (optional)",
      period: "Period when opened",
      power: "Electrical power (W or kW)",
      compressor: "Compressor running (on/off)",
      modulation: "Compressor modulation (%)",
      outdoor: "Outside temperature",
      cop: "Coefficient of performance (COP)",
      dhw_active: "Hot water is being charged (on/off)",
      boost: "Surplus control is active (on/off)",
      boost_name: "Name for it (default: PV surplus)",
      grid: "Power from the grid, meter reading (kWh)",
      own: "Own power, meter reading (kWh, optional)",
      price_entity: "Electricity price: sensor or helper",
      price: "Electricity price as a fixed number (per kWh, e.g. 0.2315)",
      starts: "Compressor starts (counter)",
      runtime: "Compressor operating hours (counter, h)",
      heater_runtime: "Heating rod operating hours (counter, h; several stages possible)",
      show_period: "Show consumption per period",
      show_chart: "Show bars",
      show_timeline: "Show daily timeline",
      show_stats: "Show key figures",
      min_power: "Below this the heat pump counts as off if there is no compressor sensor (W)",
      kilo_threshold: "Show kW from this many watts",
      currency: "Currency (empty = as in Home Assistant)",
      name: "Name",
      entity: "Sensor",
      target: "Target: sensor or helper (optional)",
      icon: "Icon",
    },
    sec_now: "Operation",
    sec_dhw: "Hot water and surplus",
    sec_energy: "Electricity consumption",
    sec_price: "Electricity price",
    sec_counters: "Counters",
    sec_display: "Appearance",
    temps_head: "Temperatures",
    temps_hint: "One entry per temperature, such as flow, return, buffer, hot water. With a target it is shown next to it.",
    temps_add: "Add temperature",
    flags_head: "Indicators",
    flags_hint: "Small badges that light up when something is on: circulation, heating rod, defrost …",
    flags_add: "Add indicator",
    remove: "Remove",
  },
};

function langOf(hass) {
  const lang = (hass && hass.locale && hass.locale.language) || document.documentElement.lang || navigator.language || "en";
  return String(lang).toLowerCase().startsWith("de") ? "de" : "en";
}

function merge(config, lang) {
  const c = { ...DEFAULTS, ...config };
  for (const key of ["energy", "colors"]) c[key] = { ...DEFAULTS[key], ...(config[key] || {}) };
  c.colors = hexColors(c.colors, DEFAULTS.colors);
  for (const key of ["temps", "flags"]) c[key] = (Array.isArray(config[key]) ? config[key] : []).filter((x) => x && typeof x === "object" && x.entity);
  c.flags = c.flags.map((f) => {
    const x = { ...f };
    if (!isHex(x.color)) delete x.color;
    return x;
  });
  c.heater_runtime = (Array.isArray(config.heater_runtime) ? config.heater_runtime : config.heater_runtime ? [config.heater_runtime] : []).filter(Boolean);
  for (const key of ["kilo_threshold", "min_power"]) {
    const n = Number(c[key]);
    c[key] = Number.isFinite(n) && n >= 0 ? n : DEFAULTS[key];
  }
  if (!PERIODS.includes(c.period)) c.period = DEFAULTS.period;
  c.tx = I18N[lang] || I18N.en;
  return c;
}

/* Farben landen in style-Attributen: nur Hex-Werte zulassen, sonst Standard */
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const isHex = (v) => typeof v === "string" && HEX.test(v);
function hexColors(colors, defaults) {
  const out = {};
  for (const [k, v] of Object.entries(colors || {})) {
    if (isHex(v)) out[k] = v;
    else if (defaults[k] !== undefined) out[k] = defaults[k];
  }
  return out;
}

function esc(text) {
  return String(text == null ? "" : text).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
}

function rangeStart(period, offset, now = new Date()) {
  if (period === "day") return new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
  if (period === "year") return new Date(now.getFullYear() + offset, 0, 1);
  return new Date(now.getFullYear(), now.getMonth() + offset, 1);
}

/* „an“ ist: on, eine Zahl über null oder ein sprechender Zustand wie heating */
function isOn(state) {
  if (state == null) return false;
  const s = String(state).toLowerCase();
  if (["on", "true", "heating", "active", "running", "open", "home"].includes(s)) return true;
  const n = parseFloat(s);
  return Number.isFinite(n) && n > 0;
}

const STYLE = `
  :host { display: block; }
  .wrap { padding: 12px 14px 12px; container-type: inline-size; color: var(--primary-text-color, #e1e1e1); }
  .title { font-size: 1.1rem; font-weight: 500; padding: 0 2px 10px; }
  .cols { display: grid; grid-template-columns: 1fr; gap: 4px 22px; }
  @container (min-width: 640px) { .cols.two { grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); align-items: start; } .cols.two .head { padding-top: 0; } }
  .kicker { font-size: 0.68rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; opacity: 0.9; }

  .live { border-radius: 16px; padding: 10px 14px 12px; border: 1px dashed color-mix(in srgb, var(--m) 40%, transparent);
          background: color-mix(in srgb, var(--m) 6%, transparent); transition: border-color 0.6s, background 0.6s; }
  .stat { display: flex; align-items: center; gap: 14px; padding: 8px 0 4px; cursor: pointer; }
  .ring { flex: none; width: 84px; height: 84px; border-radius: 50%; padding: 3px; box-sizing: border-box; background: var(--divider-color, rgba(255,255,255,0.14)); transition: background 0.6s; }
  .ring.on { background: var(--m); filter: drop-shadow(0 0 6px color-mix(in srgb, var(--m) 55%, transparent)); }
  .ring .in { width: 100%; height: 100%; border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
              background: color-mix(in srgb, var(--m) 9%, var(--card-background-color, #1c1c1c)); }
  .ring ha-icon { --mdc-icon-size: 26px; display: flex; color: var(--m); }
  .ring.on ha-icon { animation: mk8hp 2.4s ease-in-out infinite; }
  @keyframes mk8hp { 50% { opacity: 0.55; } }
  @media (prefers-reduced-motion: reduce) { .ring.on ha-icon { animation: none; } }
  .ring .v { font-size: 0.86rem; font-weight: 600; white-space: nowrap; font-variant-numeric: tabular-nums; line-height: 1.1; }
  .st { min-width: 0; flex: 1; }
  .st .mode { font-size: 1.35rem; font-weight: 600; line-height: 1.15; color: var(--m); }
  .st .sub { font-size: 0.82rem; color: var(--secondary-text-color, #9b9b9b); margin-top: 2px; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .chip { display: inline-flex; align-items: center; gap: 4px; padding: 2px 9px 2px 6px; border-radius: 999px; font-size: 0.74rem; cursor: pointer;
          color: var(--secondary-text-color, #9b9b9b); box-shadow: inset 0 0 0 1px var(--divider-color, rgba(255,255,255,0.14)); opacity: 0.6; transition: opacity 0.4s; }
  .chip ha-icon { --mdc-icon-size: 14px; display: flex; }
  .chip.on { opacity: 1; color: var(--c); background: color-mix(in srgb, var(--c) 14%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c) 60%, transparent); font-weight: 600; }

  .temps { display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 8px; margin-top: 10px; }
  .temp { border-radius: 12px; padding: 7px 10px 8px; background: var(--secondary-background-color, rgba(255,255,255,0.05)); cursor: pointer; min-width: 0; }
  .temp .n { display: flex; align-items: center; gap: 4px; font-size: 0.74rem; color: var(--secondary-text-color, #9b9b9b); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .temp .n ha-icon { --mdc-icon-size: 14px; display: flex; flex: none; }
  .temp .v { font-size: 1.15rem; font-weight: 600; font-variant-numeric: tabular-nums; line-height: 1.25; }
  .temp .t { font-size: 0.72rem; color: var(--secondary-text-color, #9b9b9b); }

  .head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; padding: 14px 2px 8px; }
  .head .kicker { margin-right: auto; }
  .seg { display: inline-flex; border-radius: 999px; padding: 2px; background: var(--secondary-background-color, rgba(255,255,255,0.06)); }
  .seg button, .nav button { font: inherit; border: 0; background: transparent; color: var(--secondary-text-color, #9b9b9b); cursor: pointer; }
  .seg button { padding: 4px 12px; border-radius: 999px; font-size: 0.82rem; }
  .seg button.on { background: var(--card-background-color, #1c1c1c); color: var(--primary-text-color, #e1e1e1); font-weight: 600;
                   box-shadow: 0 0 0 1px var(--divider-color, rgba(255,255,255,0.14)); }
  .nav { display: inline-flex; align-items: center; gap: 2px; font-size: 0.9rem; }
  .nav button { width: 28px; height: 28px; border-radius: 50%; font-size: 1.1rem; line-height: 1; }
  .nav button:hover:not(:disabled) { background: var(--secondary-background-color, rgba(255,255,255,0.06)); }
  .nav button:disabled { opacity: 0.25; cursor: default; }
  .nav .when { min-width: 7.5em; text-align: center; font-weight: 500; font-variant-numeric: tabular-nums; }

  .hero { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 10px; margin: 0 2px 8px; cursor: pointer; }
  .hero .big { font-size: 1.7rem; font-weight: 600; line-height: 1.1; font-variant-numeric: tabular-nums; }
  .hero .sub { color: var(--secondary-text-color, #9b9b9b); font-size: 0.85rem; }
  .split { display: flex; height: 8px; border-radius: 999px; overflow: hidden; gap: 2px; margin: 0 2px 6px; background: var(--divider-color, rgba(255,255,255,0.14)); }
  .split i { display: block; min-width: 0; transition: flex-grow 0.6s; }
  .legend { display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 0 2px 4px; font-size: 0.8rem; color: var(--secondary-text-color, #9b9b9b); }
  .legend span::before { content: ""; display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 5px; background: var(--dot); }
  .legend b { color: var(--primary-text-color, #e1e1e1); font-weight: 600; font-variant-numeric: tabular-nums; }

  .bars { display: flex; align-items: flex-end; gap: 2px; height: 86px; margin: 10px 2px 0; }
  .bars .b { flex: 1 1 0; min-width: 0; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; gap: 1px; }
  .bars .b i { display: block; border-radius: 2px 2px 0 0; min-height: 0; }
  .bars .b i + i { border-radius: 0; }
  .axis { display: flex; justify-content: space-between; margin: 3px 2px 0; font-size: 0.68rem; color: var(--secondary-text-color, #9b9b9b); font-variant-numeric: tabular-nums; }

  .tl { margin: 12px 2px 0; }
  .tl .lane { position: relative; height: 5px; border-radius: 3px; margin-bottom: 3px; }
  .tl .track { position: relative; height: 16px; border-radius: 5px; overflow: hidden; background: var(--secondary-background-color, rgba(255,255,255,0.06)); }
  .tl i { position: absolute; top: 0; bottom: 0; min-width: 1px; }
  .tl .lane i { border-radius: 3px; }
  .tl .nowline { position: absolute; top: -2px; bottom: -2px; width: 2px; margin-left: -1px; background: var(--primary-text-color, #e1e1e1); opacity: 0.6; border-radius: 2px; }

  .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)); gap: 8px; margin-top: 12px; }
  .tile { border-radius: 12px; padding: 7px 10px 8px; background: var(--secondary-background-color, rgba(255,255,255,0.05)); cursor: pointer; min-width: 0; }
  .tile .n { font-size: 0.74rem; color: var(--secondary-text-color, #9b9b9b); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tile .v { font-size: 1.1rem; font-weight: 600; font-variant-numeric: tabular-nums; line-height: 1.25; white-space: nowrap; }
  .tile .t { font-size: 0.72rem; color: var(--secondary-text-color, #9b9b9b); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .hint { margin: 2px 2px 0; font-size: 0.78rem; color: var(--secondary-text-color, #9b9b9b); }
  .msg { padding: 10px 4px; color: var(--secondary-text-color, #9b9b9b); font-size: 0.9rem; }
  .busy { opacity: 0.55; transition: opacity 0.2s; }
`;

class Messkonzept8HeatPumpCard extends HTMLElement {
  static getConfigElement() {
    return document.createElement("messkonzept8-heatpump-card-editor");
  }

  static getStubConfig() {
    return { power: "", compressor: "", energy: { grid: "" }, temps: [] };
  }

  setConfig(config) {
    this._lang = langOf(this._hass);
    if (!config || typeof config !== "object") throw new Error(I18N[this._lang].config_missing);
    this._raw = config;
    this._config = merge(config, this._lang);
    this._period = this._config.period;
    this._offset = 0;
    this._data = null;
    this._loadedKey = "";
    this._build();
    this._last = null;
    if (this._hass) {
      this._update();
      this._load();
    }
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (!this._config) return;
    const lang = langOf(hass);
    if (lang !== this._lang) {
      this._lang = lang;
      this._config = merge(this._raw, lang);
      this._build();
      this._last = null;
    }
    if (first || !this._data) this._load();
    const key = this._watched.map((id) => hass.states[id]);
    if (this._last && key.length === this._last.length && key.every((s, i) => s === this._last[i])) return;
    this._last = key;
    this._update();
  }

  connectedCallback() {
    if (this._timer) return;
    this._timer = setInterval(() => {
      if (this._offset === 0) this._load(true);
    }, REFRESH_MS);
    if (this._hass && this._config) this._load(true);
  }

  disconnectedCallback() {
    clearInterval(this._timer);
    this._timer = null;
  }

  getCardSize() {
    return 8;
  }

  getGridOptions() {
    return { columns: "full", min_columns: 6, rows: "auto" };
  }

  /* ---------- Aufbau (einmal je Konfiguration) ---------- */

  _build() {
    const c = this._config;
    const tx = c.tx;
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
    const chip = (entity, name, icon, color, key) =>
      `<span class="chip" data-chip="${key}" data-entity="${esc(entity)}" style="--c:${esc(color)}"><ha-icon icon="${esc(icon)}"></ha-icon>${esc(name)}</span>`;
    const chips = [];
    if (c.boost) chips.push(chip(c.boost, c.boost_name || tx.boost, "mdi:solar-power", c.colors.boost, "boost"));
    c.flags.forEach((f, i) => chips.push(chip(f.entity, f.name || f.entity, f.icon || "mdi:circle-medium", f.color || c.colors.heating, "f" + i)));

    this.shadowRoot.innerHTML = `
      <style>${STYLE}</style>
      <ha-card>
        <div class="wrap">
          ${c.title ? `<div class="title">${esc(c.title)}</div>` : ""}
          <div class="cols${c.show_period ? " two" : ""}">
            <div class="live" style="--m:${NEUTRAL}">
              <div class="kicker">${esc(tx.now)}</div>
              <div class="stat" data-entity="${esc(c.power || c.compressor || "")}">
                <div class="ring"><div class="in"><ha-icon icon="mdi:heat-pump"></ha-icon><span class="v" data-k="power"></span></div></div>
                <div class="st"><div class="mode" data-k="mode"></div><div class="sub" data-k="sub"></div>
                  ${chips.length ? `<div class="chips">${chips.join("")}</div>` : ""}</div>
              </div>
              ${c.temps.length ? `<div class="temps">${c.temps
                .map((t, i) => `<div class="temp" data-entity="${esc(t.entity)}"><div class="n"><ha-icon icon="${esc(t.icon || "mdi:thermometer")}"></ha-icon>${esc(t.name || t.entity)}</div><div class="v" data-temp="${i}">–</div><div class="t" data-tt="${i}"></div></div>`)
                .join("")}</div>` : ""}
            </div>
            ${c.show_period ? `<div class="period"></div>` : ""}
          </div>
        </div>
      </ha-card>`;

    this._bind(this.shadowRoot);
    const ids = [c.power, c.compressor, c.modulation, c.outdoor, c.cop, c.dhw_active, c.boost, c.price_entity];
    c.temps.forEach((t) => ids.push(t.entity, typeof t.target === "string" ? t.target : null));
    c.flags.forEach((f) => ids.push(f.entity));
    this._watched = ids.filter((id) => typeof id === "string" && id.includes("."));
    this._renderPeriod();
  }

  _bind(root) {
    root.querySelectorAll("[data-entity]").forEach((el) => {
      if (el._bound) return;
      el._bound = true;
      el.addEventListener("click", () => {
        const entityId = el.dataset.entity;
        if (!entityId) return;
        this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
      });
    });
  }

  /* ---------- Werte ---------- */

  _state(entity) {
    const st = entity && this._hass ? this._hass.states[entity] : null;
    return st ? st.state : null;
  }

  _num(entity) {
    const n = parseFloat(this._state(entity));
    return Number.isFinite(n) ? n : null;
  }

  _unit(entity, fallback) {
    const st = entity && this._hass ? this._hass.states[entity] : null;
    return (st && st.attributes && st.attributes.unit_of_measurement) || fallback;
  }

  _watts(entity) {
    const n = this._num(entity);
    if (n == null) return null;
    const unit = String(this._unit(entity, "W")).toLowerCase();
    return unit === "kw" ? n * 1000 : n;
  }

  /* Feste Zahl oder Wert eines Sensors/Helfers; Preise in Cent werden in die Hauptwährung umgerechnet */
  _price() {
    const c = this._config;
    const n = this._num(c.price_entity);
    if (n != null) return /^(ct|cent|c\/|¢|p\/|pence)/.test(String(this._unit(c.price_entity, "")).trim().toLowerCase()) ? n / 100 : n;
    const f = c.price === "" || c.price == null ? NaN : Number(c.price);
    return Number.isFinite(f) ? f : null;
  }

  _locale() {
    return (this._hass && this._hass.locale && this._hass.locale.language) || this._lang || "en";
  }

  _fmt(x, digits) {
    return new Intl.NumberFormat(this._locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(x);
  }

  _fmtW(w) {
    if (w == null) return "–";
    const a = Math.abs(w);
    return a >= this._config.kilo_threshold ? this._fmt(a / 1000, 1) + " kW" : this._fmt(Math.round(a), 0) + " W";
  }

  _money(x) {
    if (x == null || !Number.isFinite(x)) return "–";
    const currency = this._config.currency || (this._hass && this._hass.config && this._hass.config.currency) || "EUR";
    return new Intl.NumberFormat(this._locale(), { style: "currency", currency }).format(Math.abs(x) < 0.005 ? 0 : x);
  }

  _kwh(x) {
    if (x == null || !Number.isFinite(x)) return "–";
    return this._fmt(x, Math.abs(x) >= 1000 ? 0 : 1) + " kWh";
  }

  _dur(hours) {
    if (hours == null || !Number.isFinite(hours)) return "–";
    const tx = this._config.tx;
    if (hours < 1) return this._fmt(Math.round(hours * 60), 0) + " " + tx.minutes;
    return this._fmt(hours, hours >= 100 ? 0 : 1) + " " + tx.hours;
  }

  _q(sel) {
    return this.shadowRoot.querySelector(sel);
  }

  /* ---------- Gerade ---------- */

  _update() {
    const c = this._config;
    if (!this._hass || !this.shadowRoot) return;
    const tx = c.tx;
    const w = this._watts(c.power);
    const running = c.compressor ? isOn(this._state(c.compressor)) : w != null && w >= c.min_power;
    const dhw = c.dhw_active ? isOn(this._state(c.dhw_active)) : false;
    const mode = !running ? "idle" : dhw ? "dhw" : c.dhw_active ? "heating" : "running";
    const color = mode === "idle" ? NEUTRAL : mode === "dhw" ? c.colors.dhw : c.colors.heating;

    const live = this._q(".live");
    if (live) live.style.setProperty("--m", color);
    const ring = this._q(".ring");
    if (ring) ring.classList.toggle("on", running);
    const set = (k, text) => {
      const el = this._q(`[data-k="${k}"]`);
      if (el) el.textContent = text;
    };
    set("power", c.power ? this._fmtW(w) : "");
    set("mode", tx[mode]);
    const sub = [];
    const mod = this._num(c.modulation);
    if (running && mod != null) sub.push(`${tx.modulation} ${Math.round(mod)} %`);
    const out = this._num(c.outdoor);
    if (out != null) sub.push(`${tx.outdoor} ${this._fmt(out, 1)} ${this._unit(c.outdoor, "°C")}`);
    const cop = this._num(c.cop);
    if (cop != null) sub.push(`${tx.cop} ${this._fmt(cop, 1)}`);
    set("sub", sub.join(" · "));

    const lit = (key, on) => {
      const el = this._q(`[data-chip="${key}"]`);
      if (el) el.classList.toggle("on", on);
    };
    if (c.boost) lit("boost", isOn(this._state(c.boost)));
    c.flags.forEach((f, i) => lit("f" + i, isOn(this._state(f.entity))));

    c.temps.forEach((t, i) => {
      const v = this._num(t.entity);
      const unit = this._unit(t.entity, "°C");
      const el = this._q(`[data-temp="${i}"]`);
      if (el) el.textContent = v == null ? "–" : `${this._fmt(v, 1)} ${unit}`;
      const target = typeof t.target === "string" && t.target.includes(".") ? this._num(t.target) : t.target === "" || t.target == null ? null : Number(t.target);
      const tt = this._q(`[data-tt="${i}"]`);
      if (tt) tt.textContent = target != null && Number.isFinite(target) ? `${tx.target} ${this._fmt(target, target % 1 ? 1 : 0)} ${unit}` : "";
    });
  }

  /* ---------- Zeitraum: Langzeitstatistik und Verlauf ---------- */

  async _load(force) {
    const c = this._config;
    const hass = this._hass;
    if (!c.show_period || !hass || typeof hass.callWS !== "function") return;
    const key = this._period + ":" + this._offset;
    if (!force && key === this._loadedKey) return;
    this._loadedKey = key;
    const token = (this._token = (this._token || 0) + 1);
    const period = this._period;
    const offset = this._offset;
    this._busy = !force || !this._data;
    if (this._busy) this._renderPeriod();

    const start = rangeStart(period, offset);
    const end = rangeStart(period, offset + 1);
    const one = (id, units) =>
      id
        ? hass
            .callWS({ type: "recorder/statistic_during_period", statistic_id: id, calendar: { period, offset }, types: ["change"], ...(units ? { units } : {}) })
            .then((r) => (r && Number.isFinite(r.change) ? Math.max(0, r.change) : 0))
            .catch(() => null)
        : Promise.resolve(null);
    const kwh = { energy: "kWh" };
    const ids = [c.energy.grid, c.energy.own].filter(Boolean);
    const series =
      c.show_chart && ids.length
        ? hass
            .callWS({
              type: "recorder/statistics_during_period", start_time: start.toISOString(), end_time: end.toISOString(), statistic_ids: ids,
              period: period === "day" ? "hour" : period === "month" ? "day" : "month", types: ["change"], units: kwh,
            })
            .catch(() => null)
        : Promise.resolve(null);
    const histIds = [c.compressor, c.dhw_active, c.boost].filter(Boolean);
    const history =
      c.show_timeline && period === "day" && histIds.length
        ? hass
            .callWS({ type: "history/history_during_period", start_time: start.toISOString(), end_time: new Date(Math.min(end.getTime(), Date.now())).toISOString(), entity_ids: histIds, minimal_response: true, no_attributes: true })
            .catch(() => null)
        : Promise.resolve(null);

    /* Betriebsstunden und Starts sind Zähler, die nie zurückspringen: hier zählt der Unterschied der Zählerstände.
       Das übersteht auch einen Knick in der aufsummierten Statistik; nur wenn der Zähler wirklich zurückgesetzt wurde, zählen die Zunahmen. */
    const bucket = period === "day" ? "hour" : period === "month" ? "day" : "month";
    const before = period === "day" ? new Date(start.getTime() - 3600000) : period === "month" ? new Date(start.getFullYear(), start.getMonth(), start.getDate() - 1) : new Date(start.getFullYear(), start.getMonth() - 1, 1);
    const counter = (id) =>
      id
        ? hass
            .callWS({ type: "recorder/statistics_during_period", start_time: before.toISOString(), end_time: end.toISOString(), statistic_ids: [id], period: bucket, types: ["state", "change"] })
            .then((r) => {
              const rows = ((r && r[id]) || []).filter((x) => Number.isFinite(x.state));
              if (!rows.length) return 0;
              const earlier = rows.filter((x) => new Date(x.start).getTime() < start.getTime());
              const inside = rows.filter((x) => new Date(x.start).getTime() >= start.getTime());
              if (!inside.length) return 0;
              const diff = inside[inside.length - 1].state - (earlier.length ? earlier[earlier.length - 1].state : inside[0].state);
              return diff >= 0 ? diff : inside.reduce((a, x) => a + Math.max(0, x.change || 0), 0);
            })
            .catch(() => null)
        : Promise.resolve(null);

    const [grid, own, starts, runtime, heaters, bars, hist] = await Promise.all([
      one(c.energy.grid, kwh), one(c.energy.own, kwh), counter(c.starts), counter(c.runtime),
      Promise.all(c.heater_runtime.map((id) => counter(id))), series, history,
    ]);
    if (token !== this._token) return;
    this._data = { period, offset, start, end, grid, own, starts, runtime, heater: c.heater_runtime.length ? heaters.reduce((a, x) => a + (x || 0), 0) : null, bars, hist };
    this._busy = false;
    this._renderPeriod();
  }

  _when() {
    const tx = this._config.tx;
    const start = rangeStart(this._period, this._offset);
    if (this._period === "day") {
      if (this._offset === 0) return tx.today;
      if (this._offset === -1) return tx.yesterday;
      return new Intl.DateTimeFormat(this._locale(), { weekday: "short", day: "2-digit", month: "2-digit" }).format(start);
    }
    if (this._period === "year") return String(start.getFullYear());
    return new Intl.DateTimeFormat(this._locale(), { month: "long", year: "numeric" }).format(start);
  }

  /* Beginnt die Statistik des Stromzählers erst mitten im Zeitraum, steht das dabei */
  _since(d) {
    const rows = (d.bars && this._config.energy.grid && d.bars[this._config.energy.grid]) || [];
    if (!rows.length) return "";
    const first = new Date(rows[0].start);
    const second = d.period === "year" ? new Date(d.start.getFullYear(), d.start.getMonth() + 1, 1) : new Date(d.start.getFullYear(), d.start.getMonth(), d.start.getDate() + 1);
    if (d.period === "day" || first.getTime() < second.getTime()) return "";
    const when = new Intl.DateTimeFormat(this._locale(), d.period === "year" ? { month: "long", year: "numeric" } : { day: "2-digit", month: "2-digit" }).format(first);
    return `<div class="hint">${esc(this._config.tx.since.replace("{d}", when))}</div>`;
  }

  /* Balken: Netz und eigener Strom je Stunde, Tag oder Monat */
  _bars(d) {
    const c = this._config;
    if (!d.bars) return "";
    const slots = new Map();
    const add = (id, key) => {
      for (const row of d.bars[id] || []) {
        const t = new Date(row.start).getTime();
        const slot = slots.get(t) || { grid: 0, own: 0 };
        slot[key] += Math.max(0, row.change || 0);
        slots.set(t, slot);
      }
    };
    if (c.energy.grid) add(c.energy.grid, "grid");
    if (c.energy.own) add(c.energy.own, "own");
    const count = d.period === "day" ? 24 : d.period === "year" ? 12 : new Date(d.start.getFullYear(), d.start.getMonth() + 1, 0).getDate();
    const list = [];
    for (let i = 0; i < count; i++) {
      const t = d.period === "day" ? new Date(d.start.getFullYear(), d.start.getMonth(), d.start.getDate(), i) : d.period === "year" ? new Date(d.start.getFullYear(), i, 1) : new Date(d.start.getFullYear(), d.start.getMonth(), i + 1);
      list.push(slots.get(t.getTime()) || { grid: 0, own: 0 });
    }
    const max = Math.max(...list.map((s) => s.grid + s.own));
    if (!(max > 0)) return "";
    const axis = d.period === "day" ? ["0", "6", "12", "18", "24"] : d.period === "year" ? ["1", "4", "7", "10", "12"] : ["1", String(Math.round(count / 2)), String(count)];
    return `
      <div class="bars">${list
        .map((s) => `<div class="b" title="${esc(this._kwh(s.grid + s.own))}"><i style="height:${((s.own / max) * 100).toFixed(1)}%;background:${c.colors.own}"></i><i style="height:${((s.grid / max) * 100).toFixed(1)}%;background:${c.colors.grid}"></i></div>`)
        .join("")}</div>
      <div class="axis">${axis.map((a) => `<span>${a}</span>`).join("")}</div>`;
  }

  /* Tagesverlauf: wann der Verdichter lief (Heizen oder Warmwasser) und wann die Überschuss-Steuerung eingriff */
  _timeline(d) {
    const c = this._config;
    if (!d.hist || d.period !== "day") return "";
    const t0 = d.start.getTime();
    const t1 = d.end.getTime();
    const stop = Math.min(t1, Date.now());
    const spans = (id) => {
      const rows = (id && d.hist[id]) || [];
      const out = [];
      rows.forEach((row, i) => {
        if (!isOn(row.s)) return;
        const from = Math.max(t0, (row.lu || row.lc || 0) * 1000);
        const to = i + 1 < rows.length ? Math.min(stop, (rows[i + 1].lu || rows[i + 1].lc) * 1000) : stop;
        if (to > from) out.push([from, to]);
      });
      return out;
    };
    const seg = (list, color) => list.map(([a, b]) => `<i style="left:${(((a - t0) / (t1 - t0)) * 100).toFixed(2)}%;width:${(((b - a) / (t1 - t0)) * 100).toFixed(2)}%;background:${color}"></i>`).join("");
    const run = spans(c.compressor);
    const dhw = spans(c.dhw_active);
    const boost = spans(c.boost);
    /* Warmwasser nur dort einfärben, wo der Verdichter auch lief – sonst als eigene Spur, wenn es keinen Verdichter-Sensor gibt */
    const dhwRun = c.compressor ? dhw.flatMap(([a, b]) => run.map(([x, y]) => [Math.max(a, x), Math.min(b, y)]).filter(([x, y]) => y > x)) : dhw;
    const now = Date.now() < t1 && Date.now() > t0 ? `<span class="nowline" style="left:${(((Date.now() - t0) / (t1 - t0)) * 100).toFixed(2)}%"></span>` : "";
    return `
      <div class="tl">
        ${c.boost ? `<div class="lane">${seg(boost, c.colors.boost)}</div>` : ""}
        <div style="position:relative"><div class="track">${seg(run, c.colors.heating)}${seg(dhwRun, c.colors.dhw)}</div>${now}</div>
        <div class="axis"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div>
        <div class="legend" style="margin-top:4px"><span style="--dot:${c.colors.heating}">${esc(c.dhw_active ? c.tx.heating : c.tx.running)}</span>${c.dhw_active ? `<span style="--dot:${c.colors.dhw}">${esc(c.tx.dhw)}</span>` : ""}${c.boost ? `<span style="--dot:${c.colors.boost}">${esc(c.boost_name || c.tx.boost)}</span>` : ""}</div>
      </div>`;
  }

  _renderPeriod() {
    const c = this._config;
    const host = this.shadowRoot && this._q(".period");
    if (!host) return;
    const tx = c.tx;
    const col = c.colors;

    const head = `
      <div class="head">
        <div class="kicker" style="color:${col.heating}">${esc(tx.consumption)}</div>
        <div class="seg">${PERIODS.map((p) => `<button data-period="${p}" class="${p === this._period ? "on" : ""}">${esc(tx[p])}</button>`).join("")}</div>
        <div class="nav">
          <button data-step="-1" aria-label="${esc(tx.prev)}">‹</button>
          <span class="when">${esc(this._when())}</span>
          <button data-step="1" aria-label="${esc(tx.next)}"${this._offset >= 0 ? " disabled" : ""}>›</button>
        </div>
      </div>`;

    let body;
    const d = this._data;
    if (!d) {
      body = `<div class="msg">${esc(tx.loading)}</div>`;
    } else {
      /* Der ganze Rechenweg: Verbrauch = Netz + eigener Strom; Kosten = Netz × Preis; erspart = eigener Strom × Preis */
      const grid = d.grid || 0;
      const own = d.own || 0;
      const total = grid + own;
      const price = this._price();
      const share = total > 0 && c.energy.own ? own / total : null;
      const sub = [];
      if (share != null) sub.push(tx.own_share.replace("{p}", Math.round(share * 100) + " %"));
      if (price != null) sub.push(`${tx.cost} ${this._money(grid * price)}`);
      const legend = c.energy.own
        ? `<div class="split"><i style="flex:${grid.toFixed(4)} 0 0;background:${col.grid}"></i><i style="flex:${own.toFixed(4)} 0 0;background:${col.own}"></i></div>
           <div class="legend"><span style="--dot:${col.grid}">${esc(tx.grid)} <b>${esc(this._kwh(grid))}</b></span><span style="--dot:${col.own}">${esc(tx.own)} <b>${esc(this._kwh(own))}</b>${price != null && own > 0 ? ` · ${esc(tx.saved)} ${esc(this._money(own * price))}` : ""}</span></div>`
        : "";
      const tiles = [];
      if (c.show_stats) {
        if (d.runtime != null) tiles.push([tx.runtime, this._dur(d.runtime), d.starts ? `${this._dur(d.runtime / d.starts)} ${tx.per_start}` : "", c.runtime]);
        if (d.starts != null) tiles.push([tx.starts, this._fmt(Math.round(d.starts), 0), "", c.starts]);
        if (d.heater != null) tiles.push([tx.heater, this._dur(d.heater), "", c.heater_runtime[0]]);
      }
      body = `
        <div class="${this._busy ? "busy" : ""}">
          <div class="hero" data-entity="${esc(c.energy.grid || "")}"><span class="big">${esc(this._kwh(total))}</span><span class="sub">${esc(sub.join(" · "))}</span></div>
          ${total > 0 ? legend : ""}
          ${this._since(d)}
          ${c.show_chart ? this._bars(d) : ""}
          ${c.show_timeline ? this._timeline(d) : ""}
          ${tiles.length ? `<div class="stats">${tiles.map(([n, v, t, id]) => `<div class="tile" data-entity="${esc(id || "")}"><div class="n">${esc(n)}</div><div class="v">${esc(v)}</div><div class="t">${esc(t)}</div></div>`).join("")}</div>` : ""}
        </div>`;
    }
    host.innerHTML = head + body;

    host.querySelectorAll("[data-period]").forEach((el) =>
      el.addEventListener("click", () => {
        if (el.dataset.period === this._period) return;
        this._period = el.dataset.period;
        this._offset = 0;
        this._load();
      })
    );
    host.querySelectorAll("[data-step]").forEach((el) =>
      el.addEventListener("click", () => {
        const next = this._offset + Number(el.dataset.step);
        if (next > 0) return;
        this._offset = next;
        this._load();
      })
    );
    this._bind(host);
  }
}

/* ---------- Einstellungsdialog ---------- */

const SENSOR = { selector: { entity: { domain: "sensor" } } };
const ONOFF = { selector: { entity: { domain: ["binary_sensor", "input_boolean", "switch", "sensor"] } } };
const VALUE = { selector: { entity: { domain: ["sensor", "input_number", "number"] } } };
const ANY = { selector: { entity: {} } };
const NUMBER = { selector: { number: { min: 0, step: "any", mode: "box" } } };
const TEXT = { selector: { text: {} } };
const BOOL = { selector: { boolean: {} } };
const ICON = { selector: { icon: {} } };

const mainSchema = (tx) => [
  { name: "title", ...TEXT },
  { name: "period", selector: { select: { mode: "dropdown", options: PERIODS.map((p) => ({ value: p, label: tx[p] })) } } },
  {
    type: "expandable", name: "", flatten: true, title: tx.sec_now, icon: "mdi:heat-pump",
    schema: [{ name: "power", ...SENSOR }, { name: "compressor", ...ONOFF }, { name: "modulation", ...SENSOR }, { name: "outdoor", ...SENSOR }, { name: "cop", ...SENSOR }],
  },
  { type: "expandable", name: "", flatten: true, title: tx.sec_dhw, icon: "mdi:water-boiler", schema: [{ name: "dhw_active", ...ONOFF }, { name: "boost", ...ONOFF }, { name: "boost_name", ...TEXT }] },
  { type: "expandable", name: "energy", title: tx.sec_energy, icon: "mdi:lightning-bolt", schema: [{ name: "grid", ...SENSOR }, { name: "own", ...SENSOR }] },
  { type: "expandable", name: "", flatten: true, title: tx.sec_price, icon: "mdi:currency-eur", schema: [{ name: "price_entity", ...VALUE }, { name: "price", ...NUMBER }] },
  {
    type: "expandable", name: "", flatten: true, title: tx.sec_counters, icon: "mdi:counter",
    schema: [{ name: "starts", ...SENSOR }, { name: "runtime", ...SENSOR }, { name: "heater_runtime", selector: { entity: { domain: "sensor", multiple: true } } }],
  },
  {
    type: "expandable", name: "", flatten: true, title: tx.sec_display, icon: "mdi:tune",
    schema: [
      { name: "show_period", ...BOOL }, { name: "show_chart", ...BOOL }, { name: "show_timeline", ...BOOL }, { name: "show_stats", ...BOOL },
      { name: "min_power", selector: { number: { min: 0, max: 5000, step: 10, mode: "box" } } },
      { name: "kilo_threshold", selector: { number: { min: 0, max: 100000, step: 100, mode: "box" } } },
      { name: "currency", ...TEXT },
    ],
  },
];

const LISTS = {
  temps: [{ name: "name", ...TEXT }, { name: "entity", ...VALUE }, { name: "target", ...VALUE }, { name: "icon", ...ICON }],
  flags: [{ name: "name", ...TEXT }, { name: "entity", ...ANY }, { name: "icon", ...ICON }],
};

class Messkonzept8HeatPumpCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = { ...config };
    this._render();
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first) this._render();
    else if (this.shadowRoot) this.shadowRoot.querySelectorAll("ha-form").forEach((f) => (f.hass = hass));
  }

  _emit(config) {
    this._config = config;
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
  }

  _form(schema, data, onChange) {
    const tx = I18N[langOf(this._hass)];
    const form = document.createElement("ha-form");
    form.hass = this._hass;
    form.schema = schema;
    form.data = data;
    form.computeLabel = (s) => tx.labels[s.name] || s.title || s.name;
    form.addEventListener("value-changed", (ev) => {
      ev.stopPropagation();
      onChange(ev.detail.value);
    });
    return form;
  }

  _render() {
    if (!this._config || !this._hass) return;
    const tx = I18N[langOf(this._hass)];
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      this.shadowRoot.innerHTML = `
        <style>
          .head { margin: 20px 0 8px; font-weight: 500; }
          .hint { color: var(--secondary-text-color); font-size: 0.9em; margin-bottom: 8px; }
          .item { border: 1px solid var(--divider-color); border-radius: 12px; padding: 12px; margin-bottom: 12px; }
          .row { display: flex; justify-content: flex-end; margin-top: 8px; }
          button { font: inherit; cursor: pointer; border-radius: 8px; padding: 8px 14px; border: 1px solid var(--divider-color);
                   background: transparent; color: var(--primary-color); }
          button.del { color: var(--error-color); }
        </style>
        <div class="main"></div>
        ${Object.keys(LISTS)
          .map((key) => `<div class="head">${tx[key + "_head"]}</div><div class="hint">${tx[key + "_hint"]}</div><div class="list" data-list="${key}"></div><button class="add" data-add="${key}">${tx[key + "_add"]}</button>`)
          .join("")}`;
      this.shadowRoot.querySelectorAll("[data-add]").forEach((btn) =>
        btn.addEventListener("click", () => {
          const key = btn.dataset.add;
          this._emit({ ...this._config, [key]: [...(this._config[key] || []), { name: "", entity: "" }] });
          this._render();
        })
      );
    }

    const data = { period: "day", show_period: true, show_chart: true, show_timeline: true, show_stats: true, ...this._config };
    if (!this._mainForm) {
      this._mainForm = this._form(mainSchema(tx), data, (value) => {
        const next = { ...value, type: this._config.type };
        for (const key of Object.keys(LISTS)) if (this._config[key]) next[key] = this._config[key];
        this._emit(next);
      });
      this.shadowRoot.querySelector(".main").appendChild(this._mainForm);
    } else {
      this._mainForm.data = data;
    }

    for (const key of Object.keys(LISTS)) {
      const list = this.shadowRoot.querySelector(`[data-list="${key}"]`);
      const items = this._config[key] || [];
      if (list.children.length !== items.length) {
        list.innerHTML = "";
        items.forEach((_, index) => {
          const box = document.createElement("div");
          box.className = "item";
          const form = this._form(LISTS[key], items[index], (value) => {
            const next = [...(this._config[key] || [])];
            next[index] = value;
            this._emit({ ...this._config, [key]: next });
          });
          const row = document.createElement("div");
          row.className = "row";
          const del = document.createElement("button");
          del.className = "del";
          del.textContent = tx.remove;
          del.addEventListener("click", () => {
            const next = [...(this._config[key] || [])];
            next.splice(index, 1);
            this._emit({ ...this._config, [key]: next });
            this._render();
          });
          row.appendChild(del);
          box.append(form, row);
          list.appendChild(box);
        });
      } else {
        [...list.querySelectorAll("ha-form")].forEach((form, index) => (form.data = items[index]));
      }
    }
  }
}

if (!customElements.get("messkonzept8-heatpump-card")) customElements.define("messkonzept8-heatpump-card", Messkonzept8HeatPumpCard);
if (!customElements.get("messkonzept8-heatpump-card-editor")) customElements.define("messkonzept8-heatpump-card-editor", Messkonzept8HeatPumpCardEditor);

window.customCards = window.customCards || [];
if (!window.customCards.some((card) => card.type === "messkonzept8-heatpump-card")) {
  window.customCards.push({
    type: "messkonzept8-heatpump-card",
    name: "Messkonzept 8 – " + (langOf(null) === "de" ? "Wärmepumpe" : "Heat pump"),
    description: I18N[langOf(null)].description,
    preview: false,
  });
}

console.info(`%c MESSKONZEPT-8-HEATPUMP-CARD %c ${VERSION} `, "background:#a45fd6;color:#fff;border-radius:4px 0 0 4px", "background:#333;color:#fff;border-radius:0 4px 4px 0");
