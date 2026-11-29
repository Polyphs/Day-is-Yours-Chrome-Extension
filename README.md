# Day Compass: Planner & Journal

Make every day count toward what matters.

A calm new-tab extension for Chrome. Each new tab is a cue to take one small step: today's 1-3-5, a short daily ritual (Affirm, Check in, Reflect), and your weeks at a glance. Everything stays on your device unless you turn something on.

## Try it

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose this folder (the one with `manifest.json`).
4. Open a new tab.

## What's in it

- **Today:** the 1 that makes today a win, 3 major and 5 small tasks, all editable inline. Enter moves to the next task.
- **Fresh start every day:** unfinished tasks move to a Pending drawer, where each has a 3-day countdown before it leaves (24 at most). Pick 1, 3 or 5 to bring one back; if that tier is full you choose which task to swap out.
- **Daily ritual:** Affirm (glows 4 to 11 AM), Check in with one of 16 feeling words (11 AM to 6 PM) and Reflect (from 6 PM, adjustable). They fill the three tide rings: Rising, High and Ebb.
- **Time:** a live clock, a greeting for the time of day, and a time lens you tap to cycle through days left, weeks left, hours left today and % of the year, with a message that changes daily.
- **Nature:** the sun travels an arc from sunrise to sunset, and the moon (in its current phase) from sunset to sunrise. Hover the location for sunrise, sunset, daylight, moon, season and the next solstice or equinox. All of this is worked out on the device from a bundled city list.
- **Your weeks:** a rolling 5-week view with a mark for each day. Hover or focus a day to see its feeling, affirmation, reflection and finished tasks (or hide the journal text).
- **Reports:** stacked days, the kelp forest, the year in marks (calendar or year strip), what happened to your tasks, feelings, ritual habits and when you show up.
- **Tools drawer:** quick note, calculator (degrees for trig), currency converter, unit converter and world clocks.
- **Settings:** a slide-in panel where every change applies instantly.
- **Six themes,** each with its own font: Lagoon, Coral reef and Lavender tide (light), Sea grass, Twilight harbour and Abyss (dark). **Follow the sun** switches to the paired theme's colours at night while keeping your font. **Hack the app** lets you edit the theme's colour variables.

## Privacy

The only permission is `storage`.

- Tasks, journal, check-ins and settings are kept in `chrome.storage.local`. Chrome Sync is used only if you turn on **Use Chrome Sync**.
- Sunrise, sunset, moon and season are computed offline. Your location is estimated from your computer's time zone, or picked from the bundled city list; picking a city sends nothing.
- Fonts are bundled in `fonts/` (all SIL Open Font License 1.1), so no fonts are downloaded.
- **Live weather** is off by default. When on, the chosen city's coordinates are sent to Open-Meteo, at most every 30 minutes.
- **Currency rates** are fetched from ExchangeRate-API only when you press Convert.
- No analytics, ads or tracking.

## Updating from version 1

On first run, version 2 moves your existing tasks, the Affirmation and Reflection journal boxes, the dark/light choice, your default time zone and weather city (when it's in the city list) into local storage. Your old data in Chrome Sync is left as it was.

## Files

- `newtab.html`, `js/newtab.js`: the new tab
- `js/settings.js`, `js/tools.js`: the Settings and Tools drawers
- `reports.html`, `js/reports.js`, `css/reports.css`: Reports
- `js/core.js`: storage, dates in the chosen time zone, sun and moon, themes and the daily rollover
- `js/cities.js`: the bundled city list
- `css/app.css`, `css/fonts.css`, `fonts/`: styles and bundled fonts
- `design/`: the approved mockups and design notes

## Icon

The compass icon's sources are in `design/icon/`: `icon.svg` (used for the 48 and 128 px icons, 96 px artwork with transparent padding as the Chrome Web Store asks) and `icon-16.svg`, a simplified version for the toolbar. Two alternative concepts are in `design/icon/alternatives/`.
