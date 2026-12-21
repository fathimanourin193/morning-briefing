import { syncEmails, syncEvents } from "@/lib/sync";
import { createTodayBriefing } from "@/lib/briefing";
export const maxDuration = 300;
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const emails = await syncEmails();
  const events = await syncEvents();
    let briefing = "ok";
  try {
    await createTodayBriefing();
  } catch (err) {
    console.error("Briefing failed:", err);
    briefing = "failed";
  }

  return Response.json({ ok: true, emails, events, briefing });
}