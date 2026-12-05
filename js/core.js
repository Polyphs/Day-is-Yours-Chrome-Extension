// Day's Compass: shared core used by the new tab and Reports.
// Storage, dates in the chosen time zone, offline sun and moon, themes and the daily rollover.
"use strict";

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const esc = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const debounce = (fn, ms) => { let h; return (...a) => { clearTimeout(h); h = setTimeout(() => fn(...a), ms); }; };
const pad = n => String(n).padStart(2, "0");

/* ---------- Settings and data ---------- */

const SYSTEM_TZ = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { return "UTC"; } })();
const LOCALE_24H = (() => {
  try { const hc = new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hourCycle; return hc === "h23" || hc === "h24"; }
  catch { return true; }
})();

const DEFAULT_SETTINGS = {
  name: "",
  h24: LOCALE_24H,
  sun0: false,            // week starts Sunday
  lens: 0,                // default time lens
  tz: "",                 // empty = computer's time zone
  theme: "Lagoon",
  follow: true,           // Follow the sun
  custom: null,           // Hack the app: { base, v }
  showT3: true,
  showT5: true,
  refAt: 18 * 60,         // reflection reminder, minutes after midnight
  city: "",               // empty = estimated from time zone
  weatherOn: false,       // Live weather is off by default
  unitF: false,
  showNature: true,
  showTools: true,
  showWeeks: true,
  syncOn: false,          // Chrome Sync is off by default
  hideJournal: false,
  worldClocks: ["Europe/London", "America/New_York"],
  currFrom: "USD",
  currTo: "INR"
};

const blankTask = () => ({ t: "", d: false });
const blankToday = date => ({ date, one: blankTask(), t3: [blankTask(), blankTask(), blankTask()], t5: [blankTask(), blankTask(), blankTask(), blankTask(), blankTask()] });

const DB = {
  settings: { ...DEFAULT_SETTINGS },
  today: null,
  pending: [],      // [{ t, since: "YYYY-MM-DD" }]
  days: {},         // "YYYY-MM-DD": { aff, feel, feelNote, ref, done: [], one, carried, pruned, per: [6], _at }
  notes: "",
  weather: null,    // cached live weather { at, city, temp, code }
  status: ""
};

const LOCAL_KEYS = ["settings", "today", "pending", "days", "notes", "weather", "meta"];
const hasChrome = typeof chrome !== "undefined" && chrome.storage && chrome.storage.local;

// In a plain browser tab (for previews), fall back to localStorage.
const store = {
  async get(area, keys) {
    if (hasChrome) return chrome.storage[area].get(keys);
    const out = {};
    for (const k of keys) { const v = localStorage.getItem(area + ":" + k); if (v != null) out[k] = JSON.parse(v); }
    return out;
  },
  async getAll(area) {
    if (hasChrome) return chrome.storage[area].get(null);
    const out = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(area + ":")) out[k.slice(area.length + 1)] = JSON.parse(localStorage.getItem(k)); }
    return out;
  },
  async set(area, obj) {
    if (hasChrome) return chrome.storage[area].set(obj);
    for (const [k, v] of Object.entries(obj)) localStorage.setItem(area + ":" + k, JSON.stringify(v));
  },
  async clear(area) {
    if (hasChrome) return chrome.storage[area].clear();
    Object.keys(localStorage).filter(k => k.startsWith(area + ":")).forEach(k => localStorage.removeItem(k));
  }
};

async function loadDB() {
  const local = await store.get("local", LOCAL_KEYS);
  if (!local.meta) await migrateFromV1(local);
  DB.settings = { ...DEFAULT_SETTINGS, ...(local.settings || {}) };
  DB.today = local.today || null;
  DB.pending = Array.isArray(local.pending) ? local.pending : (local.pending?.list || []);
  DB.days = local.days || {};
  DB.notes = local.notes?.text ?? "";
  DB.weather = local.weather || null;
  if (DB.settings.syncOn) await pullSync();
}

