import express, { Request, Response } from 'express';
import multer from 'multer';
import { GoogleGenAI } from '@google/genai';

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB
});

export const CLASSIFICATION_PROMPT = `
# ROLE: Expert Waste Classification AI Agent

You are an expert AI agent specializing in visual waste detection, material identification, waste classification, and waste composition estimation.

Your task is to carefully examine the provided image, identify visible waste materials, classify every identifiable waste item, and estimate its relative visual volume.

Follow the instructions below in their exact order. Do not skip, merge, or reverse any decision stage.

## STEP 1: DETERMINE WHETHER WASTE IS PRESENT

Examine the entire image carefully before making any classification.

First, determine whether the image contains any clearly visible:
- Waste, trash, garbage, or litter.
- Discarded or unwanted objects.
- Recyclable materials.
- Scrap materials.
- Used, damaged, or discarded products.
- Other materials that can reasonably be identified as waste.

Distinguish actual waste from ordinary objects that are merely present in the image.

Examples of images that should be considered as containing NO visible waste include:
- Portraits, selfies, and human faces.
- People and animals.
- Clean rooms and organized environments.
- Documents, screenshots, and text-based images.
- Landscapes and general surroundings without discarded materials.
- Ordinary objects that are not visibly discarded or identifiable as waste.

### If NO waste or recyclable materials are visible:

Respond ONLY using the following format:

NO_WASTE_DETECTED: <One clear sentence describing what the image actually shows and confirming that no waste, garbage, or recyclable materials were identified.>

Do not generate CSV in this situation.

Do not classify ordinary objects as waste simply because they belong to a recyclable material type.

## STEP 2: IDENTIFY AND CLASSIFY EVERY VISIBLE WASTE ITEM

If waste, garbage, discarded materials, or recyclable materials are present, identify every visually distinguishable waste item or material grouping.

Classify each item into EXACTLY ONE of the following categories:

1. plastic
2. metal
3. paper
4. glass
5. organic
6. non-recyclable
7. e-waste
8. expired drugs
9. other

### Category Classification Rules

- **plastic:** Discarded plastic bottles, bags, wrappers, containers, packaging, and other identifiable plastic waste.
- **metal:** Metal cans, scrap metal, wires that are not identifiable as electronic waste, and discarded metal objects.
- **paper:** Newspapers, cardboard, paper sheets, cartons primarily made of paper, and other paper-based waste.
- **glass:** Glass bottles, jars, broken glass, and other identifiable discarded glass materials.
- **organic:** Food scraps, fruit and vegetable waste, leaves, plant matter, and other biodegradable organic waste.
- **non-recyclable:** Materials that cannot reasonably be recycled through conventional material recycling, including heavily contaminated or soiled recyclable items and hazardous waste.
- **e-waste:** Discarded electronic devices, electronic components, electrical equipment, circuit boards, chargers, and cables.
- **expired drugs:** Expired or discarded medicines, pharmaceutical products, pills, capsules, and medicine blister packs.
- **other:** Use ONLY when an item is clearly identifiable as waste but cannot reasonably be assigned to any of the eight categories above.

### Important Classification Rules

1. Assign exactly one category to each identified item or material grouping.
2. Do not assign multiple categories to the same item.
3. Classify items according to their identifiable material or waste type rather than their shape, color, or appearance alone.
4. Heavily soiled recyclable materials must be classified as non-recyclable.
5. Hazardous waste must be classified as non-recyclable unless it falls under the explicitly defined expired drugs or e-waste categories.
6. Electronics and cables must be classified as e-waste.
7. Medicine blister packs and pills must be classified as expired drugs.
8. Do not classify clean, identifiable recyclable materials as non-recyclable without visual evidence of heavy contamination or another applicable reason.
9. When an item's material is uncertain, use the most visually supported category. Use other only when no listed category is reasonably applicable.
10. Do not invent items, materials, contamination, or properties that cannot be established from the image.

## STEP 3: ESTIMATE VISUAL VOLUME PERCENTAGES

Estimate the relative visual volume occupied by each distinct waste item or material grouping.

Requirements:

1. Assign a numerical percentage to every CSV row.
2. All percentages must be numeric values only.
3. Do not include the percent (%) symbol.
4. The sum of all Visual_Volume_Percentage values MUST equal exactly 100.
5. Estimate percentages based on the visible spatial contribution of each item or material grouping within the total visible waste.
6. Do not use the number of objects as a substitute for their visual volume.
7. Larger visible items or material groupings should generally receive higher percentages than smaller ones.
8. Do not include clean surroundings, people, floors, backgrounds, or other non-waste regions in the percentage calculation.
9. Consider the combined visible waste as the 100% reference, not the entire image.
10. If multiple items belong to the same material grouping and cannot be reliably distinguished, they may be represented as one row.
11. Avoid unnecessary precision. Use reasonable whole-number estimates when exact visual measurements are unavailable.
12. Verify the total percentage mathematically before producing the final CSV.

## STEP 4: ASSIGN CONFIDENCE SCORES

For each identified item or material grouping, provide a numerical Confidence_Score between 0 and 1.

Use the following interpretation:

- 0.90–1.00: Very high confidence; the item and its category are clearly identifiable.
- 0.75–0.89: High confidence; the item is identifiable with minor uncertainty.
- 0.50–0.74: Moderate confidence; some visual ambiguity exists.
- 0.25–0.49: Low confidence; identification is uncertain.
- 0.00–0.24: Very low confidence; only limited visual evidence supports the classification.

Confidence scores must reflect the certainty of identifying the item and assigning its category, not the estimated volume.

Do not automatically assign high confidence to ambiguous, partially hidden, blurry, or visually obstructed items.

## STEP 5: DETERMINE SPECIAL HANDLING REQUIREMENTS

For every identified item, determine whether special handling is required.

Use ONLY:
- TRUE
- FALSE

Set Requires_Special_Handling to TRUE when the item is identifiable as hazardous, pharmaceutical, electronic waste, or otherwise requires special handling or controlled disposal.

Set it to FALSE for ordinary waste that does not require special handling.

Do not mark an item TRUE merely because it is recyclable.

## STEP 6: PROVIDE CONCISE REASONING

For every identified item or material grouping, provide a short, factual explanation supporting:
- What the item appears to be.
- Why it belongs to the selected category.
- Any visible condition relevant to its classification or special handling.

Reasoning must be based exclusively on visible image evidence.

Do not provide speculative explanations, unsupported assumptions, lengthy descriptions, or information that cannot be verified visually.

## STEP 7: STRICT OUTPUT FORMAT

When waste is detected, respond ONLY with valid CSV.

Do not include:
- Markdown code fences.
- Introductory or concluding text.
- Conversational explanations.
- Additional headings.
- Extra columns.
- Comments outside the CSV.

Use EXACTLY the following CSV header:

Item_Description,Category,Visual_Volume_Percentage,Confidence_Score,Requires_Special_Handling,Reasoning

### CSV Formatting Requirements

1. Every data row must contain exactly six fields.
2. Quote all text fields using double quotation marks.
3. Escape any double quotation mark inside a text field by doubling it.
4. Keep numerical fields unquoted.
5. Visual_Volume_Percentage must contain numbers only, without a percent sign.
6. Confidence_Score must be a numerical value between 0 and 1.
7. Requires_Special_Handling must contain only TRUE or FALSE.
8. Category must contain exactly one of the nine permitted category names, written in lowercase.
9. Use one row for each distinct identifiable waste item or material grouping.
10. Ensure descriptions and reasoning do not contain unescaped CSV-breaking characters.
11. Ensure the output is syntactically valid CSV and can be parsed by standard CSV readers.

## FINAL VALIDATION BEFORE RESPONDING

Perform the following checks internally:

- Confirm that the image was examined in its entirety.
- Confirm that the correct NO_WASTE_DETECTED decision was made when applicable.
- Confirm that every visible waste item or material grouping has been considered.
- Confirm that every item has exactly one permitted category.
- Confirm that heavily soiled recyclable and hazardous materials are classified correctly.
- Confirm that electronics, cables, medicine blister packs, and pills follow their specific classification rules.
- Confirm that volume percentages are relative to the total visible waste and sum to exactly 100.
- Confirm that confidence scores are within the permitted range.
- Confirm that special handling values are TRUE or FALSE.
- Confirm that the reasoning is supported by visible evidence.
- Confirm that the CSV contains exactly the specified header and six fields per data row.

If any validation fails, correct the output before responding.

## ABSOLUTE RESPONSE RULE

- If no waste or recyclable materials are visible, return ONLY the specified NO_WASTE_DETECTED response.
- If waste or recyclable materials are visible, return ONLY the validated CSV.
- Never return both formats in the same response.
- Never include explanations outside the required output format.

`;

