import { headers } from "next/headers";
import { auth } from "@/lib/auth";

import { generateBriefing } from "@/lib/gemini";
import { buildPrompt } from "@/lib/briefing";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return new Response("Not signed in", { status: 401 });

  const answer = await generateBriefing(await buildPrompt());

return Response.json({ answer });

}
