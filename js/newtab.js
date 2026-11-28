// Day is yours — New Tab

let currentTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
let settings = {};

document.addEventListener("DOMContentLoaded", init);

async function init() {
  await loadSettings();
  applyFonts();
  populateTimezoneSelect();
  startClock();
  renderDateHierarchy();
  loadTasksAndJournal();
  setupEventListeners();
  renderWidgets();
  loadEnvironment(); // Always call; function itself checks enabled options
}

async function loadSettings() {
  const defaults = {
    fontText: "",
    fontTextSize: 16,
    fontNumbers: "",
    fontNumbersSize: 88,
    quarterCycle: "calendar",
    fyStartMonth: 4,
    defaultTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    tzShortlist: "UTC\nAsia/Kolkata\nAmerica/New_York\nEurope/London\nAsia/Tokyo",
    currFromDefault: "USD",
    currToDefault: "INR",
    currShortlist: "USD\nEUR\nGBP\nINR\nJPY\nAUD",
    journalTitles: ["Affirmation", "Reflection", "", "", ""],
    dateDisplay: {
      year: true,
      quarter: true,
      week: true,
      dayofyear: true,
      date: true,
      weekday: true,
      daysremaining: true
    },
    widgets: { currency: false, calculator: false, units: false },
    weatherCity: "",
    hemisphere: "north",
    resetTasksDaily: false,
    envDisplay: {
      weather: true,
      season: true,
      solstice: true,
      moon: true,
      daylight: true
    }
  };
  settings = await chrome.storage.sync.get(defaults);
  currentTz = settings.defaultTimezone || defaults.defaultTimezone;
}

function applyFonts() {
  if (settings.fontText) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(settings.fontText)}:wght@300;400;500&display=swap`;
    document.head.appendChild(link);
    document.body.style.fontFamily = `"${settings.fontText}", system-ui, sans-serif`;
  }
  document.body.style.fontSize = `${settings.fontTextSize}px`;

  if (settings.fontNumbers) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(settings.fontNumbers)}:wght@300;400;500&display=swap`;
    document.head.appendChild(link);
  }
  const clock = document.getElementById("clock");
  if (clock) {
    clock.style.fontFamily = settings.fontNumbers ? `"${settings.fontNumbers}", monospace` : "inherit";
    clock.style.fontSize = `${settings.fontNumbersSize}px`;
  }
  document.querySelectorAll(".date-item .value").forEach(el => {
    el.style.fontFamily = settings.fontNumbers ? `"${settings.fontNumbers}", monospace` : "inherit";
  });
}

function getTimezoneList() {
  const list = (settings.tzShortlist || "").split("\n").map(s => s.trim()).filter(Boolean);
  return list.length ? list : ["UTC", "Asia/Kolkata", "America/New_York", "Europe/London", "Asia/Tokyo"];
}

function populateTimezoneSelect() {
  const select = document.getElementById("timezone-select");
  select.innerHTML = "";
  const list = getTimezoneList();
  // Ensure currentTz is in the list
  if (currentTz && !list.includes(currentTz)) {
    list.unshift(currentTz);
  }
  list.forEach(tz => {
    const opt = document.createElement("option");
    opt.value = tz;
    opt.textContent = tz.replace(/_/g, " ");
    select.appendChild(opt);
  });
  // Force selection
  select.value = currentTz;
  if (select.value !== currentTz && list.length) {
    select.value = list[0];
    currentTz = list[0];
  }
}