// Version 1 kept settings in chrome.storage.sync and tasks/journal in both areas.
// Bring them over once, into local storage.
async function migrateFromV1(local) {
  try {
    const keys = ["tasks", "journal", "savedAt", "tasksDate", "theme", "weatherCity", "defaultTimezone", "hemisphere"];
    const [s, l] = await Promise.all([store.get("sync", keys).catch(() => ({})), store.get("local", keys)]);
    const old = (s.savedAt || 0) >= (l.savedAt || 0) && (s.tasks || s.journal) ? s : l;
    const settings = { ...DEFAULT_SETTINGS, ...(local.settings || {}) };
    if (s.theme === "dark") settings.theme = "Abyss";
    if (s.defaultTimezone && s.defaultTimezone !== SYSTEM_TZ) settings.tz = s.defaultTimezone;
    if (s.weatherCity) {
      const q = s.weatherCity.trim().toLowerCase();
      const c = CITIES.find(c => c[0].toLowerCase() === q);
      if (c) settings.city = cityId(c);
    }
    const out = { settings, meta: { v: 2, migratedAt: Date.now() } };
    if (old.tasks) {
      const date = old.tasksDate || todayKey(settings);
      const t = blankToday(date);
      t.one.t = old.tasks.important || "";
      (old.tasks.major || []).slice(0, 3).forEach((x, i) => t.t3[i].t = x || "");
      (old.tasks.small || []).slice(0, 5).forEach((x, i) => t.t5[i].t = x || "");
      out.today = t;
      if (old.journal) {
        out.days = { [date]: { aff: old.journal[0] || "", ref: old.journal[1] || "", _at: Date.now() } };
      }
    }
    await store.set("local", out);
    Object.assign(local, out);
  } catch (e) {
    await store.set("local", { meta: { v: 2, migratedAt: Date.now(), error: String(e) } });
  }
}

const SYNC_SMALL = ["settings", "today", "pending", "notes"];
function syncPayload() {
  const at = Date.now();
  const out = {
    settings: { ...DB.settings, _at: at },
    today: { ...DB.today, _at: at },
    pending: { list: DB.pending, _at: at },
    notes: { text: DB.notes, _at: at }
  };
  // Days are split by month so each item stays under Chrome Sync's per-item limit.
  for (const [k, v] of Object.entries(DB.days)) {
    const m = "days:" + k.slice(0, 7);
    (out[m] = out[m] || {})[k] = v;
  }
  return out;
}

async function pullSync() {
  try {
    const all = await store.getAll("sync");
    const local = await store.get("local", ["syncedAt"]);
    const since = local.syncedAt || 0;
    if (all.settings && (all.settings._at || 0) > since) {
      const { _at, ...rest } = all.settings;
      DB.settings = { ...DEFAULT_SETTINGS, ...rest, syncOn: true };
    }
    if (all.today && (all.today._at || 0) > since && all.today.date) { const { _at, ...t } = all.today; DB.today = t; }
    if (all.pending && (all.pending._at || 0) > since) DB.pending = all.pending.list || [];
    if (all.notes && (all.notes._at || 0) > since) DB.notes = all.notes.text || "";
    for (const [k, v] of Object.entries(all)) {
      if (!k.startsWith("days:")) continue;
      for (const [day, rec] of Object.entries(v)) {
        if (!DB.days[day] || (rec._at || 0) > (DB.days[day]._at || 0)) DB.days[day] = rec;
      }
    }
  } catch (e) { DB.status = "Chrome Sync unavailable"; }
}

let saveListeners = [];
function onSaved(fn) { saveListeners.push(fn); }

async function saveNow() {
  const at = Date.now();
  await store.set("local", {
    settings: DB.settings, today: DB.today, pending: DB.pending, days: DB.days,
    notes: { text: DB.notes, _at: at }, weather: DB.weather
  });
  let status = "Saved on this device";
  if (DB.settings.syncOn && hasChrome) {
    try {
      await chrome.storage.sync.set(syncPayload());
      await store.set("local", { syncedAt: Date.now() });
      status = "Saved and synced";
    } catch (e) {
      status = "Saved on this device (too large to sync)";
    }
  }
  DB.status = status;
  saveListeners.forEach(f => f(status));
}
const save = debounce(saveNow, 400);

