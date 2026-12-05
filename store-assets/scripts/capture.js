// Captures raw screens of Day Compass with seeded sample data.
const { chromium } = require("playwright-core");
const http = require("http"), fs = require("fs"), path = require("path");

const ROOT = process.argv[2];
const OUT = path.join(__dirname, "raw");
fs.mkdirSync(OUT, { recursive: true });
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".png": "image/png", ".svg": "image/svg+xml" };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]));
  fs.readFile(p, (e, b) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { "content-type": TYPES[path.extname(p)] || "application/octet-stream" }); res.end(b); });
}).listen(8765);

// ---------- Sample data ----------
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];
const pad = n => String(n).padStart(2, "0");
const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const TODAY = "2026-11-26";

const AFF = ["I finish what I start.", "I move at my own pace, and it is enough.", "I choose focus over noise.", "I can do hard things calmly.", "Today I show up for what matters.", "I am patient with myself.", "Small steps still count."];
const FEEL = ["Energised", "Hopeful", "Calm", "Content", "Grateful", "Proud", "Relaxed", "Excited", "Tired", "Restless", "Anxious", "Calm", "Content", "Hopeful"];
const NOTES = ["Good focus block this morning.", "Meetings ran long, still on track.", "Walk at lunch helped.", "", "", "Shipped the draft early."];
const REF = ["Finished the proposal. Tomorrow: send it before 10.", "A slow day, but I cleared the inbox.", "Went well: the workshop. Carry over: invoices.", "Proud of keeping the morning free.", "Good talk with the team. Rest early tonight."];
const TASKS = ["Draft Q1 roadmap", "Reply to Priya", "Gym, 30 min", "Review pull request", "Pay electricity bill", "Call the dentist", "Write blog outline", "Plan the weekend", "Read 20 pages", "Prep slides for Monday", "Clean up the downloads folder", "Order birthday gift", "Update CV", "Water the plants", "Book train tickets"];

const days = {};
for (let d = new Date(2026, 0, 1); key(d) < TODAY; d.setDate(d.getDate() + 1)) {
  const prog = (d - new Date(2026, 0, 1)) / (new Date(2026, 10, 26) - new Date(2026, 0, 1)); // habit grows over the year
  const p = 0.45 + 0.45 * prog;
  if (rnd() > 0.35 + 0.6 * prog) { if (rnd() < 0.3) days[key(d)] = { per: [0, 1, 0, 0, 0, 0], _at: 1 }; continue; }
  const r = { _at: 1 };
  if (rnd() < p + 0.1) r.aff = pick(AFF);
  if (rnd() < p) { r.feel = pick(FEEL); r.feelNote = pick(NOTES); }
  if (rnd() < p - 0.05) r.ref = pick(REF);
  const nDone = 2 + Math.floor(rnd() * 6 * (0.5 + prog));
  r.done = Array.from({ length: nDone }, () => pick(TASKS));
  r.oneSet = true; r.one = rnd() < 0.5 + 0.4 * prog; r.written = nDone + 2;
  r.carried = Math.floor(rnd() * 3); r.pruned = rnd() < 0.25 ? 1 : 0;
  r.per = [rnd() < 0.15 ? 1 : 0, 1 + Math.floor(rnd() * 4), Math.floor(rnd() * 3), Math.floor(rnd() * 3), Math.floor(rnd() * 3), rnd() < 0.1 ? 1 : 0];
  days[key(d)] = r;
}
// Make the last two weeks look committed.
["2026-11-23", "2026-11-24", "2026-11-25", "2026-11-19", "2026-11-20", "2026-11-17"].forEach((k, i) => {
  days[k] = { ...(days[k] || {}), aff: AFF[i], feel: ["Hopeful", "Calm", "Proud", "Content", "Energised", "Grateful"][i], feelNote: NOTES[i], ref: REF[i % REF.length], done: TASKS.slice(i, i + 5), one: true, oneSet: true, written: 8, carried: 1, pruned: 0, per: [0, 3, 1, 2, 1, 0], _at: 1 };
});
["2026-11-21","2026-11-14","2026-11-10"].forEach(k=>{days[k]={...days[k],ref:undefined,feel:undefined}});
days["2026-11-22"]={per:[0,1,0,0,0,0],_at:1};
days["2026-11-15"]={...days["2026-11-15"],aff:undefined,ref:undefined};
days["2026-11-25"].ref = "Finished the proposal. Tomorrow: send it before 10.";

