# Redesign: design notes and mockup

These are the design direction and clickable mockups for the Chrome Web Store launch. The extension code on the `redesign/implementation` branch implements them.

- **Mockups:** open `newtab-mockup.html` (new tab) or `reports-mockup.html` (Reports) in a browser. Both are self-contained and use sample data.
- **Full recommendations** (competitor research, store requirements, roadmap): [Claude Doc](https://claude.ai/artifact/TDuNcRYH1jkmYwsLeu2DTG)

## Positioning

"Make every day count toward what matters." Each new tab is a cue to take one small step. The structure is a purpose, a time lens that counts toward it, today's 1-3-5, a daily ritual (Affirm, Check, Reflect), and progress drawn from local data.

## Decisions so far (2026-11-28/29)

### Today
- **1-3-5 tasks:** all editable inline, with checkboxes. Enter moves to the next task.
- **No separate goal object:** the 1 can be the goal, or 1-3-5 can be read as 1 goal, 3 supporting goals and 5 next actions.

### Daily ritual
- **Affirm:** a morning affirmation. The button glows from 4 to 11 AM.
- **Check:** a feelings check-in. You pick one of 16 feeling words, arranged by energy and pleasantness, and can add an optional note. The app answers with one line that acknowledges the feeling, with no advice. The button glows from 11 AM to 6 PM.
- **Reflect:** an evening reflection. The button glows after 6 PM.
- **Tide rings:** the three steps are drawn as Rising (affirm), High (check-in) and Ebb (reflect).

### Fresh start every day
- Yesterday's unfinished tasks go to a hidden Pending drawer.
- Picking 1, 3 or 5 on a task brings it back into today. If that tier is full, you choose which task to swap out, and the swapped task goes back to Pending.
- Each pending task shows a 3-day countdown and is pruned after 3 days. The drawer holds at most 24 tasks.
- A history of done, carried and pruned counts is kept for reports.

### Time
- **Time lens:** tap the countdown to cycle through days left, weeks left, hours left today and % of the year. It's paired with an inspiring message that changes once a day, not with task dates.
- **Periods:** Early Club (4-6), Morning (6-11), Noon (11-15), Evening (15-19), Night (19-23) and Midnight (23-4). They set the greeting and the colours.

### Nature
- The sun travels an arc from sunrise to sunset.
- After sunset, a moon with the current phase travels from sunset to the next sunrise. A new moon is grey.
- The date line aligns with the start of the arc. Weather, moon, daylight, season and solstice details appear on hover.

### Week view
- **New tab:** a rolling 5 weeks (2 back, the current week boxed, 2 ahead), with scrolling to other weeks.
- **Reports:** the full 53 x 7 year grid, plus a kelp frond that grows one leaf per stacked day.
- **Shapes:** today is a triangle, done days are filled circles (more fill for more rings completed), quiet days are a faint dot, and future days are empty circles.
- **Rollover and keyboard focus:** shows the day's feeling, affirmation, reflection and done tasks. A "Hide journal in previews" option hides the journal text.

### Utilities
- Notes, calculator and converters live in a Tools drawer, so quick jobs don't need a context switch.

### Settings
A slide-in panel where every control works inline and changes apply instantly, with no Save button.

- **General:** your name (used in the greeting), 12 or 24 hour clock, week starts Monday or Sunday, and the default time lens.
- **Appearance:**
  - 6 prepackaged themes, each built from a palette in Color Hunt's sea collection (https://colorhunt.co/palettes/sea), spread across the colour wheel. Each theme comes with its own font style; there is no mixing of colours and fonts.

    | Theme | Mode | Font style | Fonts (display / body) | Color Hunt source |
    |---|---|---|---|---|
    | Lagoon (default) | light | Serif | Lora / Lora | https://colorhunt.co/palette/f2efe79acbd048a6a7006a71 |
    | Coral reef | light | Sans serif | Outfit / Inter | https://colorhunt.co/palette/0c2c55296374629fadededce (shared, chosen by the person) |
    | Lavender tide | light | Gothic | Gothic A1 / Gothic A1 | https://colorhunt.co/palette/fff2e0c0c9eea2aadb898ac4 |
    | Sea grass | dark | Gothic (Franklin Gothic style) | Libre Franklin / Libre Franklin | https://colorhunt.co/palette/bfcba85b8a7256776c464f41 |
    | Twilight harbour | dark | Serif | Playfair Display / Source Serif 4 | https://colorhunt.co/palette/363062435585818fb4f5e8c7 |
    | Abyss | dark | Sans serif | DM Sans / DM Sans | https://colorhunt.co/palette/0c2c55296374629fadededce (shared, chosen by the person) |

  - Accent and "today" colours are lightly adjusted from each palette to meet contrast: body text is 9.5 to 11.8:1, secondary text at least 4.8:1, button text at least 4.6:1.
  - The saturated teal on near-black (#071c23) looked like generic AI styling, so it was dropped.
  - "Follow the sun" switches colours to the paired theme between sunset and sunrise, while the font style of the chosen theme stays. Pairs: Coral reef and Abyss (same palette, both sans serif), Lagoon and Sea grass, Lavender tide and Twilight harbour.
  - "Gothic" here means a Franklin Gothic-style typeface, not blackletter. A blackletter font was tried and dropped as unreadable.
  - There is no menu of individual style options. Instead, a "Hack the app" button opens the theme's colour variables for editing, with Apply and "Reset to theme". Picking any theme removes custom edits.
- **Today:** show or hide the 3 and 5 tiers, the time of the reflection reminder, and the pending rules (shown, fixed).
- **Widgets:** your location, °C or °F, and toggles for weather and nature, the Tools drawer and the week view.
  - VPNs can change the detected location. The weather chip shows ⓘ and a "Set your location" link until a city is set.
- **Data & privacy:** plain-language privacy bullets with the live On/Off status of each feature that goes online, plus a Chrome Sync toggle, hide journal in previews, export JSON, and clear all data (with a confirmation). There is no privacy policy link, because the store listing carries the policy.

### Reports (`reports-mockup.html`)
- **Range:** switch between 4 weeks, 12 weeks and the year.
- **Summary:** stacked days, % of days the 1 was finished, the longest stack (2 missed days allowed), and tasks pruned this week.
- **Kelp forest:** one frond per month. A full day (3 of 3 rings) grows a blade, a 2-ring day grows a float (pneumatocyst), and a 1-ring day adds a holdfast root. Quiet days take nothing away.
- **Year in marks:** two layouts. Calendar (the default) has days left to right and weeks top to bottom. It is focused on the current month with 2 weeks above and below, scrolls vertically, and ▲▼ jump by a month. Year strip is the 53 x 7 grid. Both use the same shapes as the week view, and hover or keyboard focus shows the day's details.
- **Tasks:** done, carried and pruned per week, with a kind nudge about pruned tasks.
- **Feelings:** a 2 x 2 grid of energy against pleasantness, with counts for each feeling word and no judgement.
- **Daily ritual:** the % of days for Affirm, Check in and Reflect, each with a weekly sparkline.
- **When you show up:** activity in each time period, pointing to your best window for the 1.
- **Privacy:** everything is computed on the device.

## Privacy claims: what the code must do for them to be true

The Data & privacy tab says: "By default, nothing about you is sent to us or to anyone else." These are the code changes needed for that to be true. Checked against `js/newtab.js` on main, 2026-11-29.

| Claim in the app | Today's code (main) | Change needed |
| --- | --- | --- |
| Live weather is off by default | Weather and daylight are on by default, and every new tab calls Open-Meteo | Default `envDisplay.weather` and `daylight` to false. Call Open-Meteo only when Live weather is on. |
| Only the city name is sent | Falls back to `navigator.geolocation`, then sends coordinates | Remove the geolocation fallback. Send only the chosen city's coordinates (from the bundled list), never a GPS position. |
| Sunrise, sunset, moon and season are worked out offline | Sunrise and sunset come from Open-Meteo. Moon and season are already local. | Compute sunrise and sunset locally (NOAA solar formula) from the city's coordinates. |
| Location is estimated from the time zone; picking a city sends nothing | City search calls the Open-Meteo geocoding API | Bundle a small city list (name, lat, lon, time zone). Pick the default from `Intl.DateTimeFormat().resolvedOptions().timeZone`. |
| Chrome Sync is off by default | Settings always use `chrome.storage.sync`, and tasks and journal sync when they fit | Store everything in `chrome.storage.local`. Write to `sync` only when "Use Chrome Sync" is on. |
| Currency rates only on request | Fetches only when Convert is pressed (already true) | None |
| No other requests | Google Fonts load when a custom font name is set | Bundle the theme fonts (all are SIL Open Font License) in the package, and remove the Google Fonts loading and the free-text font fields. |
| No analytics, ads or tracking | No such code (true) | Keep it that way, and re-check before each release. |

## Not yet designed
- First-run welcome