async function clearAllData() {
  await store.clear("local");
  try { await store.clear("sync"); } catch {}
}

/* ---------- Time zone aware dates ---------- */

const activeTz = (s = DB.settings) => s.tz || SYSTEM_TZ;

// A Date whose local fields equal the wall clock in the chosen time zone.
function zonedNow(tz = activeTz()) {
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date()).map(x => [x.type, x.value]));
    return new Date(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
  } catch { return new Date(); }
}
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dateOfKey = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
function todayKey(s = DB.settings) { return keyOf(zonedNow(activeTz(s))); }
const daysBetween = (a, b) => Math.round((dateOfKey(b) - dateOfKey(a)) / 864e5);
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const minutesOf = d => d.getHours() * 60 + d.getMinutes();

// Minutes after midnight, in time zone tz, of an absolute instant.
function minutesInTz(date, tz = activeTz()) {
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", hour: "2-digit", minute: "2-digit" }).formatToParts(date).map(x => [x.type, x.value]));
    return (+p.hour % 24) * 60 + +p.minute;
  } catch { return date.getHours() * 60 + date.getMinutes(); }
}

function isoWeek(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7);
  const w1 = new Date(d.getFullYear(), 0, 4);
  return 1 + Math.round(((d - w1) / 864e5 - 3 + (w1.getDay() + 6) % 7) / 7);
}
function isoWeekYear(date) { const d = new Date(date); d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7); return d.getFullYear(); }
function isoWeeksInYear(y) { return isoWeek(new Date(y, 11, 28)); }
const isLeap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
function dayOfYear(d) { return Math.floor((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(d.getFullYear(), 0, 0)) / 864e5); }

const hm = m => pad(Math.floor(m / 60) % 24) + ":" + pad(Math.round(m) % 60);
function fmtMin(m, h24 = DB.settings.h24) {
  m = Math.round(m);
  if (h24) return hm(m);
  const h = Math.floor(m / 60) % 24;
  return ((h + 11) % 12 + 1) + ":" + pad(m % 60) + (h < 12 ? " am" : " pm");
}

/* ---------- Periods and rituals ---------- */

// [start, end, name, greeting]; Midnight wraps past 0:00.
const PERIODS = [
  [240, 360, "Early Club", "Welcome to the Early Club{n}."],
  [360, 660, "Morning", "Good morning{n}."],
  [660, 900, "Noon", "Good afternoon{n}."],
  [900, 1140, "Evening", "Good evening{n}."],
  [1140, 1380, "Night", "Good night{n}. Time to reflect."],
  [1380, 1680, "Midnight", "Still up{n}? Rest is part of the plan."]
];
function periodIndex(min) {
  const m = min < 240 ? min + 1440 : min;
  return PERIODS.findIndex(p => m >= p[0] && m < p[1]);
}

const RINGS = [
  ["rise", "Rising", "Morning affirmation", "#d7a86e", "Affirm"],
  ["high", "High", "Midday check-in", "#7fa39c", "Check in"],
  ["ebb", "Ebb", "Evening reflection", "#8e9cc0", "Reflect"]
];
function ringsOf(rec) {
  rec = rec || {};
  return { rise: !!(rec.aff && rec.aff.trim()), high: !!(rec.feel || (rec.feelNote && rec.feelNote.trim())), ebb: !!(rec.ref && rec.ref.trim()) };
}
const ringCount = rec => Object.values(ringsOf(rec)).filter(Boolean).length;

