// Day's Compass: Reports, drawn from the data on this device.
"use strict";

const MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const PNAMES = PERIODS.map(p => p[2]);
let TODAY, YEAR, Y0, days = [], range = 12, curMonth = 0;

// One entry per day of the current year.
function buildDays() {
  days = [];
  for (let d = new Date(Y0); d.getFullYear() === YEAR; d = addDays(d, 1)) {
    const k = keyOf(d), r = DB.days[k] || {}, past = d <= TODAY, rg = ringsOf(r);
    const done = (r.done || []).length + (r.doneArchive || []).length;
    days.push({
      d, k, past, rings: [rg.rise, rg.high, rg.ebb], n: past ? ringCount(r) : 0,
      aff: rg.rise ? r.aff : null, feel: r.feel || null, feelNote: r.feelNote || "", ref: rg.ebb ? r.ref : null,
      doneList: (r.done || []).concat(r.doneArchive || []), done, carried: r.carried || 0, pruned: r.pruned || 0,
      per: r.per || [0, 0, 0, 0, 0, 0], one: !!r.one, oneSet: !!r.oneSet, any: !!DB.days[k]
    });
  }
}
const isToday = x => +x.d === +TODAY;
// Days in range, from earlier this year too when the range crosses New Year.
function windowDays() {
  const from = addDays(TODAY, -range * 7 + 1), out = [];
  for (let d = new Date(from); d <= TODAY; d = addDays(d, 1)) {
    if (d.getFullYear() === YEAR) { out.push(days[dayOfYear(d) - 1]); continue; }
    const k = keyOf(d), r = DB.days[k] || {}, rg = ringsOf(r);
    out.push({ d: new Date(d), k, past: true, rings: [rg.rise, rg.high, rg.ebb], n: ringCount(r), feel: r.feel || null, done: (r.done || []).length + (r.doneArchive || []).length, carried: r.carried || 0, pruned: r.pruned || 0, per: r.per || [0, 0, 0, 0, 0, 0], one: !!r.one, oneSet: !!r.oneSet, any: !!DB.days[k] });
  }
  return out;
}
const pct = (a, b) => b ? Math.round(100 * a / b) : 0;

function kpis() {
  const w = windowDays(), st = w.filter(x => x.n === 3).length, set = w.filter(x => x.oneSet).length;
  let best = 0, cur = 0, miss = 0;
  for (const x of days.filter(x => x.past)) {
    if (x.n === 3) { cur++; miss = 0; } else if (++miss > 2) { cur = 0; miss = 0; }
    best = Math.max(best, cur);
  }
  const pr = w.slice(-7).reduce((a, x) => a + x.pruned, 0);
  $("#kpis").innerHTML = [[st, "stacked days in range"], [set ? pct(w.filter(x => x.one).length, set) + "%" : "–", "of days you finished your 1"], [best, "longest stack (2 missed days allowed)"], [pr, "tasks pruned this week"]]
    .map(([b, s]) => `<div class="kpi"><b>${b}</b><span>${s}</span></div>`).join("");
}

