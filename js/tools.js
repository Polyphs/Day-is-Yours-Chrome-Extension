// Day's Compass: Tools drawer (quick note, calculator, currency, units, world clocks).
"use strict";

let toolsBuilt = false;

function renderTools() {
  if (!toolsBuilt) buildTools();
  renderWorldClocks();
}

function buildTools() {
  toolsBuilt = true;
  const s = DB.settings;
  const curr = ["USD", "EUR", "GBP", "INR", "JPY", "AUD", "CAD", "CHF", "CNY", "SGD", "AED", "NZD", "ZAR", "BRL", "MXN", "SEK", "NOK", "DKK", "HKD", "KRW", "THB", "MYR", "IDR", "PHP", "LKR"];
  const opts = (list, v) => list.map(c => `<option ${c === v ? "selected" : ""}>${c}</option>`).join("");
  $("#toolList").innerHTML = `
  <details class="tool" id="toolNote"><summary>Quick note</summary><div class="body">
    <textarea id="noteText" aria-label="Quick note" placeholder="Jot it down. It stays on this device.">${esc(DB.notes)}</textarea>
  </div></details>
  <details class="tool"><summary>Calculator</summary><div class="body">
    <input id="calcIn" aria-label="Calculator expression" placeholder="2+3*4 or sin(30)" autocomplete="off">
    <div class="calc-grid" id="calcGrid">${["7", "8", "9", "/", "4", "5", "6", "*", "1", "2", "3", "-", "0", ".", "C", "+", "(", ")", "√", "=", "sin", "cos", "tan", "π", "^", "log", "ln", "%"].map(b => `<button type="button" class="${/[0-9.]/.test(b) ? "" : "op"}">${b}</button>`).join("")}</div>
    <p class="small">Keyboard works too. Enter calculates, Escape clears. Trig uses degrees.</p>
  </div></details>
  <details class="tool"><summary>Currency</summary><div class="body">
    <div class="trow"><input type="number" id="curAmt" aria-label="Amount" value="100" step="any"></div>
    <div class="trow"><select id="curFrom" aria-label="From">${opts(curr, s.currFrom)}</select><select id="curTo" aria-label="To">${opts(curr, s.currTo)}</select></div>
    <button type="button" class="tbtn pri" id="curGo">Convert</button>
    <div class="result" id="curOut" aria-live="polite"></div>
    <p class="small">Only when you press Convert, the currency code is sent to ExchangeRate-API to get today's rate.</p>
  </div></details>
  <details class="tool"><summary>Units</summary><div class="body">
    <div class="trow"><select id="unitCat" aria-label="Kind of unit"><option value="length">Length</option><option value="weight">Weight</option><option value="temperature">Temperature</option><option value="volume">Volume</option><option value="speed">Speed</option></select></div>
    <div class="trow"><input type="number" id="unitVal" aria-label="Value" value="5" step="any"></div>
    <div class="trow"><select id="unitFrom" aria-label="From"></select><select id="unitTo" aria-label="To"></select></div>
    <div class="result" id="unitOut" aria-live="polite"></div>
  </div></details>
  <details class="tool"><summary>World clocks</summary><div class="body">
    <div id="wcList"></div>
    <div class="trow"><input id="wcAdd" list="tzList" aria-label="Add a time zone" placeholder="Add a time zone, e.g. Asia/Tokyo"><button type="button" class="tbtn" id="wcGo">Add</button></div>
  </div></details>`;

  // Quick note
  $("#noteText").addEventListener("input", e => { DB.notes = e.target.value; save(); });

  // Calculator
  const calc = $("#calcIn");
  const insert = text => {
    const a = calc.selectionStart ?? calc.value.length, b = calc.selectionEnd ?? calc.value.length;
    calc.value = calc.value.slice(0, a) + text + calc.value.slice(b);
    calc.selectionStart = calc.selectionEnd = a + text.length;
    calc.focus();
  };
  $("#calcGrid").addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    const v = b.textContent;
    if (v === "C") calc.value = "";
    else if (v === "=") calc.value = calcEvaluate(calc.value);
    else if (["sin", "cos", "tan", "√", "log", "ln"].includes(v)) insert(v + "(");
    else insert(v);
  });
  calc.addEventListener("keydown", e => {
    if (e.key === "Enter") { e.preventDefault(); calc.value = calcEvaluate(calc.value); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); calc.value = ""; }
  });

  // Currency: fetched only on request.
  $("#curGo").addEventListener("click", async () => {
    const amt = parseFloat($("#curAmt").value), from = $("#curFrom").value, to = $("#curTo").value, out = $("#curOut");
    DB.settings.currFrom = from; DB.settings.currTo = to; save();
    if (!isFinite(amt)) { out.textContent = "Enter an amount"; return; }
    out.textContent = "Getting today's rate…";
    try {
      const res = await fetch(`https://api.exchangerate-api.com/v4/latest/${encodeURIComponent(from)}`);
      const data = await res.json();
      const rate = data.rates[to];
      if (!rate) throw new Error();
      out.textContent = `${amt.toLocaleString()} ${from} = ${(amt * rate).toLocaleString(undefined, { maximumFractionDigits: 2 })} ${to}`;
    } catch { out.textContent = navigator.onLine ? "Rate unavailable right now" : "You're offline"; }
  });

  // Units
  const fill = () => {
    const cat = $("#unitCat").value, keys = Object.keys(UNITS[cat]);
    $("#unitFrom").innerHTML = keys.map(u => `<option>${u}</option>`).join("");
    $("#unitTo").innerHTML = keys.map((u, i) => `<option ${i === 1 ? "selected" : ""}>${u}</option>`).join("");
  };
  const conv = () => {
    const cat = $("#unitCat").value, v = parseFloat($("#unitVal").value), from = $("#unitFrom").value, to = $("#unitTo").value;
    $("#unitOut").textContent = isFinite(v) ? `${v} ${from} = ${+convertUnit(cat, v, from, to).toFixed(4)} ${to}` : "";
  };
  $("#unitCat").addEventListener("change", () => { fill(); conv(); });
  ["#unitVal", "#unitFrom", "#unitTo"].forEach(id => $(id).addEventListener("input", conv));
  fill(); conv();

  // World clocks
  const add = () => {
    const z = $("#wcAdd").value.trim();
    if (!z) return;
    try { new Intl.DateTimeFormat("en", { timeZone: z }); } catch { toast("Unknown time zone: " + z); return; }
    if (!DB.settings.worldClocks.includes(z)) DB.settings.worldClocks.push(z);
    $("#wcAdd").value = ""; save(); renderWorldClocks();
  };
  $("#wcGo").addEventListener("click", add);
  $("#wcAdd").addEventListener("keydown", e => { if (e.key === "Enter") add(); });
  $("#wcList").addEventListener("click", e => {
    const b = e.target.closest("[data-rm]");
    if (!b) return;
    DB.settings.worldClocks = DB.settings.worldClocks.filter(z => z !== b.dataset.rm);
    save(); renderWorldClocks();
  });
  fillTzList();
  setInterval(() => { if ($("#tools").classList.contains("open")) renderWorldClocks(); }, 15000);
}