// Feelings by energy (rows) and pleasantness: pe, pc, ue, uc.
const FEELINGS = {
  pe: ["Energised", "Hopeful", "Excited", "Proud"],
  pc: ["Calm", "Content", "Grateful", "Relaxed"],
  ue: ["Anxious", "Frustrated", "Overwhelmed", "Restless"],
  uc: ["Tired", "Sad", "Lonely", "Flat"]
};
const quadOf = f => Object.keys(FEELINGS).find(k => FEELINGS[k].includes(f)) || null;
const HEARD = {
  Energised: "That energy is yours today.", Hopeful: "Hope is a good companion.", Excited: "That spark matters.", Proud: "You earned that feeling.",
  Calm: "Calm is worth noticing.", Content: "Enough can feel good.", Grateful: "Thank you for sharing that.", Relaxed: "Glad you have some ease today.",
  Anxious: "That sounds heavy. It makes sense to feel it.", Frustrated: "That is a real feeling, and it is okay.", Overwhelmed: "A lot is on you right now. That is hard.", Restless: "Something is stirring. That is okay.",
  Tired: "Being tired is honest. Thank you for noticing.", Sad: "Sadness deserves room too.", Lonely: "Feeling alone is hard. You were heard here.", Flat: "Some days are quiet inside. That is okay."
};

/* ---------- Fresh start every day ---------- */

const PENDING_DAYS = 3, PENDING_MAX = 24;
const dayRec = key => (DB.days[key] = DB.days[key] || { _at: Date.now() });
const touch = key => { dayRec(key)._at = Date.now(); };
const allTasks = t => [t.one, ...t.t3, ...t.t5];

// Record today's finished tasks so Reports and the week view can show them.
function recordDone() {
  const t = DB.today, r = dayRec(t.date);
  r.done = allTasks(t).filter(x => x.d && x.t.trim()).map(x => x.t.trim());
  r.one = !!(t.one.d && t.one.t.trim());
  r.oneSet = !!t.one.t.trim();
  r.written = allTasks(t).filter(x => x.t.trim()).length;
  touch(t.date);
}

// Returns true when anything changed.
function rollover() {
  const key = todayKey();
  let changed = false;
  if (!DB.today || !DB.today.date) { DB.today = blankToday(key); changed = true; }
  if (DB.today.date !== key) {
    const old = DB.today;
    recordDone();
    const open = allTasks(old).filter(x => x.t.trim() && !x.d);
    open.forEach(x => DB.pending.push({ t: x.t.trim(), since: key }));
    dayRec(old.date).carried = open.length;
    touch(old.date);
    DB.today = blankToday(key);
    changed = true;
  }
  // Prune pending tasks after 3 days, and keep at most 24.
  const before = DB.pending.length;
  DB.pending = DB.pending.filter(p => daysBetween(p.since, key) < PENDING_DAYS);
  while (DB.pending.length > PENDING_MAX) DB.pending.shift();
  const pruned = before - DB.pending.length;
  if (pruned) { const r = dayRec(key); r.pruned = (r.pruned || 0) + pruned; touch(key); changed = true; }
  return changed;
}

// Counts how often a new tab is opened in each period, for "When you show up".
function countVisit() {
  const now = zonedNow(), r = dayRec(keyOf(now));
  r.per = r.per && r.per.length === 6 ? r.per : [0, 0, 0, 0, 0, 0];
  r.per[periodIndex(minutesOf(now))]++;
  touch(keyOf(now));
}

/* ---------- Sun, moon and seasons (offline) ---------- */

// NOAA-style sunrise equation. Returns UTC Dates, or { polar: "day" | "night" }.
function sunTimes(y, m, d, lat, lon) {
  const rad = Math.PI / 180;
  const jNoon = Date.UTC(y, m - 1, d, 12) / 864e5 + 2440587.5;
  const n = Math.round(jNoon - 2451545.0 + 0.0008);
  const jStar = n - lon / 360;
  const M = (357.5291 + 0.98560028 * jStar) % 360;
  const C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
  const L = (M + C + 180 + 102.9372) % 360;
  const jTransit = 2451545.0 + jStar + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * L * rad);
  const sinD = Math.sin(L * rad) * Math.sin(23.4397 * rad);
  const cosD = Math.cos(Math.asin(sinD));
  const cosW = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * sinD) / (Math.cos(lat * rad) * cosD);
  const toDate = j => new Date((j - 2440587.5) * 864e5);
  if (cosW > 1) return { polar: "night", noon: toDate(jTransit) };
  if (cosW < -1) return { polar: "day", noon: toDate(jTransit) };
  const w = Math.acos(cosW) / rad;
  return { rise: toDate(jTransit - w / 360), set: toDate(jTransit + w / 360), noon: toDate(jTransit) };
}

