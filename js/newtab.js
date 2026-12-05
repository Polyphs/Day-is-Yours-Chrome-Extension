// Day's Compass: the new tab.
"use strict";

const UI = { weekOff: 0, lens: 0, lastKey: null, sun: null };

/* ---------- Small helpers ---------- */

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.style.display = "block";
  clearTimeout(t._h); t._h = setTimeout(() => t.style.display = "none", 2600);
}

let lastFocus = null;
function modal(title, lead, body, actions) {
  lastFocus = document.activeElement;
  $("#mt").textContent = title;
  $("#mp").textContent = lead;
  $("#mp").hidden = !lead;
  $("#mb").innerHTML = body;
  $("#ma").innerHTML = actions.map((a, i) => `<button type="button" data-a="${i}" class="${a.pri ? "pri" : ""}">${esc(a.l)}</button>`).join("");
  $("#ma").onclick = e => {
    const b = e.target.closest("[data-a]");
    if (!b) return;
    const keep = actions[b.dataset.a].f();
    if (keep !== true) closeModal();
  };
  $("#modal").classList.add("open");
  ($("#mb textarea") || $("#mb input") || $("#ma button")).focus();
}
function closeModal() {
  $("#modal").classList.remove("open");
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
}
$("#modal").addEventListener("click", e => { if (e.target.id === "modal") closeModal(); });

function openDrawer(id) {
  $$(".drawer").forEach(d => d.classList.toggle("open", d.id === id));
  const d = id && $("#" + id);
  if (d) setTimeout(() => (d.querySelector("[data-tab][aria-selected=true]") || d.querySelector(".x")).focus(), 50);
}

const rec = () => dayRec(DB.today.date);
const changed = () => { touch(DB.today.date); save(); };

/* ---------- Sky, clock, greeting ---------- */

const LENS_NAMES = ["Days left in year", "Weeks left", "Hours left today", "% of year"];
const MESSAGES = [
  "Finish what you started. One clear task beats ten open ones.",
  "Small steps stacked daily still move mountains.",
  "The next hour is the one you can still shape.",
  "Do the one thing that makes the rest easier.",
  "Progress over perfection.",
  "Begin where you are. Use what you have.",
  "A calm start is a strong start.",
  "Make today count toward what matters.",
  "You don't need more time. You need a clear next step.",
  "Protect the first hour. It sets the tide for the day.",
  "Done is a gift to tomorrow.",
  "Say no to one thing so you can say yes to your 1.",
  "Rest is part of the plan.",
  "Little by little, the shore changes.",
  "Choose the task you'd be glad to have finished.",
  "Momentum is built, not found.",
  "Write it down, then let your mind be free.",
  "Notice what went well. It tends to happen again.",
  "Tidy one corner of your day.",
  "Your attention is the most valuable thing you spend.",
  "Start small. Start now.",
  "A short walk can untangle a long problem.",
  "Kind to yourself, firm with the plan.",
  "The tide comes in whether you watch or not. Act on what you can.",
  "One honest hour beats a busy day.",
  "Leave something easy for tomorrow's first minute.",
  "What would make today feel like a win?",
  "You are allowed to do fewer things, better.",
  "Breathe out. Then begin.",
  "The best plan is the one you'll actually follow."
];

function lensText(now, s) {
  const y = now.getFullYear(), diy = isLeap(y) ? 366 : 365, doy = dayOfYear(now);
  const wy = isoWeekYear(now), w = isoWeek(now), weeks = isoWeeksInYear(wy);
  const left = 1440 - minutesOf(now);
  switch (UI.lens) {
    case 1: { const wl = weeks - w; return `Week ${w} of ${weeks} · ${wl} week${wl === 1 ? "" : "s"} left`; }
    case 2: return `${Math.floor(left / 60)}h ${left % 60}m left today`;
    case 3: return `${Math.floor(100 * (doy - 1 + minutesOf(now) / 1440) / diy)}% of ${y} is behind you`;
    default: { const dl = diy - doy + 1; return `${dl} day${dl === 1 ? "" : "s"} left in ${y}`; }
  }
}