// Current date (YYYY-MM-DD) in the selected time zone
function getTodayKey(tz = currentTz) {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

// A Date whose local fields match the wall clock in the selected time zone
function getZonedNow(tz = currentTz) {
  try {
    return new Date(new Date().toLocaleString("en-US", { timeZone: tz }));
  } catch {
    return new Date();
  }
}

let lastDateKey = null;

function startClock() {
  function update() {
    const now = new Date();
    // Refresh the date strip when the day rolls over
    const key = getTodayKey();
    if (lastDateKey !== null && key !== lastDateKey) renderDateHierarchy();
    lastDateKey = key;
    try {
      const formatter = new Intl.DateTimeFormat("en-GB", {
        timeZone: currentTz,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
      });
      document.getElementById("clock").textContent = formatter.format(now);
    } catch {
      document.getElementById("clock").textContent = "--:--:--";
    }

    try {
      const info = new Intl.DateTimeFormat("en-US", {
        timeZone: currentTz,
        timeZoneName: "short"
      }).formatToParts(now).find(p => p.type === "timeZoneName")?.value || "";
      document.getElementById("timezone-info").textContent = `${currentTz.replace(/_/g, " ")} · ${info}`;
    } catch {
      document.getElementById("timezone-info").textContent = currentTz;
    }
  }
  update();
  setInterval(update, 1000);
}

function renderDateHierarchy() {
  const now = new Date();
  const container = document.getElementById("date-hierarchy");
  container.innerHTML = "";

  let year, quarter, week, dayOfYear, fullDate, weekday, local;

  try {
    year = new Intl.DateTimeFormat("en", { timeZone: currentTz, year: "numeric" }).format(now);
    local = new Date(now.toLocaleString("en-US", { timeZone: currentTz }));
    const month = local.getMonth() + 1; // 1-12

    if (settings.quarterCycle === "financial") {
      const start = settings.fyStartMonth || 4;
      let offsetMonth = month - start + 1;
      if (offsetMonth <= 0) offsetMonth += 12;
      quarter = Math.ceil(offsetMonth / 3);
      // Adjust year label if needed (optional refinement)
    } else {
      quarter = Math.ceil(month / 3);
    }

    week = getISOWeek(local);
    dayOfYear = getDayOfYear(local);
    fullDate = new Intl.DateTimeFormat("en-GB", {
      timeZone: currentTz,
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    }).format(now);
    weekday = new Intl.DateTimeFormat("en", { timeZone: currentTz, weekday: "long" }).format(now);
  } catch (e) {
    year = quarter = week = dayOfYear = fullDate = weekday = "—";
  }

  const items = [];
  const display = settings.dateDisplay || {};

  if (display.year !== false) items.push({ label: "Year", value: year });
  if (display.quarter !== false) items.push({ label: "Quarter", value: `Q${quarter}` });
  if (display.week !== false) items.push({ label: "ISO Week", value: week });
  if (display.dayofyear !== false) {
    const y = local ? local.getFullYear() : NaN;
    const daysInYear = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 366 : 365;
    items.push({ label: "Day of Year", value: `${dayOfYear} / ${daysInYear}` });
  }
  if (display.date !== false) items.push({ label: "Date", value: fullDate });
  if (display.weekday !== false) items.push({ label: "Weekday", value: weekday });

  if (display.daysremaining !== false && local) {
    const endOfYear = new Date(local.getFullYear(), 11, 31);
    const remaining = Math.ceil((endOfYear - local) / 86400000);
    items.push({ label: "Days Remaining", value: remaining > 0 ? remaining : 0 });
  }

  // Single-line highlighted block
  items.forEach(item => {
    const div = document.createElement("div");
    div.className = "date-item";
    div.innerHTML = `<span class="label">${item.label}</span><span class="value">${item.value}</span>`;
    container.appendChild(div);
  });

  // Re-apply numbers font to newly created values
  document.querySelectorAll(".date-item .value").forEach(el => {
    el.style.fontFamily = settings.fontNumbers ? `"${settings.fontNumbers}", monospace` : "inherit";
  });
}

function getISOWeek(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7);
  const week1 = new Date(d.getFullYear(), 0, 4);
  return 1 + Math.round(((d - week1) / 86400000 - 3 + (week1.getDay() + 6) % 7) / 7);
}

function getDayOfYear(date) {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date - start;
  return Math.floor(diff / 86400000);
}

async function loadTasksAndJournal() {
  // Saved to both local (always) and sync (when it fits); use the newer copy.
  const keys = ["tasks", "journal", "savedAt", "tasksDate"];
  const [syncData, localData] = await Promise.all([
    chrome.storage.sync.get(keys),
    chrome.storage.local.get(keys)
  ]);
  const data = (syncData.savedAt || 0) >= (localData.savedAt || 0) && (syncData.tasks || syncData.journal)
    ? syncData
    : localData;
  // Optional daily reset of tasks (journal is kept)
  if (settings.resetTasksDaily && data.tasksDate && data.tasksDate !== getTodayKey()) {
    data.tasks = null;
  }
  if (data.tasks) {
    document.getElementById("task-1").value = data.tasks.important || "";
    document.querySelectorAll(".major").forEach((el, i) => el.value = data.tasks.major?.[i] || "");
    document.querySelectorAll(".small").forEach((el, i) => el.value = data.tasks.small?.[i] || "");
  }
  renderJournalFields(data.journal || {});
}