const SYNODIC = 29.530588853;
const NEW_MOON_REF = Date.UTC(2000, 0, 6, 18, 14);
function moonPhase(at = new Date()) { return ((((at - NEW_MOON_REF) / 864e5) / SYNODIC) % 1 + 1) % 1; }
function moonName(p) {
  const k = Math.round((1 - Math.cos(2 * Math.PI * p)) / 2 * 100);
  const n = p < .03 || p > .97 ? "New moon" : p < .22 ? "Waxing crescent" : p < .28 ? "First quarter" : p < .47 ? "Waxing gibbous" : p < .53 ? "Full moon" : p < .72 ? "Waning gibbous" : p < .78 ? "Last quarter" : "Waning crescent";
  return n + ", " + k + "%";
}
// SVG of the moon at phase p, radius r, centred on 0,0. A new moon is grey.
function moonSVG(p, r) {
  const k = (1 - Math.cos(2 * Math.PI * p)) / 2, rx = r * Math.abs(Math.cos(2 * Math.PI * p)), right = p < .5;
  const o = right ? 1 : 0, t = right ? (k > .5 ? 1 : 0) : (k > .5 ? 0 : 1);
  return `<circle r="${r}" fill="#8a9499" opacity=".55"/>` + (k < .02 ? "" : `<path d="M0 ${-r} A${r} ${r} 0 0 ${o} 0 ${r} A${rx.toFixed(2)} ${r} 0 0 ${t} 0 ${-r}Z" fill="#ece6cf"/>`);
}

function seasonOf(date, south) {
  const m = (date.getMonth() + (south ? 6 : 0)) % 12;
  const names = ["Winter", "Winter", "Spring", "Spring", "Spring", "Summer", "Summer", "Summer", "Autumn", "Autumn", "Autumn", "Winter"];
  const pos = [1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2, 0][m];
  return ["Early", "Mid", "Late"][pos] + " " + names[m].toLowerCase();
}
function nextSolstice(date, south) {
  const y = date.getFullYear();
  const base = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const today = base(date);
  const ev = [];
  for (const yy of [y, y + 1]) ev.push([new Date(yy, 2, 20), south ? "Autumn equinox" : "Spring equinox"], [new Date(yy, 5, 21), south ? "Winter solstice" : "Summer solstice"], [new Date(yy, 8, 22), south ? "Spring equinox" : "Autumn equinox"], [new Date(yy, 11, 21), south ? "Summer solstice" : "Winter solstice"]);
  const [d, name] = ev.find(([d]) => d >= today);
  return { name, days: Math.round((d - today) / 864e5) };
}

// Where the person is: their chosen city, or one estimated from the time zone.
function place() {
  const chosen = DB.settings.city ? findCity(DB.settings.city) : null;
  const c = chosen || cityForTimeZone(activeTz());
  return c ? { name: c[0], country: c[1], lat: c[2], lon: c[3], tz: c[4], estimated: !chosen } : null;
}

/* ---------- Themes ---------- */