function renderSky() {
  const s = DB.settings, sun = sunState(), now = sun.now, m = sun.min;
  UI.sun = sun;
  applyTheme(sun.up);

  $("#clock").textContent = fmtMin(m);
  const per = PERIODS[periodIndex(m)];
  const nm = s.name.trim();
  $("#greet").textContent = per[3].replace("{n}", nm ? ", " + nm : "");
  const q = Math.floor(now.getMonth() / 3) + 1, wy = isoWeekYear(now);
  $("#dateLine").textContent = `${now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · Q${q} · Week ${isoWeek(now)} of ${isoWeeksInYear(wy)}`;
  $("#lens").textContent = lensText(now, s);
  $("#msg").textContent = MESSAGES[(dayOfYear(now) + now.getFullYear()) % MESSAGES.length];

  // Sun by day, moon by night.
  let p, label = [hm(sun.rise), hm(sun.set)];
  const up = sun.up;
  if (sun.polar) p = .5;
  else if (up) p = ((m - sun.rise + 1440) % 1440) / (((sun.set - sun.rise) + 1440) % 1440 || 1440);
  else { const night = 1440 - (((sun.set - sun.rise) + 1440) % 1440); p = ((m - sun.set + 1440) % 1440) / (night || 1440); label = [hm(sun.set), hm(sun.rise)]; }
  p = Math.min(1, Math.max(0, p));
  const x = (1 - p) ** 2 * 10 + 2 * (1 - p) * p * 260 + p * p * 510, y = (1 - p) ** 2 * 112 + 2 * (1 - p) * p * (-50) + p * p * 112;
  const phase = moonPhase();
  $("#orb").innerHTML = `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">` + (up ? `<circle r="10" fill="var(--coral)"/>` : moonSVG(phase, 11)) + "</g>";
  $("#lL").textContent = sun.polar ? "" : label[0];
  $("#lR").textContent = sun.polar ? "" : label[1];

  // Weather and nature card.
  const loc = sun.loc, wx = DB.weather;
  const liveOk = s.weatherOn && wx && loc && wx.key === loc.lat + "," + loc.lon && Date.now() - wx.at < 3 * 3600e3;
  const tc = c => s.unitF ? Math.round(c * 9 / 5 + 32) + "°F" : Math.round(c) + "°";
  $("#wxI").textContent = (up ? "☀" : "☾") + (liveOk ? " " + tc(wx.temp) : "");
  $("#city").textContent = loc ? loc.name : "Set your location";
  $("#locq").hidden = !!(loc && !loc.estimated);
  $("#lochint").hidden = !!(loc && !loc.estimated);
  const south = loc ? loc.lat < 0 : false;
  const sol = nextSolstice(now, south);
  const dl = ((sun.set - sun.rise) + 1440) % 1440;
  const rows = [];
  if (sun.polar) rows.push(["Sun", sun.polar === "day" ? "Up all day" : "Below the horizon all day"]);
  else rows.push(["Sunrise", fmtMin(sun.rise)], ["Sunset", fmtMin(sun.set)], ["Daylight", `${Math.floor(dl / 60)}h ${dl % 60}m`]);
  rows.push(["Moon", moonName(phase)], ["Season", seasonOf(now, south)], [sol.name, sol.days === 0 ? "today" : `in ${sol.days} day${sol.days === 1 ? "" : "s"}`]);
  if (liveOk) rows.unshift(["Weather", `${tc(wx.temp)} · ${weatherText(wx.code)}`]);
  else if (s.weatherOn) rows.unshift(["Weather", navigator.onLine ? "Loading…" : "Offline"]);
  if (!loc) rows.length = 0, rows.push(["Sun times", "Set your city to see them"]);
  $("#wxRows").innerHTML = rows.map(([a, b]) => `<span class="r"><span>${esc(a)}</span><b>${esc(b)}</b></span>`).join("");

  // Which ritual button glows now.
  const r = ringsOf(rec());
  $("#bAff").classList.toggle("due", m >= 240 && m < 660 && !r.rise);
  $("#bChk").classList.toggle("due", m >= 660 && m < 1080 && !r.high);
  $("#bRef").classList.toggle("due", m >= s.refAt && !r.ebb);

  // Visibility toggles from Settings.
  $("#wx").hidden = !s.showNature;
  $("#arc").style.visibility = s.showNature ? "" : "hidden";
  $("#openTools").hidden = !s.showTools;
  $("#weeks").hidden = !s.showWeeks;
  $("#d3").hidden = !s.showT3;
  $("#d5").hidden = !s.showT5;
  $(".tiers").classList.toggle("single", !s.showT3 || !s.showT5);
  $("#hide").checked = s.hideJournal;
}

