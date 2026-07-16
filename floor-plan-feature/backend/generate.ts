import OpenAI from "openai";
import { buildPrompt, type FloorPlanRequest } from "./prompt-template.ts";

const MODEL = process.env.OPENAI_MODEL ?? "gpt-image-1-mini";
const TIMEOUT_MS = 60_000;

let client: OpenAI | null = null;

function getClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not set. Copy .env.example to .env and add your key.");
  }
  if (!client) client = new OpenAI({ apiKey, timeout: TIMEOUT_MS });
  return client;
}

/**
 * gpt-image only accepts a fixed set of sizes, so snap the plot's width:depth to
 * the closest one. Without this a 30x40 plot gets drawn into a square canvas and
 * the model distorts the layout to fill it.
 */
const SIZES: Array<{ value: "1024x1024" | "1536x1024" | "1024x1536"; ratio: number }> = [
  { value: "1024x1536", ratio: 1024 / 1536 }, // portrait
  { value: "1024x1024", ratio: 1 }, // square
  { value: "1536x1024", ratio: 1536 / 1024 }, // landscape
];

export function pickSize(plotWidth: number, plotDepth: number): (typeof SIZES)[number]["value"] {
  const target = plotWidth / plotDepth;
  return SIZES.reduce((best, candidate) =>
    Math.abs(candidate.ratio - target) < Math.abs(best.ratio - target) ? candidate : best,
  ).value;
}

export interface GenerationResult {
  png: Buffer;
  prompt: string;
}

export async function generateFloorPlan(input: FloorPlanRequest): Promise<GenerationResult> {
  const ai = getClient();
  const prompt = buildPrompt(input);
  const size = pickSize(input.plotWidth, input.plotDepth);

  console.log(`[generate] model=${MODEL} size=${size}\n${prompt}\n`);
  const startedAt = Date.now();

  const response = await ai.images.generate({
    model: MODEL,
    prompt,
    size,
    output_format: "png",
  });

  const latencyMs = Date.now() - startedAt;
  const b64 = response.data?.[0]?.b64_json;

  if (!b64) {
    console.error(`[generate] no image in response after ${latencyMs}ms`);
    throw new Error("The model did not return an image. This can happen if the request was blocked — try again.");
  }

  const png = Buffer.from(b64, "base64");
  console.log(`[generate] ok latency=${latencyMs}ms bytes=${png.byteLength}`);

  return { png, prompt };
}