function kelp() {
  const el = $("#kelp");
  const draw = () => {
    const W = el.clientWidth, H = el.clientHeight, base = H - 42, colW = W / 12;
    let s = `<defs><linearGradient id="wat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--sea)" stop-opacity=".05"/><stop offset="1" stop-color="var(--sea)" stop-opacity=".22"/></linearGradient></defs><rect width="${W}" height="${base}" fill="url(#wat)" rx="12"/><path d="M0 ${base} Q ${W / 4} ${base - 8} ${W / 2} ${base} T ${W} ${base} V ${H} H 0Z" fill="var(--sand)"/>`;
    for (let m = 0; m < 12; m++) {
      const md = days.filter(x => x.d.getMonth() === m && x.past), grow = md.filter(x => x.n >= 2), stk = md.filter(x => x.n === 3), one = md.filter(x => x.n === 1).length;
      const cx = colW * m + colW / 2, h = (base - 24) * (grow.length / 31), top = base - h;
      for (let j = 0; j < Math.min(one, 14); j++) { const a = (j / 13) * Math.PI, len = 10 + (j % 4) * 3; s += `<path d="M${cx} ${base - 2} q ${Math.cos(a) * len * .6} 5 ${Math.cos(a) * len} ${9 + Math.sin(a) * 5}" stroke="var(--kelp)" stroke-width="2.2" fill="none" stroke-linecap="round"/>`; }
      if (grow.length) s += `<path d="M${cx} ${base} C ${cx - 6} ${base - h * .35}, ${cx + 6} ${base - h * .7}, ${cx} ${top}" stroke="var(--kelp)" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      grow.forEach((x, i) => {
        const t = (i + 1) / (grow.length + 1), y = base - h * t, side = i % 2 ? 1 : -1, len = Math.min(colW * .42, 22);
        if (x.n === 3) s += `<path class="leaf" style="animation-delay:${-(i * .4)}s" d="M${cx} ${y} q ${side * len * .5} ${-len * .45} ${side * len} ${-len * .15} q ${-side * len * .45} ${len * .35} ${-side * len} ${len * .15}Z" fill="var(--kelp)" opacity="${.55 + .45 * t}"/>`;
        else s += `<circle cx="${cx + side * 5}" cy="${y}" r="3.6" fill="var(--float)" stroke="var(--kelp)" stroke-width="1"/>`;
      });
      s += `<text x="${cx}" y="${H - 8}" text-anchor="middle" font-size="12" fill="var(--soft)">${W < 520 ? MN[m][0] : MN[m]}</text>`;
      if (grow.length && W >= 520) s += `<text x="${cx}" y="${top - 8}" text-anchor="middle" font-size="12" style="font-family:var(--fd)" fill="var(--ink)">${grow.length}</text>`;
      s += `<rect x="${cx - colW / 2}" y="0" width="${colW}" height="${H}" fill="transparent" data-m="${m}" data-k="${stk.length}" data-f="${grow.length - stk.length}" data-o="${one}" data-t="${md.length}"/>`;
    }
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}">${s}</svg>`;
  };
  new ResizeObserver(draw).observe(el);
}

function mark(x) {
  if (isToday(x)) return `<polygon points="11,2 20,19 2,19" fill="var(--coral)"/>`;
  if (!x.past) return `<circle cx="11" cy="11" r="8" fill="none" stroke="var(--faint)" stroke-width="1.5"/>`;
  if (x.n === 3) return `<circle cx="11" cy="11" r="9" fill="var(--sea)"/>`;
  if (x.n) return `<circle cx="11" cy="11" r="9" fill="none" stroke="var(--sea)" stroke-width="1.5"/><circle cx="11" cy="11" r="${2 + x.n * 2}" fill="var(--sea)"/>`;
  return `<circle cx="11" cy="11" r="2.5" fill="var(--faint)"/>`;
}

// Calendar layout: days left to right, weeks top to bottom.
function vgrid() {
  const sun0 = DB.settings.sun0, off = sun0 ? Y0.getDay() : (Y0.getDay() + 6) % 7;
  $("#vhead").innerHTML = "<span></span>" + (sun0 ? ["S", "M", "T", "W", "T", "F", "S"] : ["M", "T", "W", "T", "F", "S", "S"]).map(x => `<span>${x}</span>`).join("");
  let h = "";
  for (let w = 0; w * 7 - off < days.length; w++) {
    const st = addDays(Y0, w * 7 - off);
    const wk = [...Array(7)].map((_, i) => addDays(st, i));
    const first = wk.find(d => d.getDate() === 1 && d.getFullYear() === YEAR);
    const lab = first || w === 0 ? `<b>${MN[(first || Y0).getMonth()]}</b>` : "";
    h += `<div class="vrow"><span class="lab">${lab}<span>W${isoWeek(sun0 ? addDays(st, 1) : st)}</span></span>`;
    wk.forEach((d, i) => {
      const idx = w * 7 + i - off, x = days[idx];
      if (!x) { h += `<span class="vc out"></span>`; return; }
      const m = d.getMonth(), cls = m === TODAY.getMonth() ? "cur" : (m % 2 ? "alt" : "");
      h += `<span class="vc ${cls}" tabindex="0" data-i="${idx}" aria-label="${d.toDateString()}"><span class="dn">${d.getDate()}</span><svg viewBox="0 0 22 22" aria-hidden="true">${mark(x)}</svg></span>`;
    });
    h += "</div>";
  }
  $("#vgrid").innerHTML = h;
}
function goMonth(m) {
  const sc = $("#vscroll"), rows = $$(".vrow", sc);
  const r = rows.find(r => $$("[data-i]", r).some(c => { const d = days[+c.dataset.i].d; return d.getMonth() === m && d.getDate() === 1; })) || rows[0];
  curMonth = m;
  sc.scrollTo({ top: Math.max(0, r.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - 80) });
}

// Year strip: the 53 x 7 grid.
function ygrid() {
  const off = (Y0.getDay() + 6) % 7, weeks = Math.ceil((days.length + off) / 7);
  let h = "<span></span>", lastM = -1;
  for (let w = 0; w < weeks; w++) {
    const d = addDays(Y0, w * 7 - off), m = d.getFullYear() === YEAR ? d.getMonth() : 0;
    h += `<span class="mlab" style="grid-column:${w + 2}">${m !== lastM ? MN[m] : ""}</span>`;
    lastM = m;
  }
  const wd = ["Mon", "", "Wed", "", "Fri", "", "Sun"];
  for (let r = 0; r < 7; r++) {
    h += `<span class="c" style="grid-row:${r + 2};grid-column:1">${wd[r]}</span>`;
    for (let w = 0; w < weeks; w++) {
      const i = w * 7 + r - off, x = days[i];
      h += `<span class="c" style="grid-row:${r + 2};grid-column:${w + 2}" ${x ? `tabindex="0" data-i="${i}"` : ""}>${x ? `<svg viewBox="0 0 22 22" aria-hidden="true">${mark(x)}</svg>` : ""}</span>`;
    }
  }
  $("#ygrid").style.gridTemplateColumns = `28px repeat(${weeks},minmax(11px,1fr))`;
  $("#ygrid").innerHTML = h;
}

const weekKey = d => { const t = new Date(d); t.setDate(t.getDate() - (t.getDay() + 6) % 7); return +t; };
function tasks() {
  const w = windowDays(), g = new Map();
  w.forEach(x => { const k = range === 52 ? +new Date(x.d.getFullYear(), x.d.getMonth(), 1) : weekKey(x.d); const o = g.get(k) || { d: 0, c: 0, p: 0, k, m: range === 52 }; o.d += x.done; o.c += x.carried; o.p += x.pruned; g.set(k, o); });
  const arr = [...g.values()];
  const max = Math.max(1, ...arr.map(o => o.d + o.c + o.p));
  $("#bars").innerHTML = arr.map(o => `<div class="bar" tabindex="0" data-b="${o.d},${o.c},${o.p},${o.k},${o.m ? 1 : 0}"><i class="d" style="height:${100 * o.d / max}%"></i><i class="c" style="height:${100 * o.c / max}%"></i><i class="p" style="height:${100 * o.p / max}%"></i></div>`).join("");
  $("#bx").innerHTML = arr.map((o, i) => { const d = new Date(o.k); return `<span>${o.m ? MN[d.getMonth()] : (i % Math.ceil(arr.length / 6) === 0 ? d.getDate() + "/" + (d.getMonth() + 1) : "")}</span>`; }).join("");
  const T = arr.reduce((a, o) => ({ d: a.d + o.d, c: a.c + o.c, p: a.p + o.p }), { d: 0, c: 0, p: 0 });
  $("#tlead").textContent = T.d + T.c + T.p ? `${pct(T.d, T.d + T.c + T.p)}% of the tasks you wrote got done. ${T.p} faded away after 3 days.` : "No tasks recorded in this range yet. Write today's 1 to begin.";
  const lw = w.slice(-7).reduce((a, x) => a + x.pruned, 0);
  $("#nudge").textContent = lw ? `${lw} task${lw === 1 ? "" : "s"} faded this week. Maybe they weren't yours to carry. Try writing only what truly matters tomorrow.` : "Nothing faded this week. You wrote what mattered.";
}

function feelings() {
  const w = windowDays().filter(x => x.feel && quadOf(x.feel)), c = { pe: 0, pc: 0, ue: 0, uc: 0 }, words = {};
  w.forEach(x => { c[quadOf(x.feel)]++; words[x.feel] = (words[x.feel] || 0) + 1; });
  const tot = w.length, top = Object.entries(words).sort((a, b) => b[1] - a[1])[0];
  const col = { pe: "var(--rise)", pc: "var(--high)", ue: "var(--coral)", uc: "var(--ebb)" }, lab = { pe: "Bright and energised", pc: "Calm and content", ue: "Tense or stretched", uc: "Low and tired" };
  const cell = k => { const p = pct(c[k], tot), ws = FEELINGS[k].map(f => `${f} ${words[f] || 0}`).join(" · "); return `<div class="q" style="background:color-mix(in srgb,${col[k]} ${12 + p * .6}%,transparent)"><small>${lab[k]}</small><b>${p}%</b><span class="w">${ws}</span></div>`; };
  $("#quad").innerHTML = `<div class="axis ax-y">Energy: low ↔ high</div>${cell("ue")}${cell("pe")}${cell("uc")}${cell("pc")}<span></span><div class="axis ax-x">Unpleasant ↔ pleasant</div>`;
  $("#flead").textContent = tot ? `From ${tot} check-in${tot === 1 ? "" : "s"}. Your most-named feeling was ${top[0].toLowerCase()} (${top[1]} day${top[1] === 1 ? "" : "s"}). All feelings are welcome here.` : "No check-ins in this range yet. Press Check on the new tab to name a feeling.";
}

function rituals() {
  const w = windowDays(), n = w.length, R = [["Affirm", 0, "var(--rise)"], ["Check in", 1, "var(--high)"], ["Reflect", 2, "var(--ebb)"]];
  const g = new Map();
  w.forEach(x => { const k = weekKey(x.d), o = g.get(k) || [0, 0, 0, 0]; x.rings.forEach((v, i) => o[i] += v); o[3]++; g.set(k, o); });
  const wk = [...g.values()].slice(-12);
  let best = ["", 0];
  $("#rit").innerHTML = R.map(([l, i, c]) => {
    const p = pct(w.filter(x => x.rings[i]).length, n);
    if (p > best[1]) best = [l, p];
    return `<div class="rrow"><span>${l}</span><div class="meter"><i style="width:${p}%;background:${c}"></i></div><b>${p}%</b><span></span><div class="spark" aria-hidden="true">${wk.map(o => `<i style="height:${100 * o[i] / o[3]}%;background:${c}"></i>`).join("")}</div></div>`;
  }).join("");
  $("#rlead").textContent = best[1] ? `${best[0]} is your strongest habit (${best[1]}% of days). Bars show each week.` : "Affirm, Check in and Reflect fill these in. Bars show each week.";
}

function when() {
  const w = windowDays(), c = [0, 0, 0, 0, 0, 0];
  w.forEach(x => x.per.forEach((v, i) => c[i] += v));
  const max = Math.max(...c), top = c.indexOf(max);
  $("#when").innerHTML = PNAMES.map((p, i) => `<div><div class="blk" style="background:color-mix(in srgb,var(--sea) ${10 + 70 * (max ? c[i] / max : 0)}%,transparent)">${c[i]}</div>${p}</div>`).join("");
  $("#wlead").textContent = max ? `You open the most tabs ${["in the Early Club hours", "in the morning", "around noon", "in the evening", "at night", "around midnight"][top]}. That's your best window for the 1.` : "As you open new tabs, this shows when you show up.";
}

/* ---------- Tooltips ---------- */

const tip = $("#tip");
function show(el, h) {
  tip.innerHTML = h; tip.style.display = "block";
  const o = el.getBoundingClientRect(), th = tip.offsetHeight;
  tip.style.left = Math.max(8, Math.min(o.left, innerWidth - 290)) + "px";
  tip.style.top = (o.bottom + 8 + th > innerHeight ? Math.max(8, o.top - th - 8) : o.bottom + 8) + "px";
}
const hide = () => tip.style.display = "none";
function dayTip(el) {
  const x = days[+el.dataset.i], hideJ = DB.settings.hideJournal;
  let h = `<b>${x.d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" })}</b><br>`;
  if (!x.past) { show(el, h + "Ahead. Nothing yet."); return; }
  const parts = [x.rings[0] && "Affirm", x.rings[1] && "Check-in", x.rings[2] && "Reflect"].filter(Boolean);
  h += x.n ? `Tide rings: ${x.n}/3 (${parts.join(", ")})<br>` : "A quiet day: no affirmation, check-in or reflection.<br>";
  if (hideJ && x.n) h += "<i>Journal hidden</i><br>";
  else {
    if (x.aff) h += `Affirmation: ${esc(x.aff)}<br>`;
    if (x.rings[1]) h += `Feeling: ${esc(x.feel || "(note only)")}<br>`;
    if (x.ref) h += `Reflection: ${esc(x.ref)}<br>`;
  }
  h += x.doneList.length ? `Done: ${x.doneList.map(esc).join(", ")}` : (x.n ? "" : "Nothing recorded, and that's okay.");
  show(el, h);
}
for (const id of ["#ygrid", "#vgrid"]) {
  $(id).addEventListener("mouseover", e => { const c = e.target.closest("[data-i]"); c ? dayTip(c) : hide(); });
  $(id).addEventListener("focusin", e => { const c = e.target.closest("[data-i]"); if (c) dayTip(c); });
  $(id).addEventListener("mouseleave", hide);
  $(id).addEventListener("focusout", hide);
}
const barTip = el => { const [d, c, p, k, m] = el.dataset.b.split(",").map(Number), dt = new Date(k); show(el, `<b>${m ? dt.toLocaleDateString("en-GB", { month: "long" }) : "Week of " + dt.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</b><br>Done ${d} · Carried ${c} · Pruned ${p}`); };
$("#bars").addEventListener("mouseover", e => { const b = e.target.closest(".bar"); b ? barTip(b) : hide(); });
$("#bars").addEventListener("focusin", e => { const b = e.target.closest(".bar"); if (b) barTip(b); });
$("#bars").addEventListener("mouseleave", hide);
$("#bars").addEventListener("focusout", hide);
$("#kelp").addEventListener("mousemove", e => {
  const r = e.target.closest("[data-m]");
  if (!r) return hide();
  show(r, `<b>${new Date(YEAR, +r.dataset.m, 1).toLocaleDateString("en-GB", { month: "long" })}</b><br>${r.dataset.k} blades (full days)<br>${r.dataset.f} floats (2 rings)<br>${r.dataset.o} holdfast roots (1 ring)<br>of ${r.dataset.t} days`);
});
$("#kelp").addEventListener("mouseleave", hide);
$("#vscroll").addEventListener("scroll", hide);

function all() { kpis(); tasks(); feelings(); rituals(); when(); }

(async function init() {
  await loadDB();
  applyTheme();
  TODAY = dateOfKey(todayKey()); YEAR = TODAY.getFullYear(); Y0 = new Date(YEAR, 0, 1); curMonth = TODAY.getMonth();
  buildDays();
  $("#title").textContent = `Your ${YEAR}, stacked`;
  const stacked = days.filter(x => x.past && x.n === 3).length;
  $("#sub").textContent = stacked ? `${stacked} stacked day${stacked === 1 ? "" : "s"} so far. Each leaf below is a day you affirmed, checked in and reflected.` : "Your first stacked day is one Affirm, Check and Reflect away. Each one grows a leaf below.";
  if (DB.settings.syncOn) $("#privNote").textContent = "Reports are drawn only from data stored on this device and your Chrome Sync.";
  kelp(); ygrid(); vgrid(); all(); goMonth(curMonth);
  $("#mUp").onclick = () => goMonth(Math.max(0, curMonth - 1));
  $("#mDn").onclick = () => goMonth(Math.min(11, curMonth + 1));
  $("#range").addEventListener("click", e => {
    const b = e.target.closest("[data-r]");
    if (!b) return;
    range = +b.dataset.r;
    $$("#range button").forEach(x => x.setAttribute("aria-pressed", x === b));
    all();
  });
  $("#layout").addEventListener("click", e => {
    const b = e.target.closest("[data-v]");
    if (!b) return;
    const cal = b.dataset.v === "cal";
    $$("#layout button").forEach(x => x.setAttribute("aria-pressed", x === b));
    $("#calv").hidden = !cal; $("#stripv").hidden = cal; $("#vnav").hidden = !cal;
    if (cal) goMonth(curMonth); else { const sc = $("#stripv"); sc.scrollLeft = sc.scrollWidth * (dayOfYear(TODAY) / days.length) - sc.clientWidth / 2; }
  });
})();
