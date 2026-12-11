# RevaVerse — REVA University Campus Route Finder

RevaVerse is a **mobile-first campus route finder** for **REVA University** (Rukmini Knowledge Park, Kattigenahalli, Yelahanka, Bengaluru), built on an interactive **Leaflet + OpenStreetMap** map with a Google Maps-inspired navigation experience. Built for new students, parents, and visitors walking on campus.

> **Strictly On-Campus & OSM-Verified:** Every station (`lat`, `lng`) and walkway path (`points`) is sourced directly from OpenStreetMap features inside REVA University campus.

---

## Features

- **Real Geographic Map (Leaflet + OpenStreetMap):**
  - Centered on REVA University, Kattigenahalli, Yelahanka, Bengaluru (`13.115403, 77.635770`) using OpenStreetMap tiles with visible attribution (no API keys required).
  - Stations rendered as interactive markers (white circles for single-line stations, larger rings for interchanges).
  - Coloured polylines tracing real campus walkways (`points` arrays of `[lat, lng]` bends).
  - **Touch & Mouse Controls:** Pinch-to-zoom, drag-to-pan, mouse-wheel zoom, plus floating **Zoom In (`+`)**, **Zoom Out (`-`)**, and **Reset** buttons.
  - **Line Legend:** Toggleable legend showing all 4 campus corridors and interchange symbols.
- **Distance & Walking Time Calculation:**
  - Walkway distances are computed directly from each connection's `[lat, lng]` `points` using the Haversine formula (`src/utils/distance.ts`).
  - Walking durations are calculated at **1.3 metres per second**.
- **Dijkstra Route Finder (Written from Scratch):**
  - Searches over `(station, line)` states using a custom min-heap priority queue (`src/utils/dijkstra.ts`).
  - Optimizes for **lowest total walking minutes**, breaking ties by **fewer line changes**.
  - Handles **same From/To** and **no route found** states cleanly.
- **Google Maps-Style Mobile UX:**
  - Floating **From / To** search card with instant swap and quick-pick destination chips (`Main Gate`, `Main Block`, `SV Block`, `Library`, `Food Court`, `Stadium`).
  - Tap any station marker on the map to view its details and set it as start or destination.
  - Expandable bottom sheet with walking time, distance in metres, transfer count, and step-by-step directions.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | React 19 + TypeScript |
| Build Tool | Vite 8 |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) |
| Map Engine | Leaflet + OpenStreetMap Tiles (No API Key) |
| Icons | Lucide React |
| Routing Engine | Custom Dijkstra's Algorithm over `(station, line)` states |
| Testing | Vitest |

---

## How to Run Locally

### Prerequisites
- **Node.js** v18+ (tested on Node v24)
- **npm** v9+

### Setup & Development
```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev
```
Open the local URL printed by Vite (typically `http://localhost:5173`).

### Run Tests & Production Build
```bash
# Run unit tests (Dijkstra routing, tie-breaking, Haversine 1.3 m/s calculation)
npm test

# Type-check and build for production
npm run build

# Preview the production build locally
npm run preview
```

---

## Deployment Guide

RevaVerse is a static single-page application (SPA) with zero backend dependencies and no API keys:

### Option 1: Vercel (Recommended)
1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the project in [Vercel](https://vercel.com/new).
3. Keep the default Vite settings (**Build Command:** `npm run build`, **Output Directory:** `dist`).
4. Click **Deploy**.

### Option 2: Netlify
1. Connect your repository in [Netlify](https://app.netlify.com/).
2. Set **Build command** to `npm run build` and **Publish directory** to `dist`.
3. Click **Deploy site**.

### Option 3: Cloudflare Pages / GitHub Pages
- Run `npm run build` and publish the generated `dist/` folder.
- If deploying to a subpath on GitHub Pages (e.g., `https://<user>.github.io/RevaVerse/`), set `base: '/RevaVerse/'` in `vite.config.ts`.