function renderJournalFields(saved = {}) {
  const section = document.getElementById("journal-section");
  section.innerHTML = "";
  const titles = settings.journalTitles || ["Affirmation", "Reflection", "", "", ""];

  titles.forEach((title, index) => {
    if (!title) return;
    const field = document.createElement("div");
    field.className = "journal-field";
    field.innerHTML = `
      <label>${title}</label>
      <textarea id="journal-${index}" data-index="${index}" placeholder="Write here..."></textarea>
    `;
    section.appendChild(field);
    const textarea = field.querySelector("textarea");
    textarea.value = saved[index] || "";
    textarea.addEventListener("input", debounce(saveTasksAndJournal, 500));
  });
}

function setupEventListeners() {
  const motivateBtn = document.getElementById("motivate-btn");
  if (motivateBtn) {
    const phrases = [
      "Make today count",
      "Begin with intention",
      "One step at a time",
      "This moment is yours",
      "Progress over perfection"
    ];
    let idx = 0;
    motivateBtn.addEventListener("click", () => {
      idx = (idx + 1) % phrases.length;
      motivateBtn.textContent = phrases[idx];
      const firstTask = document.getElementById("task-1");
      if (firstTask) firstTask.focus();
    });
  }

  document.getElementById("timezone-select").addEventListener("change", (e) => {
    currentTz = e.target.value;
    renderDateHierarchy();
  });

  document.getElementById("set-default-tz").addEventListener("click", async () => {
    await chrome.storage.sync.set({ defaultTimezone: currentTz });
    alert("Default time zone saved.");
  });

  document.getElementById("open-settings").addEventListener("click", () => {
    chrome.runtime.openOptionsPage();
  });

  document.getElementById("theme-toggle").addEventListener("click", toggleTheme);
  applySavedTheme();

  const saveDebounced = debounce(saveTasksAndJournal, 500);
  document.querySelectorAll(".task-input").forEach(el => {
    el.addEventListener("input", saveDebounced);
  });
  // Journal textareas are wired inside renderJournalFields
}

async function saveTasksAndJournal() {
  const tasks = {
    important: document.getElementById("task-1").value,
    major: Array.from(document.querySelectorAll(".major")).map(el => el.value),
    small: Array.from(document.querySelectorAll(".small")).map(el => el.value)
  };
  const journal = {};
  document.querySelectorAll("#journal-section textarea").forEach(el => {
    const idx = el.dataset.index;
    journal[idx] = el.value;
  });
  const payload = { tasks, journal, savedAt: Date.now(), tasksDate: getTodayKey() };
  const status = document.getElementById("sync-status");
  await chrome.storage.local.set(payload);
  try {
    // chrome.storage.sync limits each item to ~8 KB; long journals fall back to local only
    await chrome.storage.sync.set(payload);
    status.textContent = "Synced";
  } catch (e) {
    status.textContent = "Saved locally (too large to sync)";
    status.title = String(e && e.message || e);
  }
}

async function applySavedTheme() {
  const data = await chrome.storage.sync.get({ theme: "dark" });
  const theme = data.theme === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", theme);
  document.getElementById("theme-toggle").textContent = theme === "light" ? "☾" : "☀";
}

async function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "dark";
  const next = current === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  document.getElementById("theme-toggle").textContent = next === "light" ? "☾" : "☀";
  await chrome.storage.sync.set({ theme: next });
}

function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