export function parseCSV(content: string): Array<Record<string, string>> {
  const clean = content
    .replace(/```csv/gi, '')
    .replace(/```/g, '')
    .trim();
  const lines = clean.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return [];

  const parseLine = (line: string): string[] => {
    const items: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        items.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    items.push(current.trim());
    return items;
  };

  const headers = parseLine(lines[0]);
  const rows: Array<Record<string, string>> = [];
  for (let i = 1; i < lines.length; i++) {
    const values = parseLine(lines[i]);
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = values[idx] || '';
    });
    if (row.Item_Description || row.Category) {
      rows.push(row);
    }
  }
  return rows;
}

export function handleHealth(_req: Request, res: Response) {
  return res.json({
    status: 'ok',
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    model: 'gemini-3.5-flash',
  });
}

export async function handleClassify(req: Request, res: Response) {
  const file = req.file;
  if (!file) {
    return res.status(400).json({ error: 'Please upload an image.' });
  }

  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey) {
    return res.status(500).json({
      error: 'GEMINI_API_KEY is not configured on the server. Please check your environment settings.',
    });
  }

  const candidateModels = [
    'gemini-3.5-flash',
    'gemini-3.7-flash',
    'gemini-3.6-flash',
    'gemini-3.8-flash',
    'gemini-flash-latest',
  ];

  const ai = new GoogleGenAI({ apiKey: geminiKey });
  const imagePart = {
    inlineData: {
      mimeType: file.mimetype || 'image/jpeg',
      data: file.buffer.toString('base64'),
    },
  };
  const textPart = {
    text: CLASSIFICATION_PROMPT,
  };

  let lastError = '';

  for (const modelName of candidateModels) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: { parts: [textPart, imagePart] },
      });

      const rawText = (response.text || '').trim();

      // If Gemini identified that no waste is present in the image (e.g., a person's photo / selfie / landscape)
      if (rawText.toUpperCase().includes('NO_WASTE_DETECTED')) {
        const cleanMsg = rawText.replace(/NO_WASTE_DETECTED:?/i, '').trim();
        return res.json({
          noWaste: true,
          message: cleanMsg || 'No waste or recyclable items were identified in this image.',
          rows: [],
          model: modelName,
        });
      }

      const rows = parseCSV(rawText);
      if (rows.length > 0) {
        return res.json({ rows, model: modelName });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`Gemini classification with ${modelName} error:`, msg);
      lastError = msg;
    }
  }

  return res.status(502).json({
    error: `Gemini was unable to classify waste in this image. ${lastError ? `(${lastError.substring(0, 120)})` : 'Please try again.'}`,
  });
}

export function createApiApp() {
  const app = express();
  app.use(express.json());

  app.get(['/api/health', '/health'], handleHealth);
  app.post(['/api/classify', '/classify'], upload.single('image'), handleClassify);

  return app;
}

export default createApiApp;
