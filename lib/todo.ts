import { prisma } from "@/lib/prisma";
import { todayInIST } from "@/lib/calendar";
import { toDue } from "@/lib/due";
import type { BriefingResult } from "@/lib/gemini";

export type TodoItem = BriefingResult["tasks"][number];

/**
 * Today's to-do list: the briefing's tasks, then today's calendar events
 * (read fresh, so a moved or new event shows after Refresh). An event whose
 * title is already a task is not added twice.
 */
export async function todayTodoItems(briefingTasks: TodoItem[]): Promise<TodoItem[]> {
  const today = todayInIST();
  const events = await prisma.event.findMany({
    where: {
      start: { lte: new Date(`${today}T23:59:59+05:30`) },
      end: { gt: new Date(`${today}T00:00:00+05:30`) },
    },
    orderBy: { start: "asc" },
  });

  const taken = briefingTasks.map((t) => t.title.toLowerCase());
  const eventItems: TodoItem[] = events
    .filter((e) => !taken.some((title) => title.includes(e.title.toLowerCase())))
    .map((e) => ({
      title: e.title,
      priority: "medium",
      due: e.allDay ? today : toDue(e.start),
      source: "calendar",
    }));

  return [...briefingTasks, ...eventItems];
}