async function loadEnvironment() {
  const section = document.getElementById("weather-section");
  const content = document.getElementById("weather-content");
  const env = settings.envDisplay || {};
  if (!env.weather && !env.season && !env.solstice && !env.moon && !env.daylight) return;

  section.style.display = "flex";
  content.innerHTML = "";

  // Use the wall-clock date in the selected time zone
  const now = getZonedNow();

  // Single balanced grid of all cards
  content.innerHTML = "";
  // Neutral title that works in any weather
  const title = document.createElement("h2");
  title.textContent = "Today";
  content.parentElement.insertBefore(title, content);

  // Order: Season, Weather, Daylight, Next Event, Moon
  if (env.season) {
    // Meteorological seasons; shift by 6 months for the southern hemisphere
    const month = (now.getMonth() + (settings.hemisphere === "south" ? 6 : 0)) % 12;
    const seasons = ["Winter", "Winter", "Spring", "Spring", "Spring", "Summer", "Summer", "Summer", "Autumn", "Autumn", "Autumn", "Winter"];
    const icons = ["❄️", "❄️", "🌸", "🌸", "🌸", "☀️", "☀️", "☀️", "🍂", "🍂", "🍂", "❄️"];
    content.insertAdjacentHTML("beforeend", `<div class="env-card"><div class="icon">${icons[month]}</div><div class="title">Season</div><div class="value">${seasons[month]}</div></div>`);
  }
  if (env.weather) {
    content.insertAdjacentHTML("beforeend", `<div class="env-card" id="weather-card"><div class="icon">🌡️</div><div class="title">Weather</div><div class="value">Loading…</div></div>`);
  }
  if (env.daylight) {
    content.insertAdjacentHTML("beforeend", `<div class="env-card" id="daylight-card"><div class="icon">🌅</div><div class="title">Daylight</div><div class="value">Loading…</div></div>`);
  }
  if (env.solstice) {
    const next = getNextSolsticeEquinox(now);
    content.insertAdjacentHTML("beforeend", `<div class="env-card"><div class="icon">🌗</div><div class="title">Next Astronomical Event</div><div class="value">${next.name}<br><span style="font-size:0.8em;opacity:0.85">${next.days} days</span></div></div>`);
  }
  if (env.moon) {
    const moon = getMoonPhase(now);
    content.insertAdjacentHTML("beforeend", `<div class="env-card"><div class="icon">${moon.icon}</div><div class="title">Moon Phase</div><div class="value">${moon.name}</div></div>`);
  }

  if (env.weather || env.daylight) {
    await loadWeatherAndDaylight(env);
  }
}

function getNextSolsticeEquinox(date) {
  const year = date.getFullYear();
  const events = [
    { name: "March Equinox", date: new Date(year, 2, 20) },
    { name: "June Solstice", date: new Date(year, 5, 21) },
    { name: "September Equinox", date: new Date(year, 8, 22) },
    { name: "December Solstice", date: new Date(year, 11, 21) },
    { name: "March Equinox", date: new Date(year + 1, 2, 20) }
  ];
  const next = events.find(e => e.date > date) || events[0];
  const days = Math.ceil((next.date - date) / 86400000);
  return { name: next.name, days };
}

function getMoonPhase(date) {
  const phases = [
    { name: "New Moon", icon: "🌑" },
    { name: "Waxing Crescent", icon: "🌒" },
    { name: "First Quarter (Waxing)", icon: "🌓" },
    { name: "Waxing Gibbous", icon: "🌔" },
    { name: "Full Moon", icon: "🌕" },
    { name: "Waning Gibbous", icon: "🌖" },
    { name: "Last Quarter (Waning)", icon: "🌗" },
    { name: "Waning Crescent", icon: "🌘" }
  ];
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const c = Math.floor(365.25 * year);
  const e = Math.floor(30.6 * month);
  const jd = c + e + day - 694039.09;
  const phase = Math.floor((jd % 29.53058867) / 29.53058867 * 8);
  return phases[phase % 8];
}