function fillTzList() {
  const dl = $("#tzList");
  if (dl.childElementCount) return;
  let zones = [];
  try { zones = Intl.supportedValuesOf("timeZone"); } catch { zones = [...new Set(CITIES.map(c => c[4]))]; }
  dl.innerHTML = zones.map(z => `<option value="${esc(z)}">`).join("");
}

function renderWorldClocks() {
  const el = $("#wcList");
  if (!el) return;
  const list = DB.settings.worldClocks || [];
  el.innerHTML = list.map(z => {
    let t = "--:--";
    try { const d = zonedNow(z); t = fmtMin(minutesOf(d)); } catch {}
    const city = z.split("/").pop().replace(/_/g, " ");
    return `<div class="wc"><span>${esc(city)} <small style="color:var(--soft)">${esc(z)}</small></span><span><b>${t}</b><button type="button" data-rm="${esc(z)}" aria-label="Remove ${esc(city)}">×</button></span></div>`;
  }).join("") || '<p class="small">No clocks yet.</p>';
}

const UNITS = {
  length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
  weight: { kg: 1, g: 0.001, mg: 1e-6, lb: 0.45359237, oz: 0.028349523125, st: 6.35029318 },
  temperature: { "°C": 0, "°F": 0, K: 0 },
  volume: { l: 1, ml: 0.001, "US gal": 3.785411784, "UK gal": 4.54609, "US cup": 0.2365882365, "fl oz": 0.0295735296 },
  speed: { "km/h": 1, mph: 1.609344, "m/s": 3.6, knot: 1.852 }
};
function convertUnit(cat, v, from, to) {
  if (cat === "temperature") {
    const c = from === "°C" ? v : from === "°F" ? (v - 32) * 5 / 9 : v - 273.15;
    return to === "°C" ? c : to === "°F" ? c * 9 / 5 + 32 : c + 273.15;
  }
  return v * UNITS[cat][from] / UNITS[cat][to];
}

