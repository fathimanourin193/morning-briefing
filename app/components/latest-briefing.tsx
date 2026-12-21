import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import type { BriefingResult } from "@/lib/gemini";
import { TodoList } from "./todo-list";

export async function LatestBriefing() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;

  const briefing = await prisma.briefing.findFirst({ orderBy: { date: "desc" } });
  if (!briefing) return <p className="text-gray-500">No briefing yet. Click Fetch now.</p>;

  const order = { high: 0, medium: 1, low: 2 };
  const tasks = (briefing.tasks as BriefingResult["tasks"]).sort(
    (a, b) => order[a.priority] - order[b.priority]
  );

  return (
    <section className="rounded border p-4">
      <p className="text-sm text-gray-500">{briefing.date.toDateString()}</p>
      <p className="mt-1">{briefing.summary}</p>
      <TodoList tasks={tasks} />
    </section>
  );
}