import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { todayInIST } from "@/lib/calendar";
import type { BriefingResult } from "@/lib/gemini";
import { hoursAgo } from "@/lib/time";

export async function StatsRow() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;

  const today = todayInIST();
  const since = hoursAgo(24);
  const [important, bills, meetings, briefing] = await Promise.all([
    prisma.email.count({ where: { label: "important",receivedAt: { gte: since } } }),
    prisma.email.count({ where: { label: "bill",receivedAt: { gte: since } } }),
    prisma.event.count({
      where: {
        start: { lte: new Date(`${today}T23:59:59+05:30`) },
        end: { gt: new Date(`${today}T00:00:00+05:30`) },
      },
    }),
    prisma.briefing.findFirst({ orderBy: { date: "desc" } }),
  ]);

  const tasks = (briefing?.tasks ?? []) as BriefingResult["tasks"];
  const highTasks = tasks.filter((t) => t.priority === "high").length;

  const stats = [
    { label: "Important emails", value: important, icon: "📧" },
    { label: "Meetings today", value: meetings, icon: "📅" },
    { label: "High-priority tasks", value: highTasks, icon: "🔥" },
    { label: "Bills", value: bills, icon: "🔒" },
  ];

  return (
    <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {stats.map((s) => (
        <div key={s.label} className="rounded border p-3 text-center">
          <p className="text-2xl font-bold">{s.icon} {s.value}</p>
          <p className="text-sm text-gray-500">{s.label}</p>
        </div>
      ))}
    </div>
  );
}