// Safe expression parser (no eval or Function, which the MV3 content security policy blocks).
// Supports + - * / ^ %, parentheses, π, e, √, sin/cos/tan in degrees, log, ln and implicit multiply.
function calcEvaluate(expr) {
  if (!expr || !expr.trim()) return "";
  try {
    const r = calcParse(expr);
    if (typeof r !== "number" || !isFinite(r)) throw new Error();
    return String(Math.round(r * 1e10) / 1e10);
  } catch { return "Error"; }
}
function calcParse(input) {
  const src = input.replace(/\s+/g, "").replace(/×/g, "*").replace(/÷/g, "/");
  let pos = 0;
  const toRad = x => x * Math.PI / 180;
  const funcs = {
    sin: x => Math.sin(toRad(x)), cos: x => Math.cos(toRad(x)),
    tan: x => { if (Math.abs(((x % 180) + 180) % 180 - 90) < 1e-12) throw new Error("undefined"); return Math.tan(toRad(x)); },
    log: Math.log10, ln: Math.log, sqrt: Math.sqrt, "√": Math.sqrt
  };
  const peek = () => src[pos];
  const expect = ch => { if (src[pos] !== ch) throw new Error("expected " + ch); pos++; };
  function sum() { let v = term(); while (peek() === "+" || peek() === "-") { const op = src[pos++], r = term(); v = op === "+" ? v + r : v - r; } return v; }
  function term() {
    let v = unary();
    for (;;) {
      const c = peek();
      if (c === "*" || c === "/" || c === "%") { pos++; const r = unary(); v = c === "*" ? v * r : c === "/" ? v / r : v % r; }
      else if (c !== undefined && /[(\dπ√a-z.]/i.test(c)) v *= unary();
      else return v;
    }
  }
  function unary() { if (peek() === "-") { pos++; return -unary(); } if (peek() === "+") { pos++; return unary(); } return power(); }
  function power() { const b = primary(); if (peek() === "^") { pos++; return Math.pow(b, unary()); } return b; }
  function arg() { if (peek() === "(") { pos++; const v = sum(); expect(")"); return v; } return unary(); }
  function primary() {
    const c = peek();
    if (c === "(") { pos++; const v = sum(); expect(")"); return v; }
    if (c === "π") { pos++; return Math.PI; }
    if (c === "√") { pos++; return funcs["√"](arg()); }
    const num = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(src.slice(pos));
    if (num) { pos += num[0].length; return parseFloat(num[0]); }
    const word = /^[a-z]+/i.exec(src.slice(pos));
    if (word) {
      const name = word[0].toLowerCase(); pos += word[0].length;
      if (name === "pi") return Math.PI;
      if (name === "e") return Math.E;
      if (!funcs[name]) throw new Error("unknown " + name);
      return funcs[name](arg());
    }
    throw new Error("unexpected " + c);
  }
  const v = sum();
  if (pos !== src.length) throw new Error("unexpected " + src[pos]);
  return v;
}