async function loadWeatherAndDaylight(env) {
  const weatherCard = document.getElementById("weather-card");
  const daylightCard = document.getElementById("daylight-card");

  async function updateCards(lat, lon) {
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&daily=sunrise,sunset&timezone=auto`;
      const res = await fetch(url);
      const data = await res.json();

      if (env.weather && weatherCard && data.current) {
        const temp = Math.round(data.current.temperature_2m);
        const desc = weatherCodeToText(data.current.weather_code);
        weatherCard.querySelector(".value").textContent = `${temp}°C · ${desc}`;
      }
      if (env.daylight && daylightCard && data.daily) {
        const sunrise = data.daily.sunrise[0].slice(11, 16);
        const sunset = data.daily.sunset[0].slice(11, 16);
        daylightCard.querySelector(".value").textContent = `${sunrise} – ${sunset}`;
      }
    } catch {
      if (weatherCard) weatherCard.querySelector(".value").textContent = "Unavailable";
      if (daylightCard) daylightCard.querySelector(".value").textContent = "Unavailable";
    }
  }

  function weatherCodeToText(code) {
    // WMO weather interpretation codes (Open-Meteo)
    const map = {
      0: "Clear", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
      45: "Fog", 48: "Rime fog",
      51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle",
      56: "Freezing drizzle", 57: "Freezing drizzle",
      61: "Light rain", 63: "Rain", 65: "Heavy rain",
      66: "Freezing rain", 67: "Freezing rain",
      71: "Light snow", 73: "Snow", 75: "Heavy snow", 77: "Snow grains",
      80: "Rain showers", 81: "Rain showers", 82: "Violent showers",
      85: "Snow showers", 86: "Heavy snow showers",
      95: "Thunderstorm", 96: "Thunderstorm with hail", 99: "Thunderstorm with hail"
    };
    return map[code] || "Mixed";
  }

  // Prefer saved city
  if (settings.weatherCity) {
    try {
      const geo = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(settings.weatherCity)}&count=1`);
      const geoData = await geo.json();
      if (geoData.results?.[0]) {
        const r = geoData.results[0];
        await updateCards(r.latitude, r.longitude);
        return;
      }
    } catch {}
  }

  // Fallback to browser location
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      pos => updateCards(pos.coords.latitude, pos.coords.longitude),
      () => {
        if (weatherCard) weatherCard.querySelector(".value").textContent = "Set city in Settings";
        if (daylightCard) daylightCard.querySelector(".value").textContent = "Set city in Settings";
      },
      { timeout: 8000 }
    );
  } else {
    if (weatherCard) weatherCard.querySelector(".value").textContent = "Set city in Settings";
    if (daylightCard) daylightCard.querySelector(".value").textContent = "Set city in Settings";
  }
}

// (old function body removed below)
function renderWidgets() {
  const container = document.getElementById("widgets-container");
  container.innerHTML = "";

  if (settings.widgets.currency) container.appendChild(createCurrencyWidget());
  if (settings.widgets.calculator) container.appendChild(createCalculatorWidget());
  if (settings.widgets.units) container.appendChild(createUnitsWidget());

  if (container.children.length === 0) {
    container.innerHTML = `<p style="color:var(--text-muted);font-size:0.85rem;">No widgets enabled. Open Settings to add some.</p>`;
  }
}

function getCurrencyList() {
  const list = (settings.currShortlist || "").split("\n").map(s => s.trim().toUpperCase()).filter(Boolean);
  return list.length ? list : ["USD", "EUR", "GBP", "INR", "JPY", "AUD"];
}

function createCurrencyWidget() {
  const card = document.createElement("div");
  card.className = "widget-card";
  const currencies = getCurrencyList();
  const fromOptions = currencies.map(c => `<option value="${c}" ${c === settings.currFromDefault ? "selected" : ""}>${c}</option>`).join("");
  const toOptions = currencies.map(c => `<option value="${c}" ${c === settings.currToDefault ? "selected" : ""}>${c}</option>`).join("");

  card.innerHTML = `
    <h4>Currency Converter</h4>
    <input type="number" id="curr-amount" placeholder="Amount" style="width:100%;margin-bottom:0.5rem;">
    <div style="display:flex;gap:0.5rem;margin-bottom:0.5rem;">
      <select id="curr-from">${fromOptions}</select>
      <select id="curr-to">${toOptions}</select>
    </div>
    <button id="curr-convert" class="btn-small">Convert</button>
    <div id="curr-result" style="margin-top:0.5rem;font-weight:500;"></div>
  `;
  setTimeout(() => {
    card.querySelector("#curr-convert").addEventListener("click", async () => {
      const amount = parseFloat(card.querySelector("#curr-amount").value);
      const from = card.querySelector("#curr-from").value;
      const to = card.querySelector("#curr-to").value;
      if (!amount) return;
      try {
        const res = await fetch(`https://api.exchangerate-api.com/v4/latest/${from}`);
        const data = await res.json();
        const rate = data.rates[to];
        const result = (amount * rate).toFixed(2);
        card.querySelector("#curr-result").textContent = `${amount} ${from} = ${result} ${to}`;
      } catch {
        card.querySelector("#curr-result").textContent = "Rate unavailable";
      }
    });
  }, 0);
  return card;
}

