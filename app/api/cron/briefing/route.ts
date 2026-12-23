import { syncEmails, syncEvents } from "@/lib/sync";
import { createTodayBriefing } from "@/lib/briefing";
import { deleteOldData } from "@/lib/cleanup";
import { prisma } from "@/lib/prisma";

export const maxDuration = 300;
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const account = await prisma.account.findFirst({ where: { providerId: "google" } });
  if (!account) {
    return Response.json({ ok: true, skipped: "Google not connected" });
  }

  const emails = await syncEmails();
  const events = await syncEvents();
  let briefing: string;
  try {
    briefing = (await createTodayBriefing()).status;
  } catch (err) {
    console.error("Briefing failed:", err);
    briefing = "failed";
  }
  const deleted = await deleteOldData();
  return Response.json({ ok: true, emails, events, briefing,deleted });

}

 