function weatherText(code) {
  const map = { 0: "Clear", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast", 45: "Fog", 48: "Rime fog", 51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle", 56: "Freezing drizzle", 57: "Freezing drizzle", 61: "Light rain", 63: "Rain", 65: "Heavy rain", 66: "Freezing rain", 67: "Freezing rain", 71: "Light snow", 73: "Snow", 75: "Heavy snow", 77: "Snow grains", 80: "Rain showers", 81: "Rain showers", 82: "Violent showers", 85: "Snow showers", 86: "Heavy snow showers", 95: "Thunderstorm", 96: "Thunderstorm with hail", 99: "Thunderstorm with hail" };
  return map[code] || "Mixed";
}

// Live weather: only when the person turns it on. Sends the chosen city's
// coordinates (from the bundled list) to Open-Meteo, at most every 30 minutes.
let wxBusy = false;
async function refreshWeather(force) {
  const s = DB.settings, loc = place();
  if (!s.weatherOn || !loc || wxBusy) return;
  const key = loc.lat + "," + loc.lon;
  if (!force && DB.weather && DB.weather.key === key && Date.now() - DB.weather.at < 30 * 60e3) return;
  wxBusy = true;
  try {
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,weather_code`);
    const data = await res.json();
    if (data.current) {
      DB.weather = { at: Date.now(), key, temp: data.current.temperature_2m, code: data.current.weather_code };
      save();
    }
  } catch { /* stays offline */ }
  wxBusy = false;
  renderSky();
}

/* ---------- Today: 1-3-5 ---------- */

function tierHTML(list, n) {
  const word = n === "t3" ? "Major" : "Small";
  return list.map((x, i) => `<div class="task ${x.d ? "done" : ""}"><input type="checkbox" data-l="${n}" data-i="${i}" ${x.d ? "checked" : ""} aria-label="Mark ${word.toLowerCase()} task ${i + 1} done"><input type="text" class="ti" data-e="${n}" data-i="${i}" value="${esc(x.t)}" placeholder="${word} task ${i + 1}" aria-label="${word} task ${i + 1}" autocomplete="off"></div>`).join("");
}
function sums() {
  for (const [n, el] of [["t3", "#s3"], ["t5", "#s5"]]) {
    const list = DB.today[n];
    $(el).textContent = `${list.filter(x => x.d && x.t.trim()).length}/${list.filter(x => x.t.trim()).length} done`;
  }
}
function renderTasks() {
  const t = DB.today;
  const t1 = $("#t1");
  if (document.activeElement !== t1) t1.value = t.one.t;
  $("#c1").checked = t.one.d;
  $("#oneBox").classList.toggle("done", t.one.d);
  $("#l3").innerHTML = tierHTML(t.t3, "t3");
  $("#l5").innerHTML = tierHTML(t.t5, "t5");
  sums();
  $("#pc").textContent = DB.pending.length ? "(" + DB.pending.length + ")" : "";
}

document.addEventListener("input", e => {
  const el = e.target;
  if (el.id === "t1") { DB.today.one.t = el.value; recordDone(); changed(); return; }
  const n = el.dataset.e;
  if (n) { DB.today[n][el.dataset.i].t = el.value; sums(); recordDone(); changed(); }
});
document.addEventListener("change", e => {
  const el = e.target;
  if (el.id === "c1") {
    DB.today.one.d = el.checked;
    $("#oneBox").classList.toggle("done", el.checked);
    if (el.checked) { $("#oneBox").classList.add("flash"); setTimeout(() => $("#oneBox").classList.remove("flash"), 700); }
    recordDone(); changed(); renderWeeks(); return;
  }
  const l = el.dataset.l;
  if (l) { DB.today[l][el.dataset.i].d = el.checked; el.closest(".task").classList.toggle("done", el.checked); sums(); recordDone(); changed(); renderWeeks(); }
});
// Enter moves to the next task.
document.addEventListener("keydown", e => {
  if (e.key === "Enter" && (e.target.id === "t1" || e.target.classList.contains("ti"))) {
    e.preventDefault();
    const all = $$("#t1, .tiers details:not([hidden]) .ti").filter(x => x.offsetParent !== null);
    const i = all.indexOf(e.target);
    (all[i + 1] || all[0]).focus();
  }
});

/* ---------- Daily ritual and tide rings ---------- */

function renderRings() {
  const r = ringsOf(rec());
  let s = "";
  RINGS.forEach(([k, , , c], i) => {
    const rad = 50 - i * 14;
    s += `<circle cx="60" cy="60" r="${rad}" fill="none" stroke="var(--line)" stroke-width="10"/>` + (r[k] ? `<circle cx="60" cy="60" r="${rad}" fill="none" stroke="${c}" stroke-width="10"/>` : "");
  });
  const n = Object.values(r).filter(Boolean).length;
  s += `<text x="60" y="66" text-anchor="middle" style="font-family:var(--fd)" font-size="18" fill="var(--ink)">${n}/3</text>`;
  $("#ringsvg").innerHTML = s;
  [["rise", "#bAff"], ["high", "#bChk"], ["ebb", "#bRef"]].forEach(([k, id]) => $(id).classList.toggle("on", r[k]));
  $("#rl").innerHTML = RINGS.map(([k, n, d, c]) => `<button type="button" data-ring="${k}"><span class="dot" style="background:${r[k] ? c : "transparent"};border:2px solid ${c}"></span><span><b>${n}</b><br><span style="color:var(--soft)">${d}</span></span></button>`).join("");
}

function ringClick(e) {
  const b = e.target.closest("[data-ring]");
  if (!b) return;
  ({ rise: openAffirm, high: openCheck, ebb: openReflect })[b.dataset.ring]();
}
$("#rl").addEventListener("click", ringClick);
$(".acts").addEventListener("click", ringClick);

function afterRitual() { changed(); renderRings(); renderSky(); renderWeeks(); }

// Starter lines shown in the ritual boxes until the person saves their own.
// One line per weekday, indexed Sunday (0) to Saturday (6), so each day reads a
// little differently and the set repeats every week. Themes: Tue and Thu focus on
// wellbeing, Wed takes stock of relationships.
const STARTERS = {
  aff: [
    "Today is my day. I will rest and begin again.",
    "Today is my day. I am going to do my best.",
    "This day is mine. I will care for my body and mind.",
    "Today is my day. I will make time for the people I love.",
    "I own this day. I will be kind to myself as I work.",
    "Today is my day. I will finish the week strong.",
    "Today is mine. I will spend it well."
  ],
  check: [
    "I will make time for what truly matters today.",
    "I will complete what is important today.",
    "I will pause, breathe and look after my wellbeing today.",
    "I will reach out to someone who matters to me today.",
    "I will take a break, move my body and drink enough water today.",
    "I will close out what is important before the week ends.",
    "I will do what matters today and let the rest wait."
  ],
  ref: [
    "Today was my day. I am ready for the week ahead.",
    "Today was my day. I will do better tomorrow.",
    "Today was my day. I looked after myself, and I will again tomorrow.",
    "Today was my day. I am grateful for the people in my life.",
    "Today was my day. I will rest and be gentle with myself tonight.",
    "Today was my day. I am proud of this week.",
    "Today was my day. I will rest well and begin again."
  ]
};
// Uses the day being recorded (local date), so the line matches the date shown.
const starter = kind => STARTERS[kind][dateOfKey(DB.today.date).getDay()];

function openAffirm() {
  modal("Rising tide", "Start the stack: one line for who you are today.", `<textarea id="ta" aria-label="Affirmation" >${esc(rec().aff || starter("aff"))}</textarea>`,
    [{ l: "Later", f: () => {} }, { l: "Save affirmation", pri: 1, f: () => { rec().aff = $("#ta").value; afterRitual(); } }]);
}
function openCheck() {
  let pick = rec().feel || "";
  const chips = () => Object.values(FEELINGS).map(r => `<div class="frow">${r.map(f => `<button type="button" class="fchip" data-f="${f}" aria-pressed="${f === pick}">${f}</button>`).join("")}</div>`).join("");
  modal("Check in", "How are you feeling right now? There is no right answer.",
    `<div id="fc" role="group" aria-label="Feelings">${chips()}</div><textarea id="ta" aria-label="Note" placeholder="How is the day going so far? (optional)">${esc(rec().feelNote || starter("check"))}</textarea><p id="heard" class="heard" aria-live="polite">${pick ? esc(HEARD[pick]) : ""}</p>`,
    [{ l: "Later", f: () => {} }, { l: "Save check-in", pri: 1, f: () => { const r = rec(); r.feel = pick; r.feelNote = $("#ta").value; afterRitual(); } }]);
  $("#fc").onclick = e => {
    const b = e.target.closest("[data-f]");
    if (!b) return;
    pick = pick === b.dataset.f ? "" : b.dataset.f;
    $("#fc").innerHTML = chips();
    $("#heard").textContent = pick ? HEARD[pick] : "";
    const again = $(`#fc [data-f="${b.dataset.f}"]`); if (again) again.focus();
  };
}
function openReflect() {
  modal("Ebb tide", "Close the day. What went well, and what will you carry into tomorrow?", `<textarea id="ta" aria-label="Reflection">${esc(rec().ref || starter("ref"))}</textarea>`,
    [{ l: "Later", f: () => {} }, { l: "Save reflection", pri: 1, f: () => { rec().ref = $("#ta").value; afterRitual(); } }]);
}