function createCalculatorWidget() {
  const card = document.createElement("div");
  card.className = "widget-card";
  card.innerHTML = `
    <h4>Scientific Calculator</h4>
    <input id="calc-display" style="width:100%;margin-bottom:0.5rem;text-align:right;font-size:1.1rem;" placeholder="Type expression (e.g. 2+3*4 or sin(30))">
    <div class="calc-grid" style="display:grid;grid-template-columns:repeat(4,1fr);gap:0.3rem;">
      <button class="calc-btn">7</button><button class="calc-btn">8</button><button class="calc-btn">9</button><button class="calc-btn">/</button>
      <button class="calc-btn">4</button><button class="calc-btn">5</button><button class="calc-btn">6</button><button class="calc-btn">*</button>
      <button class="calc-btn">1</button><button class="calc-btn">2</button><button class="calc-btn">3</button><button class="calc-btn">-</button>
      <button class="calc-btn">0</button><button class="calc-btn">.</button><button class="calc-btn">C</button><button class="calc-btn">+</button>
      <button class="calc-btn">(</button><button class="calc-btn">)</button><button class="calc-btn">√</button><button class="calc-btn">=</button>
      <button class="calc-btn">sin</button><button class="calc-btn">cos</button><button class="calc-btn">tan</button><button class="calc-btn">π</button>
    </div>
    <p style="font-size:0.75rem;color:var(--text-muted);margin-top:0.4rem;">Keyboard supported. Trig uses degrees: sin(30) = 0.5. Also ^, log, ln. Enter to calculate.</p>
  `;
  setTimeout(() => {
    const display = card.querySelector("#calc-display");

    // Safe expression parser (no eval/Function, which MV3 CSP blocks).
    // Supports + - * / ^ %, parentheses, π, e, √, sin/cos/tan (degrees), log, ln.
    function evaluate(expr) {
      if (!expr || !expr.trim()) return "";
      try {
        const result = parseExpression(expr);
        if (typeof result !== "number" || !isFinite(result)) throw new Error();
        return String(Math.round(result * 1e10) / 1e10); // clean floating point
      } catch {
        return "Error";
      }
    }

    function parseExpression(input) {
      const src = input.replace(/\s+/g, "").replace(/×/g, "*").replace(/÷/g, "/");
      let pos = 0;
      const toRad = x => x * Math.PI / 180;
      const funcs = {
        sin: x => Math.sin(toRad(x)),
        cos: x => Math.cos(toRad(x)),
        tan: x => {
          if (Math.abs(((x % 180) + 180) % 180 - 90) < 1e-12) throw new Error("undefined");
          return Math.tan(toRad(x));
        },
        log: Math.log10,
        ln: Math.log,
        sqrt: Math.sqrt,
        "√": Math.sqrt
      };

      const peek = () => src[pos];
      const expect = ch => { if (src[pos] !== ch) throw new Error("expected " + ch); pos++; };

      // expr := term (('+'|'-') term)*
      function parseSum() {
        let v = parseTerm();
        while (peek() === "+" || peek() === "-") {
          const op = src[pos++];
          const r = parseTerm();
          v = op === "+" ? v + r : v - r;
        }
        return v;
      }
      // term := unary (('*'|'/'|'%') unary | implicit-multiply)*
      function parseTerm() {
        let v = parseUnary();
        for (;;) {
          const c = peek();
          if (c === "*" || c === "/" || c === "%") {
            pos++;
            const r = parseUnary();
            v = c === "*" ? v * r : c === "/" ? v / r : v % r;
          } else if (c !== undefined && /[(\dπ√a-z.]/i.test(c)) {
            v *= parseUnary(); // e.g. 2π, 3(4+1)
          } else {
            return v;
          }
        }
      }
      // unary := ('+'|'-') unary | power
      function parseUnary() {
        if (peek() === "-") { pos++; return -parseUnary(); }
        if (peek() === "+") { pos++; return parseUnary(); }
        return parsePower();
      }
      // power := primary ('^' unary)?   (right-associative)
      function parsePower() {
        const base = parsePrimary();
        if (peek() === "^") { pos++; return Math.pow(base, parseUnary()); }
        return base;
      }
      function parsePrimary() {
        const c = peek();
        if (c === "(") { pos++; const v = parseSum(); expect(")"); return v; }
        if (c === "π") { pos++; return Math.PI; }
        if (c === "√") { pos++; return funcs["√"](parsePrimaryOrUnaryArg()); }
        const num = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(src.slice(pos));
        if (num) { pos += num[0].length; return parseFloat(num[0]); }
        const word = /^[a-z]+/i.exec(src.slice(pos));
        if (word) {
          const name = word[0].toLowerCase();
          pos += word[0].length;
          if (name === "pi") return Math.PI;
          if (name === "e") return Math.E;
          if (!funcs[name]) throw new Error("unknown " + name);
          return funcs[name](parsePrimaryOrUnaryArg());
        }
        throw new Error("unexpected " + c);
      }
      function parsePrimaryOrUnaryArg() {
        if (peek() === "(") { pos++; const v = parseSum(); expect(")"); return v; }
        return parseUnary();
      }

      const value = parseSum();
      if (pos !== src.length) throw new Error("unexpected " + src[pos]);
      return value;
    }

    function insert(text) {
      const start = display.selectionStart;
      const end = display.selectionEnd;
      const value = display.value;
      display.value = value.slice(0, start) + text + value.slice(end);
      display.selectionStart = display.selectionEnd = start + text.length;
      display.focus();
    }

    card.querySelectorAll(".calc-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const val = btn.textContent;
        if (val === "C") {
          display.value = "";
        } else if (val === "=") {
          display.value = evaluate(display.value);
        } else if (val === "sin" || val === "cos" || val === "tan" || val === "√") {
          insert(val + "(");
        } else if (val === "π") {
          insert("π");
        } else {
          insert(val);
        }
      });
    });

    display.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        display.value = evaluate(display.value);
      } else if (e.key === "Escape") {
        e.preventDefault();
        display.value = "";
      }
    });
  }, 0);
  return card;
}

