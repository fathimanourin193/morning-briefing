import { cache } from "react";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import type { BriefingResult } from "@/lib/gemini";
import { sentences } from "@/lib/format";
import { formatDue } from "@/lib/due";
import { todayTodoItems } from "@/lib/todo";
import { TodoList } from "./todo-list";

const getLatestBriefing = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { session: null, briefing: null };
  const briefing = await prisma.briefing.findFirst({ orderBy: { date: "desc" } });
  return { session, briefing };
});

export async function BriefingGlance() {
  const { session, briefing } = await getLatestBriefing();
  if (!session) return null;

  return (
    <section className="card border-navy bg-navy text-white">
      <div className="mb-3 flex items-center gap-2">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#C7CCFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z" />
          <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" />
        </svg>
        <h2 className="card-title text-white">Today at a glance</h2>
      </div>
      {briefing ? (
        <ul className="m-0 flex flex-col gap-2 pl-5 text-[15px] leading-normal text-line list-disc">
          {sentences(briefing.summary).map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      ) : (
        <p className="m-0 text-[15px] text-line">No briefing yet. Click Refresh to make today&apos;s.</p>
      )}
    </section>
  );
}

export async function BriefingTasks() {
  const { session, briefing } = await getLatestBriefing();
  if (!session) return null;

  // Kept in saved order (Gemini's tasks, then tasks from other emails, then bills), not ranked by priority,
  // followed by today's calendar events. Due dates are turned into "Today, 10:30 AM" style here.
  const items = await todayTodoItems((briefing?.tasks ?? []) as BriefingResult["tasks"]);
  const tasks = items.map((t) => ({ ...t, due: formatDue(t.due) }));

  return <TodoList tasks={tasks} storageKey={briefing ? `done-${briefing.id}` : "done-none"} />;
}
