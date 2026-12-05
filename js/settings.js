// Day's Compass: Settings panel. Every control applies instantly; there is no Save button.
"use strict";

let settingsTab = "General";

const sw = (id, on) => `<label class="sw2"><input type="checkbox" id="${id}" ${on ? "checked" : ""}><span></span></label>`;
const segs = (id, opts, val) => `<div class="segs" id="${id}" role="group">${opts.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${String(v) === String(val)}">${l}</button>`).join("")}</div>`;
const fld = (label, ctl, help, forId) => `<div class="fld"><span>${forId ? `<label for="${forId}">${label}</label>` : label}${help ? `<small>${help}</small>` : ""}</span>${ctl}</div>`;

const SETTINGS_TABS = {
  General: () => {
    const s = DB.settings;
    return fld("Your name", `<input type="text" id="sName" value="${esc(s.name)}" placeholder="Optional" autocomplete="off">`, "Used in your greeting.", "sName") +
      fld("Clock", segs("sClock", [[1, "24 hour"], [0, "12 hour"]], +s.h24)) +
      fld("Week starts", segs("sWeek", [[0, "Monday"], [1, "Sunday"]], +s.sun0)) +
      fld("Time lens", `<select id="sLens">${LENS_NAMES.map((l, i) => `<option value="${i}" ${i === s.lens ? "selected" : ""}>${l}</option>`).join("")}</select>`, "Tap the countdown on the new tab to cycle.", "sLens") +
      fld("Time zone", `<input type="text" id="sTz" list="tzList" value="${esc(s.tz)}" placeholder="Automatic: ${esc(SYSTEM_TZ)}" autocomplete="off">`, "Leave empty to follow your computer. Your day starts at midnight here.", "sTz");
  },
  Appearance: () => {
    const s = DB.settings;
    const card = n => {
      const t = THEMES[n], v = t.v;
      return `<button type="button" class="tcard" data-th="${n}" aria-pressed="${n === s.theme}"><div class="pv" style="background:linear-gradient(180deg,${v.bg1},${v.bg2});color:${v.ink}"><b style="font-family:${t.f[0]};font-weight:${t.f[2]}">9:41</b><i style="background:${v.sea}"></i><i style="background:${v.coral}"></i></div><span style="background:${v.bg2};color:${v.ink};font-family:${t.f[1]}">${n} · ${t.fl}</span></button>`;
    };
    const names = Object.keys(THEMES);
    const own = THEMES[s.theme] || THEMES.Lagoon;
    return `<div class="themes"><h3>Light</h3><div class="tgrid">${names.filter(n => THEMES[n].l).map(card).join("")}</div><h3>Dark</h3><div class="tgrid">${names.filter(n => !THEMES[n].l).map(card).join("")}</div></div>` +
      fld("Follow the sun", sw("sFollow", s.follow), `Switches to the colours of ${own.pair} between ${own.l ? "sunset and sunrise" : "sunrise and sunset"}. Your font style stays the same.`, "sFollow") +
      `<div class="hack"><button type="button" id="hackBtn">Hack the app</button>${s.custom ? `<button type="button" id="hackReset">Reset to ${esc(s.custom.base)}</button>` : ""}<small>${s.custom ? "Custom edits are on top of " + esc(s.custom.base) + (s.follow ? " (its paired theme stays as designed)" : "") + ". Picking any theme removes them." : "For tinkerers: edit the colour variables behind your theme."}</small></div>`;
  },
  Today: () => {
    const s = DB.settings;
    return fld("Show the 3 major tasks", sw("sT3", s.showT3), "", "sT3") +
      fld("Show the 5 small tasks", sw("sT5", s.showT5), "", "sT5") +
      fld("Reflection reminder from", `<input type="time" id="sRef" value="${hm(s.refAt)}">`, "The Reflect button glows after this time.", "sRef") +
      fld("Pending tasks", `<span style="color:var(--soft)">Kept 3 days, max 24</span>`, "Every day starts fresh. Unfinished tasks wait in Pending.");
  },
  Widgets: () => {
    const s = DB.settings, est = cityForTimeZone(activeTz());
    return fld("Your location", `<input type="text" id="sCity" list="cityList" value="${esc(s.city)}" placeholder="${est ? "Estimated: " + esc(est[0]) : "Choose a city"}" autocomplete="off">`, "Estimated from your time zone, so a VPN cannot change it. Picked from a city list inside the app: nothing is sent anywhere.", "sCity") +
      fld("Live weather", sw("sWx", s.weatherOn), "Off by default. When on, your city's position on the map (not your GPS location) is sent to Open-Meteo to get the temperature.", "sWx") +
      fld("Temperature", segs("sUnit", [[0, "°C"], [1, "°F"]], +s.unitF)) +
      fld("Sun, moon and season", sw("sNat", s.showNature), "Worked out on your device from your city. No internet needed.", "sNat") +
      fld("Tools drawer", sw("sTools", s.showTools), "", "sTools") +
      fld("Week view", sw("sWeeks", s.showWeeks), "", "sWeeks");
  },
  "Data & privacy": () => {
    const s = DB.settings;
    const st = (on, t) => `<b style="color:${on ? "var(--coral)" : "var(--sea)"}">${on ? "On" : "Off"}</b>${t}`;
    return `<div class="priv"><p class="plead">By default, nothing about you is sent to us or to anyone else. We have no servers and no accounts.</p>
      <h3>Stays on this device</h3><ul><li>Your tasks, journal, check-ins and settings.</li><li>Sunrise, sunset, moon and season are worked out here, offline.</li><li>Fonts are part of the extension, so none are downloaded.</li></ul>
      <h3>Only if you turn it on</h3><ul>
      <li>${st(s.syncOn, " · Chrome Sync.")} Copies your settings, tasks and journal to your own Google account so they appear on your other computers. It only works if sync is on in Chrome.</li>
      <li>${st(s.weatherOn, " · Live weather.")} Sends your city's map position to Open-Meteo (open-meteo.com) to get the temperature. Like any website, they see your internet address.</li>
      <li><b style="color:var(--sea)">On request</b> · Currency rates. Only when you press Convert, the currency code (for example USD) is sent to ExchangeRate-API.</li></ul>
      <h3>Never</h3><ul><li>No analytics, ads or tracking.</li><li>We never see, sell or share your data. We can't read your journal.</li></ul></div>` +
      fld("Use Chrome Sync", sw("sSync", s.syncOn), "Off keeps everything on this device only.", "sSync") +
      fld("Hide journal in previews", sw("sHide", s.hideJournal), "Week view and Reports show the day without your words.", "sHide") +
      fld("Back up", `<button type="button" class="dbtn" id="sExport">Export JSON</button>`) +
      fld("Start over", `<button type="button" class="dbtn danger" id="sClear">Clear all data</button>`);
  }
};

