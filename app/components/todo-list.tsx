"use client";

import { useEffect, useState } from "react";
import type { BriefingResult } from "@/lib/gemini";

type Task = BriefingResult["tasks"][number];

/** Ticked tasks are remembered in this browser only, per briefing. */
export function TodoList({ tasks, storageKey }: { tasks: Task[]; storageKey: string }) {
  const [done, setDone] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- load browser-only state after hydration
      if (saved) setDone(JSON.parse(saved));
    } catch {}
  }, [storageKey]);

  function toggle(title: string) {
    const next = { ...done, [title]: !done[title] };
    setDone(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {}
  }

  const doneCount = tasks.filter((t) => done[t.title]).length;

  return (
    <section className="card">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="card-title">To-do list</h2>
        <span className="text-[13px] text-muted">
          {doneCount} of {tasks.length} done
        </span>
      </div>

      {tasks.length === 0 ? (
        <p className="m-0 border-t border-line-2 pt-3 text-sm text-muted">No tasks in today&apos;s briefing.</p>
      ) : (
        <div className="flex flex-col">
          {tasks.map((t) => (
            <label key={t.title} className="flex cursor-pointer items-start gap-3 border-t border-line-2 py-2.5">
              <input
                type="checkbox"
                checked={!!done[t.title]}
                onChange={() => toggle(t.title)}
                className="mt-0.5 size-[18px] shrink-0 accent-brand"
              />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className={`text-sm font-medium ${done[t.title] ? "text-[#667085] line-through" : ""}`}>
                  {t.title}
                </span>
                <span className="text-xs text-muted">
                  {t.due ? `${t.due} · ` : ""}from {t.source}
                </span>
              </span>
            </label>
          ))}
        </div>
      )}
    </section>
  );
}