/* ---------- Week view ---------- */

function dayMark(d, todayD) {
  const k = keyOf(d), r = DB.days[k];
  if (+d === +todayD) { const n = ringCount(rec()); return `<polygon points="11,2 20,19 2,19" fill="var(--coral)" opacity="${.4 + .2 * n}"/>`; }
  if (d > todayD) return `<circle cx="11" cy="11" r="8" fill="none" stroke="var(--faint)" stroke-width="1.5"/>`;
  const n = ringCount(r);
  if (n === 3) return `<circle cx="11" cy="11" r="9" fill="var(--sea)"/>`;
  if (n) return `<circle cx="11" cy="11" r="9" fill="none" stroke="var(--sea)" stroke-width="1.5"/><circle cx="11" cy="11" r="${3 + n * 2}" fill="var(--sea)"/>`;
  return `<circle cx="11" cy="11" r="2.5" fill="var(--faint)"/>`;
}

function weekStart(d, sun0) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - (sun0 ? x.getDay() : (x.getDay() + 6) % 7)); return x; }

function renderWeeks() {
  const s = DB.settings, today = dateOfKey(DB.today.date), st0 = weekStart(today, s.sun0);
  let h = "<span></span>" + (s.sun0 ? ["S", "M", "T", "W", "T", "F", "S"] : ["M", "T", "W", "T", "F", "S", "S"]).map(x => `<span aria-hidden="true">${x}</span>`).join("");
  for (let w = -2; w <= 2; w++) {
    const st = addDays(st0, (w + UI.weekOff) * 7);
    const wn = isoWeek(s.sun0 ? addDays(st, 1) : st);
    h += `<div class="wk ${w + UI.weekOff === 0 ? "cur" : ""}"><span class="wn cell">W${wn}</span>`;
    for (let i = 0; i < 7; i++) {
      const d = addDays(st, i);
      h += `<span class="cell" tabindex="0" data-d="${keyOf(d)}" aria-label="${d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}"><svg viewBox="0 0 22 22" aria-hidden="true">${dayMark(d, today)}</svg></span>`;
    }
    h += "</div>";
  }
  $("#grid").innerHTML = h;
}
$("#up").onclick = () => { UI.weekOff--; renderWeeks(); };
$("#down").onclick = () => { UI.weekOff++; renderWeeks(); };

