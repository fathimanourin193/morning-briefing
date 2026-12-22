import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const MODELS = ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite"];

// The shape we want back from Gemini
export const BriefingSchema = z.object({
  summary: z.string().describe("2-3 friendly sentences about the day"),
  tasks: z.array(
    z.object({
      title: z.string().describe("short action, e.g. 'Reply to Priya about the report'"),
      priority: z.enum(["high", "medium", "low"]),
      due: z.string().nullable().describe("deadline if mentioned, else null"),
      source: z.enum(["email", "calendar"]),
    })
  ),
});

export type BriefingResult = z.infer<typeof BriefingSchema>;

// Try a Gemini call up to 3 times if Google is busy
async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt === 3) throw err;
      console.log(`Gemini busy, retrying (attempt ${attempt})...`);
      await new Promise((r) => setTimeout(r, attempt * 5000));
    }
  }
}

export async function generateBriefing(prompt: string): Promise<BriefingResult> {
  let lastError: unknown;

  for (const model of MODELS) {
    try {
      return await withRetry(async () => {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseJsonSchema: z.toJSONSchema(BriefingSchema),
            httpOptions: { timeout: 45_000 },
          },
        });
        return BriefingSchema.parse(JSON.parse(response.text ?? ""));
      });
    } catch (err) {
      console.log(`${model} failed, trying the next model...`);
      lastError = err;
    }
  }

  throw lastError;
}