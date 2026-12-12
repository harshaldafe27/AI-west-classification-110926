# Project Architecture & Directory Layout

## Directory Structure

```
├── api/                   # Vercel Serverless Functions
│   ├── index.ts           # Main API router & handler
│   ├── classify.ts        # Direct endpoint for POST /api/classify
│   └── health.ts          # Direct endpoint for GET /api/health
├── server/                # Backend services and logic
│   └── app.ts             # Express app factory, Gemini vision client, CSV parsing
├── src/                   # Frontend React Application
│   ├── components/
│   │   └── WasteDistributionChart.jsx  # Recharts donut & horizontal bar summary chart
│   ├── App.jsx            # Main React UI component
│   ├── main.tsx           # Primary TypeScript entry point for Vite
│   ├── main.jsx           # Compatibility bridge
│   └── styles.css         # Styling
├── public/                # Static public assets
│   └── west4.jpg          # Sample test image
├── index.html             # HTML entry point (points to /src/main.tsx)
├── server.ts              # Local dev server & Cloud Run container entry point
├── vercel.json            # Vercel framework & routing configuration
├── vite.config.js         # Vite bundler configuration
└── package.json           # Dependencies and build scripts
```

## System Overview

```text
+-----------------------------------------------------------------------------------+
|                                CLIENT (Browser / SPA)                             |
|  React 18 + Vite 6  (/src/main.tsx -> /src/App.jsx)                               |
|                                                                                   |
|  [Input Sources]                    [Visualization & Export]                      |
|   • Drag & Drop / File Picker        • WasteDistributionChart (Recharts Donut/Bar)|
|   • Camera Capture (WebRTC+Canvas)   • Results Table + Category Badges            |
|   • Sample Image (/west4.jpg)        • Non-Waste Notice Card                      |
|                                      • CSV File Export & Clipboard Copy           |
+-----------------------------------------+-----------------------------------------+
                                          |
                                          | POST /api/classify (multipart/form-data)
                                          | GET  /api/health
                                          v
+-----------------------------------------------------------------------------------+
|                         ROUTING & RUNTIME LAYER                                   |
|                                                                                   |
|  [Vercel Production (vercel.json)]        [Local Dev / Node Server (server.ts)]   |
|   • /api/* -> /api/*.ts Serverless         • Express on 0.0.0.0:3000              |
|     (bodyParser: false, maxDuration: 60)   • Dev: Vite middleware (hmr: false)    |
|   • /*     -> dist/index.html (SPA)        • Prod: Static dist/ + SPA fallback    |
+-----------------------------------------+-----------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
|                    BACKEND API & AI PIPELINE (/server/app.ts)                     |
|                                                                                   |
|  1. Express Router (createApiApp)                                                 |
|     └─> Multer Memory Storage (RAM buffer, max 25 MB, no disk/DB persistence)     |
|                                                                                   |
|  2. Multimodal Request Builder                                                    |
|     └─> Base64 inlineData (image) + CLASSIFICATION_PROMPT                         |
|                                                                                   |
|  3. Gemini Model Fallback Loop (@google/genai SDK + process.env.GEMINI_API_KEY)   |
|     └─> gemini-3.5-flash -> 3.7-flash -> 3.6-flash -> 3.8-flash -> flash-latest   |
|                                                                                   |
|  4. Two-Stage Prompt Decision & Parser                                            |
|     ├─> Stage 1 (NO_WASTE_DETECTED) -> JSON { noWaste: true, message, rows: [] }  |
|     └─> Stage 2 (Valid CSV) -> parseCSV() -> JSON { rows: [...], model }          |
+-----------------------------------------+-----------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
|                        EXTERNAL AI SERVICE                                        |
|  Google Gemini Vision API (ai.models.generateContent)                             |
+-----------------------------------------------------------------------------------+
```

## AI Classification Pipeline (`server/app.ts`)
`CLASSIFICATION_PROMPT` enforces a two-stage structured inference contract with Gemini Vision:
1. **Stage 1 — Non-Waste Gatekeeper**: Checks if visible waste, litter, scrap, or recyclables exist. For non-waste scenes (e.g., selfies, portraits, animals, clean rooms, documents), the model returns `NO_WASTE_DETECTED: <explanation>`, preventing hallucinated rows.
2. **Stage 2 — Categorization & CSV Serialization**: Classifies every visible waste item into one of the 9 categories (`plastic`, `metal`, `paper`, `glass`, `organic`, `non-recyclable`, `e-waste`, `expired drugs`, `other`), applies domain rules for soiled/hazardous/electronic/medical waste, estimates `Visual_Volume_Percentage` summing to `100`, and outputs CSV parsed into JSON by `parseCSV()`.

## Layer Responsibilities

| Layer | Key Files | Responsibility |
| :--- | :--- | :--- |
| **Presentation (UI)** | `src/App.jsx`, `src/components/WasteDistributionChart.jsx`, `src/styles.css` | Manages file/camera state, sends `FormData` to `/api/classify`, renders Recharts donut/bar aggregations by category, and handles CSV/clipboard export. |
| **Serverless Bridge** | `api/index.ts`, `api/classify.ts`, `api/health.ts`, `vercel.json` | Exposes the Express app as Vercel functions with `bodyParser: false` so Multer can process multipart uploads directly. |
| **Local / Container Entry** | `server.ts`, `vite.config.js` | Boots Express on port `3000`, attaches Vite middleware in development, and serves `dist/` in production. |
| **Core API & AI Engine** | `server/app.ts` | Configures Multer (`memoryStorage`), validates `GEMINI_API_KEY`, executes the Gemini model fallback loop, and parses responses. |
| **Storage / State** | *Stateless (In-Memory)* | No database is used; image buffers live temporarily in server RAM during the request, and classification state lives in React memory. |

## Vercel Deployment Settings
- **Framework Preset**: `Vite`
- **Build Command**: `vite build` or `npm run build`
- **Output Directory**: `dist`
- **Environment Variables**: `GEMINI_API_KEY`
- The `/api` directory handles backend routing automatically with `bodyParser: false` to allow `multer` to handle image payloads directly.