const tip = $("#tip");
function dayTip(el) {
  const k = el.dataset.d, d = dateOfKey(k), today = dateOfKey(DB.today.date), hide = DB.settings.hideJournal;
  let h = `<b>${d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" })}</b><br>`;
  if (d > today) h += "Ahead. Nothing planned yet.";
  else {
    const r = DB.days[k] || {}, rg = ringsOf(r), n = ringCount(r);
    const parts = [rg.rise && "Affirm", rg.high && "Check-in", rg.ebb && "Reflect"].filter(Boolean);
    h += n ? `Tide rings: ${n}/3 (${parts.join(", ")})<br>` : "A quiet day: no affirmation, check-in or reflection.<br>";
    if (hide && n) h += "<i>Journal hidden</i><br>";
    else {
      if (rg.rise) h += `Affirmation: ${esc(r.aff)}<br>`;
      if (rg.high) h += `Feeling: ${esc(r.feel || "(note only)")}${r.feelNote && r.feelNote.trim() ? " · " + esc(r.feelNote) : ""}<br>`;
      if (rg.ebb) h += `Reflection: ${esc(r.ref)}<br>`;
    }
    const done = (r.done || []).concat(r.doneArchive || []);
    h += done.length ? `Done: ${done.map(esc).join(", ")}` : (n ? "" : "Nothing recorded, and that's okay.");
  }
  tip.innerHTML = h;
  tip.style.display = "block";
  const o = el.getBoundingClientRect();
  tip.style.left = Math.max(8, Math.min(o.left, innerWidth - 290)) + "px";
  const below = o.bottom + 6, th = tip.offsetHeight;
  tip.style.top = (below + th > innerHeight ? Math.max(8, o.top - th - 6) : below) + "px";
}
const hideTip = () => tip.style.display = "none";
$("#grid").addEventListener("mouseover", e => { const c = e.target.closest("[data-d]"); c ? dayTip(c) : hideTip(); });
$("#grid").addEventListener("focusin", e => { const c = e.target.closest("[data-d]"); if (c) dayTip(c); });
$("#grid").addEventListener("mouseleave", hideTip);
$("#grid").addEventListener("focusout", hideTip);
$("#grid").addEventListener("keydown", e => {
  const c = e.target.closest("[data-d]");
  if (!c) return;
  const cells = $$("#grid [data-d]"), i = cells.indexOf(c);
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
  if (step && cells[i + step]) { e.preventDefault(); cells[i + step].focus(); }
});
$("#hide").addEventListener("change", e => { DB.settings.hideJournal = e.target.checked; hideTip(); save(); if (typeof renderSettings === "function") renderSettings(); });