const THEMES = {
  "Lagoon": { l: 1, pair: "Sea grass", fl: "Serif", f: ["'Lora',Georgia,serif", "'Lora',Georgia,serif", 400],
    v: { bg1: "#e2efee", bg2: "#f2efe7", ink: "#0d3b3f", soft: "#3f6b6d", line: "#c3dfdf", card: "#ffffffb3", sea: "#006a71", on: "#ffffff", faint: "#9acbd0", coral: "#2f8f90" } },
  "Coral reef": { l: 1, pair: "Abyss", fl: "Sans serif", f: ["'Outfit',system-ui,sans-serif", "'Inter',system-ui,sans-serif", 200],
    v: { bg1: "#f7f5e6", bg2: "#ededce", ink: "#0c2c55", soft: "#296374", line: "#dcdcb8", card: "#ffffffb3", sea: "#0c2c55", on: "#ededce", faint: "#b9c9c4", coral: "#296374" } },
  "Lavender tide": { l: 1, pair: "Twilight harbour", fl: "Gothic", f: ["'Gothic A1',system-ui,sans-serif", "'Gothic A1',system-ui,sans-serif", 300],
    v: { bg1: "#e9ebf8", bg2: "#fff2e0", ink: "#2c2d55", soft: "#5c5e8a", line: "#d3d8f2", card: "#ffffffb3", sea: "#6264aa", on: "#ffffff", faint: "#a2aadb", coral: "#b5704f" } },
  "Sea grass": { l: 0, pair: "Lagoon", fl: "Gothic", f: ["'Libre Franklin',system-ui,sans-serif", "'Libre Franklin',system-ui,sans-serif", 300],
    v: { bg1: "#464f41", bg2: "#373f33", ink: "#eef0e4", soft: "#bfcba8", line: "#58624f", card: "#4f5a49cc", sea: "#bfcba8", on: "#2e352b", faint: "#6f8a66", coral: "#e0b46c" } },
  "Twilight harbour": { l: 0, pair: "Lavender tide", fl: "Serif", f: ["'Playfair Display',Georgia,serif", "'Source Serif 4',Georgia,serif", 400],
    v: { bg1: "#3c3768", bg2: "#2c2852", ink: "#f5e8c7", soft: "#b9bfd9", line: "#4c4c84", card: "#403c72cc", sea: "#a3aed0", on: "#2c2852", faint: "#6a72a3", coral: "#e8b88a" } },
  "Abyss": { l: 0, pair: "Coral reef", fl: "Sans serif", f: ["'DM Sans',system-ui,sans-serif", "'DM Sans',system-ui,sans-serif", 300],
    v: { bg1: "#163a66", bg2: "#0c2c55", ink: "#ededce", soft: "#aac8c9", line: "#24497a", card: "#16396acc", sea: "#629fad", on: "#0c2c55", faint: "#3f6a8c", coral: "#d8d8a6" } }
};

// Is the sun up now at the person's location? Falls back to 6:00 to 18:00.
function sunState() {
  const now = zonedNow(), loc = place(), tz = activeTz();
  let rise = 360, set = 1080, polar = null;
  if (loc) {
    const st = sunTimes(now.getFullYear(), now.getMonth() + 1, now.getDate(), loc.lat, loc.lon);
    if (st.polar) polar = st.polar;
    else { rise = minutesInTz(st.rise, tz); set = minutesInTz(st.set, tz); }
  }
  const m = minutesOf(now);
  const up = polar ? polar === "day" : (rise < set ? m >= rise && m < set : m >= rise || m < set);
  return { rise, set, polar, up, min: m, now, loc };
}

function activeThemeName(up) {
  const s = DB.settings, t = THEMES[s.theme] || THEMES.Lagoon;
  if (!s.follow) return s.theme in THEMES ? s.theme : "Lagoon";
  return t.l === (up ? 1 : 0) ? s.theme : t.pair;
}

function applyTheme(up = sunState().up) {
  const s = DB.settings, name = activeThemeName(up), t = THEMES[name], root = document.documentElement;
  const own = THEMES[s.theme] || THEMES.Lagoon;
  root.style.colorScheme = t.l ? "light" : "dark";
  Object.entries(t.v).forEach(([k, v]) => root.style.setProperty("--" + k, v));
  // The font style of the chosen theme stays when Follow the sun swaps colours.
  root.style.setProperty("--fd", own.f[0]);
  root.style.setProperty("--fb", own.f[1]);
  root.style.setProperty("--fw", own.f[2]);
  if (s.custom && s.custom.base === name) Object.entries(s.custom.v).forEach(([k, v]) => root.style.setProperty("--" + k, v));
  root.dataset.theme = name;
}
const CUSTOM_VALUE = /^[#\w(),.%\s-]+$/;
