# Waste Lens

**Waste Lens** is a full-stack AI web application that classifies visible waste materials in a photo. Upload an image, snap one with your camera, or load the built-in sample — Gemini Vision inspects every item, assigns it to one of nine waste categories, estimates each material's volume share, flags anything that needs special disposal, and returns the full breakdown as an interactive chart and exportable table.

---

## How It Works

```
Browser (React SPA)
  │  POST /api/classify  (multipart/form-data, up to 25 MB)
  │  GET  /api/health
  ▼
Routing layer
  ├─ Vercel production  → /api/*.ts  serverless functions  (maxDuration: 60 s)
  └─ Local dev / Docker → Express on :3000 + Vite middleware
  ▼
server/app.ts  (Express + Multer memory storage)
  │  Base64-encodes image → builds multimodal prompt
  ▼
Google Gemini Vision  (gemini-3.5-flash → 3.7 → 3.6 → 3.8 → flash-latest fallback)
  │  Returns either NO_WASTE_DETECTED:<reason>  or  strict CSV
  ▼
parseCSV() → JSON  →  React renders chart + table
```

### Two-stage AI prompt

The classification prompt (`server/app.ts → CLASSIFICATION_PROMPT`) instructs Gemini to follow two stages before writing any output:

1. **Non-waste gatekeeper** — decides whether the image contains waste at all. Selfies, portraits, clean rooms, landscapes, and plain documents get a `NO_WASTE_DETECTED` response instead of hallucinated rows.
2. **Categorisation & CSV serialisation** — identifies every visible waste item, assigns one of nine categories, estimates visual volume percentages that must sum to 100, scores confidence (0–1), sets a `Requires_Special_Handling` flag, and writes one CSV row per item. The backend parses this CSV into JSON.

---

## Features

| | |
|---|---|
| 📷 **Three input modes** | Drag-and-drop / file picker, live camera capture (WebRTC + Canvas), or built-in sample image |
| 🤖 **Gemini Vision classification** | 9-category waste detection with per-item confidence scores and special-handling flags |
| 🔄 **Model fallback chain** | Automatically retries across five Gemini Flash model variants if one is unavailable |
| 🛡️ **Non-waste detection** | Returns a plain-language notice instead of fabricated items for non-waste images |
| 📊 **Interactive charts** | Recharts donut and horizontal bar chart showing material composition by volume; toggle between views |
| 📋 **Data export** | One-click CSV download (named after the source file) and clipboard copy of the results table |
| 🔒 **Zero persistence** | No database, no file storage — the image lives in RAM for the duration of one request |

---

## The 9 Waste Categories

| Category | What it covers |
|---|---|
| `plastic` | Bottles, bags, food containers, packaging, crates |
| `metal` | Cans, tin foil, scrap metal, lids |
| `paper` | Cardboard, newspapers, paper bags, wrappers |
| `glass` | Bottles, jars, broken glass |
| `organic` | Food scraps, fruit peels, yard waste, compostable matter |
| `non-recyclable` | Contaminated/soiled recyclables, hazardous waste not covered below |
| `e-waste` | Electronics, circuit boards, chargers, cables, batteries |
| `expired drugs` | Medicine bottles, blister packs, loose pills |
| `other` | Clearly visible waste that doesn't fit any category above |

Each row in the results also carries a `Visual_Volume_Percentage` (all rows sum to 100), a `Confidence_Score` (0–1), `Requires_Special_Handling` (TRUE/FALSE), and a brief `Reasoning` field.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 6, Recharts 3, Lucide React |
| Backend | Node.js, Express 4, Multer (memory storage) |
| AI | Google Gemini Vision (`@google/genai`) |
| Deployment | Vercel (serverless `/api` + Vite SPA) |
| Language | TypeScript 5 (backend/config), JSX (React components) |
| Build | Vite (frontend), esbuild (server bundle for production/Docker) |

---

## Project Structure

```
├── api/
│   ├── index.ts        # Vercel serverless entry — mounts Express app, bodyParser: false
│   ├── classify.ts     # POST /api/classify
│   └── health.ts       # GET  /api/health
├── server/
│   └── app.ts          # Express factory, Multer, CLASSIFICATION_PROMPT, parseCSV, Gemini loop
├── src/
│   ├── components/
│   │   └── WasteDistributionChart.jsx  # Recharts donut/bar chart + legend
│   ├── App.jsx         # Main UI: file/camera state, classify call, results table, export
│   ├── main.tsx        # Vite entry point
│   └── styles.css      # All styles (DM Mono + Manrope, earth-tone palette)
├── public/
│   └── west4.jpg       # Built-in sample waste image
├── server.ts           # Local dev + Docker entry — boots Express on :3000, attaches Vite
├── index.html          # HTML shell (points to /src/main.tsx)
├── vite.config.js      # Vite config (host 0.0.0.0, port 3000, React plugin)
├── vercel.json         # Vercel: Vite framework, /api/* rewrites, SPA fallback
└── package.json        # Scripts: dev, build, start, lint
```

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Create your environment file
cp .env.example .env
# Edit .env and set your Gemini API key:
# GEMINI_API_KEY=your_key_here

# 3. Start the dev server (Express + Vite middleware, port 3000)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The dev server uses `tsx` to run `server.ts` directly — no build step needed. Hot-reload is intentionally disabled (`hmr: false`) to keep the Express and Vite layers compatible.

---

## Production Build

```bash
npm run build
# Produces:
#   dist/           ← Vite-bundled SPA
#   dist/server.cjs ← esbuild-bundled Express server for Node / Docker

npm start           # Serves dist/ on port 3000
```

---

## Deploy to Vercel

Vercel reads `vercel.json` automatically. No manual framework selection needed.

1. Push this repository to GitHub.
2. Go to [vercel.com](https://vercel.com) → **Add New… → Project** → import your repo.
3. Vercel detects the Vite framework. Build command is `npm run build`, output directory is `dist`.
4. Under **Environment Variables**, add:
   - `GEMINI_API_KEY` — your key from [Google AI Studio](https://aistudio.google.com/app/apikey)
5. Click **Deploy**.

The `/api/*` routes are served as serverless functions with `bodyParser: false` so Multer can handle the multipart upload directly. All other paths fall back to `dist/index.html` for client-side routing.

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | Yes | Google Gemini API key. Server-side only — never exposed to the browser. |
| `NODE_ENV` | No | Set to `production` to serve `dist/` statically instead of using Vite middleware. |

---

## API Reference

### `POST /api/classify`

Accepts `multipart/form-data` with a single field `image` (JPG, PNG, WEBP, max 25 MB).

**Success response — waste detected:**
```json
{
  "rows": [
    {
      "Item_Description": "Crushed plastic bottle",
      "Category": "plastic",
      "Visual_Volume_Percentage": "45",
      "Confidence_Score": "0.95",
      "Requires_Special_Handling": "FALSE",
      "Reasoning": "Clear PET bottle, slightly crushed, no visible contamination."
    }
  ],
  "model": "gemini-3.5-flash"
}
```

**Success response — no waste detected:**
```json
{
  "noWaste": true,
  "message": "The image shows a person's face. No waste or recyclable materials are visible.",
  "rows": [],
  "model": "gemini-3.5-flash"
}
```

**Error responses:** `400` (no image), `500` (missing API key), `502` (all Gemini models failed).

### `GET /api/health`

```json
{ "status": "ok", "hasGeminiKey": true, "model": "gemini-3.5-flash" }
```
