# Waste Lens - AI Waste Classification

An intelligent waste classification and recycling material detection platform powered by Google Gemini AI and React/Vite.

## Project Description

**Waste Lens** is an easy-to-use smart assistant for sorting trash and recyclables. You simply upload a photo, take a picture with your camera, or try the built-in sample photo. Within seconds, the app looks at the image, identifies every piece of waste it sees, shows a visual chart of what the pile is made of, warns you if anything needs special care, and lets you download the results as a spreadsheet.

### What It's Built With (In Plain English)
- **The Website You See**: Built with modern web tools (**React**, **Vite**, and **Recharts**) that make the page fast, responsive, and able to draw clear donut and bar charts of your waste breakdown.
- **The Behind-the-Scenes Engine**: Powered by a lightweight **Node.js** and **Express** server that receives your photo securely and hands it off to the AI for inspection.
- **Online Hosting**: Ready to run on **Vercel**, a cloud platform that hosts both the website and the behind-the-scenes image processor automatically.

### Secret Keys Needed
- **Google Gemini API Key (`GEMINI_API_KEY`)**: Think of this as a private password that lets the app talk to Google's AI service. It stays hidden safely on the server (never shown in the browser).
- **Environment Mode (`NODE_ENV`)**: An optional setting that simply tells the app whether it is running in test mode on your computer or live on the internet.

### How the AI Identifies Waste
- **Smart Image Recognition**: When you submit a photo, the app sends it to **Google Gemini Vision** (specifically the **Gemini Flash** AI models). Just like a recycling expert looking at a photo, the AI inspects what is inside.
- **Built-in Backup Models**: If the main AI model (`gemini-3.5-flash`) is busy or unavailable, the app automatically tries backup Gemini Flash models so your request still works smoothly.
- **False-Alarm Protection**: If you accidentally upload a selfie, a pet photo, or a clean room with no trash, the AI recognizes that there is no waste in the picture and tells you politely instead of guessing wrong items.
- **Detailed Breakdown**: For real waste photos, the AI lists each item, estimates how much space it takes up (adding up to 100%), notes how confident it is, and flags if special handling is needed (such as broken glass, electronics, or medicine).

### Where Data Is Stored (Database)
- **No Database Used (Complete Privacy)**: Waste Lens does **not** save your photos or results in a database. Your image is only held briefly in temporary computer memory while the AI looks at it, and your results stay only on your screen until you download them or close the page.

### The 9 Waste Categories
The app sorts everything it finds into one of these 9 easy-to-understand groups:
1. **Plastic** — Bottles, bags, food containers, crates, and plastic packaging
2. **Metal** — Soda cans, tin foil, scrap metal, and metal lids
3. **Paper** — Cardboard boxes, newspapers, paper bags, and wrappers
4. **Glass** — Glass bottles, jars, and broken glass pieces
5. **Organic** — Leftover food, fruit peels, yard waste, and compostable items
6. **Non-Recyclable** — Dirty/food-soaked recyclables or dangerous items that cannot go in standard recycling
7. **E-Waste** — Old electronics, wires, chargers, and batteries
8. **Expired Drugs** — Old medicine bottles, pill blister packs, and loose pills
9. **Other** — Any clearly visible trash that does not fit into the groups above

## Features
- **Multimodal AI Classification**: Visual waste detection powered by Google Gemini models (`gemini-3.5-flash`, `gemini-3.7-flash`, `gemini-3.6-flash`).
- **Non-Waste Detection**: Accurately recognizes non-waste scenes (portraits, selfies, landscapes) without hallucinating garbage entries.
- **Detailed Material Breakdown**: Classifies items into Plastic, Metal, Paper, Glass, Organic, E-Waste, Expired Drugs, and Non-Recyclable with volume percentages and handling instructions.
- **Exporting**: One-click CSV download and clipboard export.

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