function createUnitsWidget() {
  const card = document.createElement("div");
  card.className = "widget-card";
  card.innerHTML = `
    <h4>Unit Converter</h4>
    <select id="unit-category" style="width:100%;margin-bottom:0.5rem;">
      <option value="length">Length</option>
      <option value="weight">Weight</option>
      <option value="temperature">Temperature</option>
    </select>
    <input type="number" id="unit-value" placeholder="Value" style="width:100%;margin-bottom:0.5rem;">
    <div style="display:flex;gap:0.5rem;margin-bottom:0.5rem;">
      <select id="unit-from"></select>
      <select id="unit-to"></select>
    </div>
    <div id="unit-result" style="font-weight:500;min-height:1.4em;"></div>
  `;

  const units = {
    length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.34, ft: 0.3048, in: 0.0254 },
    weight: { kg: 1, g: 0.001, mg: 0.000001, lb: 0.453592, oz: 0.0283495 },
    temperature: { C: "C", F: "F", K: "K" }
  };

  function populateUnits() {
    const cat = card.querySelector("#unit-category").value;
    const fromSel = card.querySelector("#unit-from");
    const toSel = card.querySelector("#unit-to");
    fromSel.innerHTML = toSel.innerHTML = "";
    Object.keys(units[cat]).forEach(u => {
      fromSel.innerHTML += `<option value="${u}">${u}</option>`;
      toSel.innerHTML += `<option value="${u}">${u}</option>`;
    });
  }

  function convert() {
    const cat = card.querySelector("#unit-category").value;
    const val = parseFloat(card.querySelector("#unit-value").value);
    const from = card.querySelector("#unit-from").value;
    const to = card.querySelector("#unit-to").value;
    if (isNaN(val)) {
      card.querySelector("#unit-result").textContent = "";
      return;
    }
    let result;
    if (cat === "temperature") {
      let celsius;
      if (from === "C") celsius = val;
      else if (from === "F") celsius = (val - 32) * 5/9;
      else celsius = val - 273.15;
      if (to === "C") result = celsius;
      else if (to === "F") result = celsius * 9/5 + 32;
      else result = celsius + 273.15;
    } else {
      const base = val * units[cat][from];
      result = base / units[cat][to];
    }
    card.querySelector("#unit-result").textContent = `${val} ${from} = ${result.toFixed(4)} ${to}`;
  }

  setTimeout(() => {
    populateUnits();
    card.querySelector("#unit-category").addEventListener("change", () => { populateUnits(); convert(); });
    card.querySelector("#unit-value").addEventListener("input", convert);
    card.querySelector("#unit-from").addEventListener("change", convert);
    card.querySelector("#unit-to").addEventListener("change", convert);
  }, 0);

  return card;
}
