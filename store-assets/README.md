# Chrome Web Store graphics

| File | Store field | Size |
|---|---|---|
| screenshot-1-plan.png … screenshot-5-themes.png | Screenshots | 1280x800 |
| promo-small-440x280.png | Small promo tile | 440x280 |
| promo-marquee-1400x560.png | Marquee promo tile | 1400x560 |

All are 24-bit PNG with no alpha channel. Upload screenshots in numbered order.

To regenerate: in a folder with `npm i playwright-core pngjs`, copy `scripts/*.js` there, then run
`node capture.js <repo>` (serves the pages with sample data and a fixed clock, writes `raw/`) and
`node compose.js <repo>` (adds captions, draws the promo tiles, writes them here). Uses the installed Chrome.