/* ---------- Pending drawer ---------- */

function renderPending() {
  const key = DB.today.date;
  $("#plist").innerHTML = DB.pending.map((p, i) => {
    const left = PENDING_DAYS - Math.max(0, daysBetween(p.since, key));
    return `<div class="pend"><div>${esc(p.t)}</div><small class="${left <= 1 ? "soon" : ""}">${left <= 1 ? "Leaves tomorrow" : "Leaves in " + left + " days"}</small><div class="pick" role="group" aria-label="Bring back as">${["1", "3", "5"].map(t => `<button type="button" data-p="${i}" data-t="${t}" aria-label="Bring back into your ${t}">${t}</button>`).join("")}</div></div>`;
  }).join("") || '<p class="note">Nothing pending. A clean slate.</p>';
  $("#pc").textContent = DB.pending.length ? "(" + DB.pending.length + ")" : "";
}

// A task taken out of today: finished ones stay counted as done, open ones go back to Pending.
function sendBack(task) {
  if (!task.t.trim()) return;
  if (task.d) { const r = rec(); (r.doneArchive = r.doneArchive || []).push(task.t.trim()); }
  else DB.pending.push({ t: task.t.trim(), since: DB.today.date });
}

$("#plist").addEventListener("click", e => {
  const b = e.target.closest("[data-p]");
  if (!b) return;
  const i = +b.dataset.p, tier = b.dataset.t, task = DB.pending[i];
  const done = () => { recordDone(); changed(); renderTasks(); renderPending(); renderWeeks(); };
  const take = () => DB.pending.splice(DB.pending.indexOf(task), 1);
  if (tier === "1") {
    const cur = DB.today.one;
    const place1 = () => { take(); sendBack(cur); DB.today.one = { t: task.t, d: false }; done(); };
    if (!cur.t.trim()) { place1(); return; }
    modal("Swap your 1?", cur.d ? `"${cur.t}" is done and stays counted.` : `"${cur.t}" will go back to Pending.`, "", [{ l: "Cancel", f: () => {} }, { l: "Make it my 1", pri: 1, f: place1 }]);
    return;
  }
  const n = tier === "3" ? "t3" : "t5", list = DB.today[n];
  const place = j => { take(); sendBack(list[j]); list[j] = { t: task.t, d: false }; done(); };
  const free = list.findIndex(x => !x.t.trim());
  if (free >= 0) { place(free); return; }
  modal(`Your ${tier} is full`, "Choose one to swap out. Open tasks go back to Pending, done ones stay counted. Nothing is deleted.", "",
    list.map((x, j) => ({ l: x.t + (x.d ? " (done)" : ""), f: () => place(j) })).concat([{ l: "Cancel", f: () => {} }]));
});

