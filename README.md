# Waste Lens - AI Waste Classification

An intelligent waste classification and recycling material detection platform powered by Google Gemini AI and React/Vite.

## Project Description

**Waste Lens** is an AI-powered visual waste sorting and material auditing web application. Users can upload an image, load a sample image, or capture a live photo via camera to detect visible discarded items, view an interactive material composition breakdown, identify special handling requirements, and export the results as CSV or tab-delimited text.

### Tech Stack
- **Frontend**: React 18 (`react`, `react-dom`), Vite 6 (`vite`, `@vitejs/plugin-react`), TypeScript / JSX, Recharts (`recharts`) for interactive donut and horizontal bar charts, Lucide React (`lucide-react`) for icons, and custom CSS (`src/styles.css`).
- **Backend & API**: Node.js, Express 4 (`express`), Multer (`multer` with memory storage up to 25 MB), `dotenv`, `tsx`, and `esbuild`.
- **Deployment & Hosting**: Pre-configured for Vercel with Serverless Functions (`/api/index.ts`, `/api/classify.ts`, `/api/health.ts`) and static `dist/` output, plus `server.ts` for local development and standalone Node.js hosting.

### Secret & Environment Variables
- **`GEMINI_API_KEY`** *(Required)*: Server-side Google Gemini API key used by `/api/classify` and `/api/health` to authenticate requests to the Gemini Vision API. Defined in `.env` locally (see `.env.example`) or configured in Vercel Project Environment Variables. No client-side API secrets are exposed.
- **`NODE_ENV`** *(Optional)*: Standard Node environment flag (`production` vs development) used in `server.ts` to switch between Vite dev middleware and serving static `dist/` build assets.

### Technology Used to Classify Waste
- **Google Gemini Multimodal Vision (`@google/genai` SDK)**: Uploaded images are buffered in memory via Multer, encoded as base64 `inlineData`, and sent to `ai.models.generateContent` alongside a structured engineering prompt (`CLASSIFICATION_PROMPT` in `server/app.ts`).
- **Model Fallback Chain**: Automatically attempts classification across `gemini-3.5-flash`, `gemini-3.7-flash`, `gemini-3.6-flash`, `gemini-3.8-flash`, and `gemini-flash-latest`.
- **Structured Parsing & Non-Waste Safeguard**: Returns `NO_WASTE_DETECTED` when images contain no trash (e.g., portraits, clean rooms, documents) to prevent false positives; otherwise outputs structured CSV rows (`Item_Description`, `Category`, `Visual_Volume_Percentage`, `Confidence_Score`, `Requires_Special_Handling`, `Reasoning`) parsed on the server.

### Database Used
- **None (Stateless / In-Memory Architecture)**: Waste Lens does not use a persistent database. Uploaded images are stored temporarily in server RAM (`multer.memoryStorage()`), processed on the fly by Gemini AI, and classification results live strictly in client-side React state with on-demand CSV download and clipboard export.

### Waste Categories
Visible waste items are classified into the following 9 categories:
1. **`plastic`** — Plastic bottles, crates, packaging, and containers
2. **`metal`** — Cans, scrap metal, foil, and metallic items
3. **`paper`** — Cardboard, paper packaging, and paper products
4. **`glass`** — Glass bottles, jars, and fragments
5. **`organic`** — Food waste and biodegradable organic matter
6. **`non-recyclable`** — Heavily soiled recyclable items, hazardous materials, or unrecoverable trash
7. **`e-waste`** — Electronics, cables, and electronic components
8. **`expired drugs`** — Medicine blister packs, pills, and pharmaceutical waste
9. **`other`** — Clearly visible waste items that cannot be mapped to any category above

## Features
- **Multimodal AI Classification**: Visual waste detection powered by Google Gemini models (`gemini-3.5-flash`, `gemini-3.7-flash`, `gemini-3.6-flash`).
- **Non-Waste Detection**: Accurately recognizes non-waste scenes (portraits, selfies, landscapes) without hallucinating garbage entries.
- **Detailed Material Breakdown**: Classifies items into Plastic, Metal, Paper, Glass, Organic, E-Waste, Expired Drugs, and Non-Recyclable with volume percentages and handling instructions.
- **Exporting**: One-click CSV download and clipboard export.

## Architecture

### System Overview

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

### AI Classification Pipeline (`server/app.ts`)
`CLASSIFICATION_PROMPT` enforces a two-stage structured inference contract with Gemini Vision:
1. **Stage 1 — Non-Waste Gatekeeper**: Checks if visible waste, litter, scrap, or recyclables exist. For non-waste scenes (e.g., selfies, portraits, animals, clean rooms, documents), the model returns `NO_WASTE_DETECTED: <explanation>`, preventing hallucinated rows.
2. **Stage 2 — Categorization & CSV Serialization**: Classifies every visible waste item into one of the 9 categories (`plastic`, `metal`, `paper`, `glass`, `organic`, `non-recyclable`, `e-waste`, `expired drugs`, `other`), applies domain rules for soiled/hazardous/electronic/medical waste, estimates `Visual_Volume_Percentage` summing to `100`, and outputs CSV parsed into JSON by `parseCSV()`.

### Layer Responsibilities

| Layer | Key Files | Responsibility |
| :--- | :--- | :--- |
| **Presentation (UI)** | `src/App.jsx`, `src/components/WasteDistributionChart.jsx`, `src/styles.css` | Manages file/camera state, sends `FormData` to `/api/classify`, renders Recharts donut/bar aggregations by category, and handles CSV/clipboard export. |
| **Serverless Bridge** | `api/index.ts`, `api/classify.ts`, `api/health.ts`, `vercel.json` | Exposes the Express app as Vercel functions with `bodyParser: false` so Multer can process multipart uploads directly. |
| **Local / Container Entry** | `server.ts`, `vite.config.js` | Boots Express on port `3000`, attaches Vite middleware in development, and serves `dist/` in production. |
| **Core API & AI Engine** | `server/app.ts` | Configures Multer (`memoryStorage`), validates `GEMINI_API_KEY`, executes the Gemini model fallback loop, and parses responses. |
| **Storage / State** | *Stateless (In-Memory)* | No database is used; image buffers live temporarily in server RAM during the request, and classification state lives in React memory. |

## Deploying on Vercel

This repository is pre-configured for one-click deployment on **Vercel** with Serverless Functions (`/api`) and a Vite React frontend.

### Step 1: Push or Import to GitHub
1. Push this project to a GitHub repository (or export it from Google AI Studio).

### Step 2: Import into Vercel
1. Go to [vercel.com](https://vercel.com) and log in.
2. Click **"Add New..."** > **"Project"**.
3. Select your repository and click **"Import"**.

### Step 3: Project Settings in Vercel
Vercel will automatically detect the settings from `vercel.json` and `package.json`:
- **Framework Preset**: `Vite`
- **Root Directory**: `./`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`

### Step 4: Configure Environment Variables
Under the **Environment Variables** section on Vercel, add:
- **`GEMINI_API_KEY`**: Your Google Gemini API key (from [Google AI Studio](https://aistudio.google.com/app/apikey)).

### Step 5: Deploy
Click **"Deploy"**. Vercel will build the frontend assets into `dist` and deploy `/api/index.ts` as a serverless function with generous execution limits.

---

## Local Development

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Add your GEMINI_API_KEY in .env

# Run local development server
npm run dev
```
Open `http://localhost:3000` in your browser.
