# MSC + The Zone Menu

**Live website:** [msc-zone-menu.onrender.com](https://msc-zone-menu.onrender.com)

Dining comparison app for PVAMU with:
- side-by-side MSC vs Zone comparison
- automatic meal selection using campus Central time, plus breakfast / brunch / lunch / dinner and lunch + dinner buttons
- prominent saved favourites list, today’s matches by venue and meal, and a favourites-only filter
- food preferences saved on this device and restored when you return

## Local development

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
```

Run regression checks with `npm test`.

Use Node.js 22.12+ (or 20.19+) for Vite 8.

## Menu availability

Menus load directly from the Sodexo API. A successful empty response means no menu is published for that date; choose another date under **Dates & options**. Failed requests show a separate error, and each venue loads independently. Weekend dates are checked rather than assumed closed.

Favourites stay in this browser on this device. Saved favourites appear at the top even when they are absent from today’s menu. The menu below still follows the selected meal, date, venue, and dietary filters.

On phones, venue panels stack vertically, filters scroll horizontally, and actions have larger touch targets.

Build output is generated in `dist/`.

## Deploy on Render

This repo includes `render.yaml` for automatic deployment:
- Build Command: `npm run build`
- Publish Directory: `dist`

The live site is [msc-zone-menu.onrender.com](https://msc-zone-menu.onrender.com).
The production source is the GitHub `main` branch. Push production updates to `main` for the connected Render service to deploy.

## Install on mobile (PWA)

This app is configured as an installable Progressive Web App.

- **Android (Chrome):**
  - Open deployed URL
  - Tap browser menu -> **Install app** / **Add to Home screen**
- **iPhone (Safari):**
  - Open deployed URL
  - Tap **Share** -> **Add to Home Screen**

The calorie tracker and Add actions have been removed. Selecting a food filter shows a list ranked by protein across the selected venues and meal. Food preferences are saved in local storage; Clear also clears the saved preferences. Every row labels its venue and meal; the highest-protein match is highlighted first. High protein requires 15g+ per item. Meal and venue buttons can narrow the list afterward.

## Verify the live API

Run `npm run check:api` (optionally `npm run check:api -- YYYY-MM-DD`). This compares the configured menu IDs with each official dining page before checking the selected date. Menu IDs can change between terms: an old ID may return HTTP 200 with an empty list. Cache entries include the upstream menu ID so a configuration update cannot reuse old empty results.

## Automatic meal filter

Auto is enabled on every visit and checks campus time every 30 seconds and when the app regains focus. It chooses a meal currently being served at the selected venue(s), the next service between meals, or the final meal after closing. Selecting a meal manually pauses Auto until Auto is selected again. Food preferences and favourites-only filtering preserve the meal selection. Today's date rolls forward at midnight Central time when viewing today.

Regular hours were verified on November 30, 2026 against [MSC](https://pvamu.sodexomyway.com/en-us/locations/msc-dining-facility) and [The Zone](https://pvamu.sodexomyway.com/en-us/locations/the-zone). MSC lists breakfast Monday–Thursday 7–10 AM, weekday lunch 11 AM–2 PM, weekend brunch 11 AM–1 PM, and dinner at 4 PM (ending 6 PM Friday/Saturday and 7 PM otherwise). The Zone lists weekday lunch noon–3 PM and Monday–Thursday dinner 4–7 PM; it is closed Friday evening and weekends. When The Zone has no services that day, Auto uses MSC's meal as a browsing fallback and labels The Zone closed. These are regular hours; holiday exceptions are not inferred. Update `js/services/mealSchedule.js` when published hours change.