/* ---------- Drawers and wiring ---------- */

$("#openPend").onclick = () => { renderPending(); openDrawer("pend"); };
$("#openTools").onclick = () => { renderTools(); openDrawer("tools"); };
$("#openSet").onclick = () => { renderSettings(); openDrawer("set"); };
document.addEventListener("click", e => { if (e.target.closest("[data-close]")) openDrawer(""); });
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  if ($("#modal").classList.contains("open")) closeModal();
  else openDrawer("");
});
$("#lens").onclick = () => { UI.lens = (UI.lens + 1) % LENS_NAMES.length; renderSky(); };
document.addEventListener("click", e => {
  if (e.target.id === "setLoc") { settingsTab = "Widgets"; renderSettings(); openDrawer("set"); setTimeout(() => $("#sCity") && $("#sCity").focus(), 350); }
});

onSaved(status => { $("#status").textContent = status; });

function renderAll() { renderSky(); renderTasks(); renderRings(); renderWeeks(); renderPending(); }

// Keep the page current, and start a fresh day at midnight in the chosen time zone.
function tick() {
  const key = todayKey();
  if (key !== UI.lastKey) {
    UI.lastKey = key;
    if (rollover()) { save(); renderAll(); }
  }
  renderSky();
}

// Another open tab saved: pick up its changes.
if (hasChrome && chrome.storage.onChanged) {
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area !== "local" || document.hasFocus()) return;
    if (ch.today || ch.days || ch.pending || ch.settings) {
      if (ch.settings) DB.settings = { ...DEFAULT_SETTINGS, ...ch.settings.newValue };
      if (ch.today) DB.today = ch.today.newValue || DB.today;
      if (ch.days) DB.days = ch.days.newValue || {};
      if (ch.pending) DB.pending = ch.pending.newValue || [];
      renderAll();
    }
  });
}

(async function init() {
  await loadDB();
  UI.lens = DB.settings.lens || 0;
  UI.lastKey = todayKey();
  rollover();
  countVisit();
  save();
  renderAll();
  refreshWeather();
  setInterval(tick, 15000);
  setInterval(refreshWeather, 30 * 60e3);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
  if (location.hash === "#settings") { renderSettings(); openDrawer("set"); }
  if (!DB.today.one.t) $("#t1").focus();
})();
