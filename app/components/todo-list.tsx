"use client";

import { useState } from "react";
import type { BriefingResult } from "@/lib/gemini";

type Task = BriefingResult["tasks"][number];
type Filter = "all" | Task["priority"];

const badge = {
  high: "bg-red-100 text-red-700",
  medium: "bg-yellow-100 text-yellow-700",
  low: "bg-green-100 text-green-700",
};

export function TodoList({ tasks }: { tasks: Task[] }) {
  const [filter, setFilter] = useState<Filter>("all");

  const visible = filter === "all" ? tasks : tasks.filter((t) => t.priority === filter);
  const filters: Filter[] = ["all", "high", "medium", "low"];

  return (
    <div className="mt-3">
      <div className="mb-2 flex gap-2">
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded px-3 py-1 text-sm capitalize ${
              filter === f ? "bg-blue-600 text-white" : "border"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="text-sm text-gray-500">No {filter} tasks 🎉</p>
      ) : (
        <ul className="space-y-1">
          {visible.map((t, i) => (
            <li key={i} className="flex items-center gap-2">
              <span className={`rounded px-2 py-0.5 text-xs font-medium ${badge[t.priority]}`}>
                {t.priority}
              </span>
              <span>{t.title}</span>
              {t.due && <span className="text-sm text-gray-500">· {t.due}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}