function renderSettings() {
  const dl = $("#cityList");
  if (!dl.childElementCount) dl.innerHTML = CITIES.map(c => `<option value="${esc(cityId(c))}">`).join("");
  fillTzList();
  $("#stabs").innerHTML = Object.keys(SETTINGS_TABS).map(k => `<button type="button" role="tab" aria-selected="${k === settingsTab}" data-tab="${k}">${k}</button>`).join("");
  $("#spane").innerHTML = SETTINGS_TABS[settingsTab]();
}

$("#stabs").addEventListener("click", e => {
  const b = e.target.closest("[data-tab]");
  if (b) { settingsTab = b.dataset.tab; renderSettings(); $(`#stabs [data-tab="${settingsTab}"]`).focus(); }
});

const P = $("#spane");
P.addEventListener("input", e => {
  const t = e.target, s = DB.settings;
  if (t.id === "sName") { s.name = t.value; renderSky(); save(); }
});
P.addEventListener("change", e => {
  const t = e.target, id = t.id, s = DB.settings;
  const flags = { sFollow: "follow", sT3: "showT3", sT5: "showT5", sNat: "showNature", sTools: "showTools", sWeeks: "showWeeks", sHide: "hideJournal" };
  if (flags[id]) s[flags[id]] = t.checked;
  if (id === "sLens") { s.lens = +t.value; UI.lens = s.lens; }
  if (id === "sRef" && t.value) { const [h, m] = t.value.split(":").map(Number); s.refAt = h * 60 + m; }
  if (id === "sTz") {
    const z = t.value.trim();
    if (z) { try { new Intl.DateTimeFormat("en", { timeZone: z }); } catch { toast("Unknown time zone: " + z); t.value = s.tz; return; } }
    s.tz = z === SYSTEM_TZ ? "" : z;
    if (rollover()) renderAll();
    UI.lastKey = todayKey();
  }
  if (id === "sCity") {
    const v = t.value.trim();
    if (v && !findCity(v)) {
      const q = v.toLowerCase(), c = CITIES.find(c => c[0].toLowerCase() === q || cityId(c).toLowerCase() === q);
      if (!c) { toast("Pick a city from the list"); t.value = s.city; return; }
      t.value = cityId(c);
    }
    s.city = t.value.trim();
    refreshWeather(true);
  }
  if (id === "sWx") { s.weatherOn = t.checked; if (t.checked) refreshWeather(true); }
  if (id === "sSync") {
    s.syncOn = t.checked;
    toast(t.checked ? "Syncing through your Google account" : "Everything now stays on this device");
  }
  save(); renderAll();
  if (["sFollow", "sSync", "sWx"].includes(id)) renderSettings();
});
P.addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;
  const s = DB.settings, g = b.closest(".segs");
  if (g) {
    const v = +b.dataset.v;
    if (g.id === "sClock") s.h24 = !!v;
    if (g.id === "sWeek") s.sun0 = !!v;
    if (g.id === "sUnit") s.unitF = !!v;
    save(); renderAll(); renderSettings();
    const again = $(`#${g.id} [data-v="${v}"]`); if (again) again.focus();
    return;
  }
  if (b.dataset.th) { s.theme = b.dataset.th; s.custom = null; save(); renderSky(); renderSettings(); $(`[data-th="${s.theme}"]`).focus(); return; }
  if (b.id === "hackReset") { s.custom = null; save(); renderSky(); renderSettings(); toast("Back to " + s.theme); }
  if (b.id === "hackBtn") openHack();
  if (b.id === "sExport") exportJSON();
  if (b.id === "sClear") {
    modal("Clear all data?", "This deletes your tasks, journal and history on this device and in Chrome Sync. It cannot be undone. Export a backup first if you might want it.", "",
      [{ l: "Cancel", f: () => {} }, { l: "Clear everything", pri: 1, f: async () => { await clearAllData(); location.reload(); } }]);
  }
});