const T = (t, d = false) => ({ t, d });
const today = {
  date: TODAY,
  one: T("Send the client proposal"),
  t3: [T("Review the design mockups", true), T("Prep slides for Monday"), T("Draft Q1 roadmap")],
  t5: [T("Reply to Priya", true), T("Gym, 30 min"), T("Pay electricity bill", true), T("Book train tickets"), T("Water the plants", true)]
};
const pending = [{ t: "Update CV", since: "2026-11-25" }, { t: "Call the dentist", since: "2026-11-24" }, { t: "Order birthday gift", since: "2026-11-25" }];

function state(settings, todayRec) {
  const d = JSON.parse(JSON.stringify(days));
  d[TODAY] = { ...todayRec, done: ["Review the design mockups", "Reply to Priya", "Pay electricity bill", "Water the plants"], oneSet: true, written: 9, per: [0, 2, 1, 0, 0, 0], _at: 1 };
  return {
    "local:settings": { name: "Maya", city: "Lisbon, Portugal", h24: true, ...settings },
    "local:today": today, "local:pending": pending, "local:days": d,
    "local:notes": { text: "", _at: 1 }, "local:meta": { v: 2 }
  };
}

async function shot(browser, { name, url = "newtab.html", time, settings, todayRec = {}, act, w = 1280, h = 800 }) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, timezoneId: "Europe/Lisbon", locale: "en-GB" });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date(time));
  const st = state(settings, todayRec);
  await page.addInitScript(s => { if (!localStorage.getItem("seeded")) { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v)); localStorage.setItem("seeded", "1"); } }, st);
  await page.goto("http://localhost:8765/" + url);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await page.addStyleTag({ content: "*{caret-color:transparent!important}" });
  if (act) await act(page);
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(OUT, name + ".png") });
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const aff = { aff: "I finish what I start." };
  const chk = { ...aff, feel: "Hopeful", feelNote: "Good focus block this morning." };

  await shot(browser, { name: "1-plan", time: "2026-11-26T09:41:00Z", settings: { theme: "Lagoon" }, todayRec: aff });

  await shot(browser, { name: "2-weeks", time: "2026-11-26T14:20:00Z", settings: { theme: "Coral reef" }, todayRec: chk,
    act: async p => { await p.hover('#grid [data-d="2026-11-25"]'); } });

  await shot(browser, { name: "3-reflect", time: "2026-11-26T21:30:00Z", settings: { theme: "Coral reef" }, todayRec: chk,
    act: async p => {
      await p.click("#bRef");
      await p.fill("#ta", "Sent the proposal before 10. The walk at lunch cleared my head.\nTomorrow: start with the roadmap.");
      await p.evaluate(() => document.activeElement.blur());
    } });

  await shot(browser, { name: "4-reports", url: "reports.html", time: "2026-11-26T16:00:00Z", settings: { theme: "Lavender tide", follow: false }, todayRec: chk });

  await shot(browser, { name: "5-themes", time: "2026-11-26T19:10:00Z", settings: { theme: "Sea grass", follow: true }, todayRec: chk,
    act: async p => { await p.click("#openSet"); await p.waitForTimeout(300); await p.click('#stabs [data-tab="Appearance"]'); await p.evaluate(() => scrollTo(0, 0)); await p.evaluate(() => document.activeElement.blur()); } });

  await browser.close();
  server.close();
})();
