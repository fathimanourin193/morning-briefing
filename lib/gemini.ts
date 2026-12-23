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
      due: z
        .string()
        .nullable()
        .describe(
          'deadline as "YYYY-MM-DD HH:mm" (24-hour, India time) or "YYYY-MM-DD" if no time is given; null if none. Work out words like "today", "tomorrow" or "Friday" from the date the email was received, not from today'
        ),
      source: z.enum(["email", "calendar"]),
    })
  ),
  emails: z
    .array(
      z.object({
        id: z.string().describe("the email's id, copied exactly from the [id: ...] tag"),
        summary: z.string().describe("1-2 short sentences: what the email is about and what the reader should do"),
        priority: z.enum(["high", "medium", "low"]),
      })
    )
    .default([])
    .describe("one entry for each email in the list"),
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