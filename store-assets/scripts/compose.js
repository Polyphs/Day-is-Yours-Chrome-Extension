// Frames raw captures with captions and draws the promo tiles, then writes 24-bit PNGs (no alpha).
const { chromium } = require("playwright-core");
const { PNG } = require("pngjs");
const fs = require("fs"), path = require("path");

const ROOT = process.argv[2];
const OUT = path.join(ROOT, "store-assets");
fs.mkdirSync(OUT, { recursive: true });
const RAW = path.join(__dirname, "raw");
const uri = f => "data:image/png;base64," + fs.readFileSync(f).toString("base64");
const font = f => "data:font/woff2;base64," + fs.readFileSync(path.join(ROOT, "fonts", f)).toString("base64");
const ICON = "data:image/svg+xml;base64," + fs.readFileSync(path.join(ROOT, "design/icon/icon.svg")).toString("base64");

const NAVY = "#0c2c55", CREAM = "#ededce", TEAL = "#629fad";
const BASE = `<style>
@font-face{font-family:Outfit;src:url(${font("outfit-latin-wght-normal.woff2")});font-weight:100 900}
@font-face{font-family:'DM Sans';src:url(${font("dm-sans-latin-wght-normal.woff2")});font-weight:100 900}
*{margin:0;box-sizing:border-box}
body{background:${NAVY};color:${CREAM};font-family:'DM Sans',sans-serif;overflow:hidden;position:relative}
.bg{position:absolute;inset:0;background:radial-gradient(1200px 600px at 85% -10%,#1d4f82 0%,transparent 60%),radial-gradient(900px 500px at -10% 110%,#16466e 0%,transparent 60%),${NAVY}}
h1{font-family:Outfit;font-weight:500;letter-spacing:-.01em}
.brand{display:flex;align-items:center;gap:10px;font-family:Outfit;font-weight:500;color:${CREAM}}
</style>`;

const SHOTS = [
  ["1-plan", "Plan your day the 1-3-5 way", "One win, three majors, five small tasks. Fresh every morning."],
  ["2-weeks", "See your weeks at a glance", "Every ritual fills a tide ring. Hover any day to look back."],
  ["3-reflect", "A two-minute journal ritual", "Affirm in the morning, check in at noon, reflect at night."],
  ["4-reports", "Watch your habits grow", "Reports show your streaks, moods and when you show up."],
  ["5-themes", "Six marine themes that follow the sun", "Light by day, dark by night. Private: no accounts, no tracking."]
];

const frame = (img, title, sub) => `${BASE}<div class="bg"></div>
<div style="position:absolute;left:0;right:0;top:40px;text-align:center">
 <h1 style="font-size:46px;line-height:1.1">${title}</h1>
 <p style="margin-top:12px;font-size:21px;color:#aac8c9">${sub}</p>
</div>
<div style="position:absolute;left:50%;top:172px;width:960px;height:628px;margin-left:-480px;border-radius:16px 16px 0 0;overflow:hidden;box-shadow:0 30px 80px #0009,0 0 0 1px #ffffff22">
 <div style="height:28px;background:#e8e6da;display:flex;align-items:center;gap:7px;padding-left:14px"><i style="width:11px;height:11px;border-radius:50%;background:#e06c5b"></i><i style="width:11px;height:11px;border-radius:50%;background:#e8b84a"></i><i style="width:11px;height:11px;border-radius:50%;background:#62b46a"></i></div>
 <img src="${img}" style="display:block;width:960px;height:600px">
</div>`;

const small = `${BASE}<div class="bg"></div>
<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
 <img src="${ICON}" style="width:118px;height:118px;margin-bottom:2px">
 <h1 style="font-size:40px;line-height:1">Day Compass</h1>
 <p style="margin-top:10px;font-size:17px;color:#aac8c9;letter-spacing:.02em">Planner &amp; Journal on every new tab</p>
</div>`;

const marquee = img => `${BASE}<div class="bg"></div>
<div style="position:absolute;left:96px;top:0;bottom:0;width:560px;display:flex;flex-direction:column;justify-content:center">
 <div class="brand" style="font-size:22px;margin-bottom:26px"><img src="${ICON}" style="width:64px;height:64px;margin:-8px">Day Compass</div>
 <h1 style="font-size:58px;line-height:1.05">Set your direction<br>every day.</h1>
 <p style="margin-top:20px;font-size:22px;line-height:1.45;color:#aac8c9">A 1-3-5 plan, a short journal ritual and your weeks at a glance, on every new tab.</p>
</div>
<div style="position:absolute;left:720px;top:70px;width:800px;height:500px;border-radius:16px;overflow:hidden;box-shadow:0 30px 80px #000a,0 0 0 1px #ffffff22">
 <img src="${img}" style="display:block;width:800px;height:500px">
</div>`;

async function render(browser, html, w, h, file) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
  const buf = await page.screenshot({ type: "png" });
  await page.close();
  // Re-encode as 24-bit RGB (colour type 2): no alpha channel.
  const src = PNG.sync.read(buf);
  const out = PNG.sync.write(src, { colorType: 2, inputHasAlpha: true });
  fs.writeFileSync(path.join(OUT, file), out);
}

(async () => {
  const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
  for (const [n, t, s] of SHOTS) await render(browser, frame(uri(path.join(RAW, n + ".png")), t, s), 1280, 800, `screenshot-${n}.png`);
  await render(browser, small, 440, 280, "promo-small-440x280.png");
  await render(browser, marquee(uri(path.join(RAW, "1-plan.png"))), 1400, 560, "promo-marquee-1400x560.png");
  await browser.close();
})();
