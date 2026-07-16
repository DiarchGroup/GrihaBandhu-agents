import "dotenv/config";
import { randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import cors from "cors";
import express from "express";
import { generateFloorPlan } from "./generate.ts";
import {
  NOTES_MAX_LENGTH,
  type Facing,
  type FloorPlanRequest,
  type KitchenStyle,
  type Unit,
} from "./prompt-template.ts";

const PORT = Number(process.env.PORT ?? 3001);
const COMPANY_NAME = process.env.COMPANY_NAME ?? "Our Company";

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const UNITS: Unit[] = ["ft", "m"];
const FACINGS: Facing[] = ["north", "south", "east", "west"];
const KITCHEN_STYLES: KitchenStyle[] = ["open", "separate"];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

/** Returns a sanitized request, or an error message if the input is unusable. */
function parseRequest(body: any): { request: FloorPlanRequest } | { error: string } {
  const plotWidth = Number(body?.plotWidth);
  const plotDepth = Number(body?.plotDepth);

  if (!Number.isFinite(plotWidth) || !Number.isFinite(plotDepth)) {
    return { error: "Plot width and depth are required." };
  }
  if (!UNITS.includes(body?.unit)) return { error: "Unit must be 'ft' or 'm'." };
  if (!FACINGS.includes(body?.facing)) return { error: "Facing must be north, south, east or west." };
  if (!KITCHEN_STYLES.includes(body?.kitchenStyle)) {
    return { error: "Kitchen style must be 'open' or 'separate'." };
  }

  const extras = Array.isArray(body?.extras)
    ? body.extras.filter((e: unknown): e is string => typeof e === "string").slice(0, 10)
    : [];

  const notes = typeof body?.notes === "string" ? body.notes.slice(0, NOTES_MAX_LENGTH) : undefined;

  return {
    request: {
      plotWidth: clamp(plotWidth, 15, 100),
      plotDepth: clamp(plotDepth, 15, 100),
      unit: body.unit,
      facing: body.facing,
      floors: 1, // Phase 1 is ground floor only, whatever the client sends.
      bedrooms: clamp(Number(body?.bedrooms) || 2, 1, 5),
      bathrooms: clamp(Number(body?.bathrooms) || 1, 1, 4),
      kitchenStyle: body.kitchenStyle,
      extras,
      notes,
    },
  };
}

app.post("/api/floor-plan/generate", async (req, res) => {
  const parsed = parseRequest(req.body);
  if ("error" in parsed) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  try {
    const { png, prompt } = await generateFloorPlan(parsed.request);
    const generationId = randomUUID();

    // Phase 1 storage: just drop it in the OS temp dir so a plan can be
    // eyeballed on the server. No S3, no DB.
    const tmpPath = path.join(os.tmpdir(), `floor-plan-${generationId}.png`);
    await writeFile(tmpPath, png);
    console.log(`[generate] saved ${tmpPath}`);

    res.json({
      imageBase64: png.toString("base64"),
      generationId,
      prompt, // TODO: remove from the response before shipping to prod.
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[generate] failed:", message);
    res.status(500).json({
      error: "We couldn't generate your plan just now. Please try again in a moment.",
    });
  }
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, hasApiKey: Boolean(process.env.OPENAI_API_KEY), company: COMPANY_NAME });
});

app.listen(PORT, () => {
  console.log(`Floor plan backend listening on http://localhost:${PORT}`);
  if (!process.env.OPENAI_API_KEY) {
    console.warn("WARNING: OPENAI_API_KEY is not set — /generate will fail.");
  }
});
