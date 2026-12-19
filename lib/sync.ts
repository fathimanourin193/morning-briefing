import { prisma } from "@/lib/prisma";
import { fetchRecentHeaders, fetchPlainBody } from "@/lib/gmail";
import { classifyEmail } from "@/lib/filters";
import { fetchTodayEvents } from "./calendar";

export async function syncEmails() {
  const emails = await fetchRecentHeaders();
  const rules = await prisma.rule.findMany();

  for (const e of emails) {
    const label = classifyEmail(e, rules);
    const body = label === "important" ? await fetchPlainBody(e.id) : null;

    await prisma.email.upsert({
      where: { id: e.id },
      create: {
        id: e.id,
        from: e.from,
        subject: e.subject,
        receivedAt: new Date(e.date),
        label,
        body,
      },
      update: { label, body },
    });
  }

  return emails.length;
}

export async function syncEvents() {
  const events = await fetchTodayEvents();
  for (const e of events) {
    await prisma.event.upsert({
      where: { id: e.id },
      create: e,
      update: {
        title: e.title,
        start: e.start,
        end: e.end,
        allDay: e.allDay,
        location: e.location,
        meetLink: e.meetLink,
      },
    });
  }

  return events.length;
}