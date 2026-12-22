import { prisma } from "@/lib/prisma";
import { hoursAgo } from "@/lib/time";

export async function deleteOldData() {
  const weekAgo = hoursAgo(24 * 7);

  const emails = await prisma.email.deleteMany({
    where: { receivedAt: { lt: weekAgo } },
  });
  const events = await prisma.event.deleteMany({
    where: { end: { lt: weekAgo } },
  });

  return { emails: emails.count, events: events.count };
}