function openHack() {
  const s = DB.settings, base = s.theme, cur = Object.assign({}, THEMES[base].v, s.custom && s.custom.base === base ? s.custom.v : {});
  modal("Hack the app", "Edit the colour variables behind " + base + ". Changes apply when you press Apply. Picking a theme later resets them.",
    `<textarea id="cssEd" spellcheck="false" aria-label="Theme colour variables">:root {\n${Object.entries(cur).map(([k, v]) => `  --${k}: ${v};`).join("\n")}\n}</textarea>`,
    [{ l: "Cancel", f: () => {} },
     { l: "Reset to " + base, f: () => { s.custom = null; save(); renderSky(); renderSettings(); } },
     { l: "Apply", pri: 1, f: () => {
        const v = {};
        $("#cssEd").value.replace(/--([a-z0-9-]+)\s*:\s*([^;\n]+);/gi, (_, k, val) => { if (k in THEMES[base].v && CUSTOM_VALUE.test(val)) v[k] = val.trim(); });
        s.custom = { base, v }; save(); renderSky(); renderSettings(); toast("Custom colours applied");
      } }]);
}

function exportJSON() {
  const data = { app: "Day's Compass", version: 2, exportedAt: new Date().toISOString(), settings: DB.settings, today: DB.today, pending: DB.pending, days: DB.days, notes: DB.notes };
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url; a.download = `days-compass-backup-${DB.today.date}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast("Backup downloaded");
}
