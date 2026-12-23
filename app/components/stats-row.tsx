import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { todayInIST } from "@/lib/calendar";
import type { BriefingResult } from "@/lib/gemini";
import { hoursAgo } from "@/lib/time";
import { formatTime } from "@/lib/format";
import { todayTodoItems } from "@/lib/todo";

export async function StatsRow() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;

  const today = todayInIST();
  const since = hoursAgo(24);
  const todayRange = {
    start: { lte: new Date(`${today}T23:59:59+05:30`) },
    end: { gt: new Date(`${today}T00:00:00+05:30`) },
  };

  const [scanned, important, bills, skipped, meetings, firstMeeting, briefing] = await Promise.all([
    prisma.email.count({ where: { receivedAt: { gte: since } } }),
    prisma.email.count({ where: { label: "important", receivedAt: { gte: since } } }),
    prisma.email.count({ where: { label: "bill", receivedAt: { gte: since } } }),
    prisma.email.count({ where: { label: "skipped", receivedAt: { gte: since } } }),
    prisma.event.count({ where: todayRange }),
    prisma.event.findFirst({ where: { ...todayRange, allDay: false }, orderBy: { start: "asc" } }),
    prisma.briefing.findFirst({ orderBy: { date: "desc" } }),
  ]);

  const tasks = await todayTodoItems((briefing?.tasks ?? []) as BriefingResult["tasks"]);

  const stats = [
    { label: "Emails scanned", value: scanned, note: "in the last 24 hours" },
    {
      label: "Important",
      value: important + bills,
      note: bills ? `incl. ${bills} bill${bills === 1 ? "" : "s"} kept private` : "summarised by Gemini",
    },
    { label: "Filtered out", value: skipped, note: "newsletters, codes & muted" },
    { label: "Meetings today", value: meetings, note: firstMeeting ? `first at ${formatTime(firstMeeting.start)}` : "nothing booked" },
    { label: "Tasks", value: tasks.length, note: "in today's to-do list" },
  ];

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3">
      {stats.map((s) => (
        <div key={s.label} className="card p-4">
          <div className="text-[13px] text-muted">{s.label}</div>
          <div className="mt-1 text-[28px] font-semibold">{s.value}</div>
          <div className="text-xs text-muted">{s.note}</div>
        </div>
      ))}
    </div>
  );
}
