import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { todayInIST } from "@/lib/calendar";
import { durationLabel, formatTime } from "@/lib/format";

const FREE_GAP_MIN = 60;

export async function Schedule() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;

  const today = todayInIST();
  const events = await prisma.event.findMany({
    where: {
      start: { lte: new Date(`${today}T23:59:59+05:30`) },
      end: { gt: new Date(`${today}T00:00:00+05:30`) },
    },
    orderBy: { start: "asc" },
  });

  const allDay = events.filter((e) => e.allDay);
  const timed = events.filter((e) => !e.allDay);

  type Row =
    | { kind: "event"; e: (typeof timed)[number] }
    | { kind: "free"; start: Date; end: Date };
  const rows: Row[] = [];
  let lastEnd: Date | null = null;
  for (const e of timed) {
    if (lastEnd && (e.start.getTime() - lastEnd.getTime()) / 60000 >= FREE_GAP_MIN) {
      rows.push({ kind: "free", start: lastEnd, end: e.start });
    }
    rows.push({ kind: "event", e });
    if (!lastEnd || e.end > lastEnd) lastEnd = e.end;
  }

  return (
    <section className="card">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="card-title">Today&apos;s schedule</h2>
        <span className="text-[13px] text-muted">IST</span>
      </div>

      {events.length === 0 ? (
        <p className="m-0 text-sm text-muted">No meetings today. The whole day is yours.</p>
      ) : (
        <div className="flex flex-col gap-2.5">
          {allDay.map((e) => (
            <div key={e.id} className="flex gap-3">
              <div className="w-[72px] shrink-0 pt-0.5 text-[13px] font-semibold text-ink-2">All day</div>
              <div className="flex-1 border-l-[3px] border-[#b54708] pl-3">
                <div className="text-sm font-semibold">{e.title}</div>
                {e.location && <div className="text-[13px] text-muted">{e.location}</div>}
              </div>
            </div>
          ))}

          {rows.map((r) =>
            r.kind === "free" ? (
              <div key={`free-${r.start.toISOString()}`} className="flex gap-3">
                <div className="w-[72px] shrink-0 pt-0.5 text-[13px] font-semibold text-muted">{formatTime(r.start)}</div>
                <div className="flex-1 border-l-[3px] border-dashed border-[#98a2b3] pl-3">
                  <div className="text-sm font-medium text-ink-2">Free until {formatTime(r.end)}</div>
                  <div className="text-[13px] text-muted">{durationLabel(r.start, r.end)} open</div>
                </div>
              </div>
            ) : (
              <div key={r.e.id} className="flex gap-3">
                <div className="w-[72px] shrink-0 pt-0.5 text-[13px] font-semibold text-ink-2">{formatTime(r.e.start)}</div>
                <div className="flex-1 border-l-[3px] border-brand pl-3">
                  <div className="text-sm font-semibold">{r.e.title}</div>
                  <div className="text-[13px] text-muted">
                    {durationLabel(r.e.start, r.e.end)}
                    {r.e.location && ` · ${r.e.location}`}
                  </div>
                  {r.e.meetLink && (
                    <a
                      href={r.e.meetLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[13px] font-medium text-brand underline hover:text-brand-dark"
                    >
                      Join Google Meet
                    </a>
                  )}
                </div>
              </div>
            )
          )}
        </div>
      )}
    </section>
  );
}
