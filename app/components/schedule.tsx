import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { todayInIST } from "@/lib/calendar";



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

  const time = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <section className="mt-6">
      <h2 className="text-xl font-semibold">Today&apos;s schedule</h2>
      {events.length === 0 ? (
        <p className="text-gray-500">No meetings today 🎉</p>
      ) : (
        <ul className="mt-2 space-y-2">
          {events.map((e) => (
            <li key={e.id} className="rounded border p-3">
              <p className="font-medium">{e.title}</p>
              <p className="text-sm text-gray-600">
                {e.allDay
                  ? "All day"
                  : `${time.format(e.start)} – ${time.format(e.end)}`}
                {e.location && ` · ${e.location}`}
              </p>
              {e.meetLink && (
                <a href={e.meetLink} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 underline">
                  Join Google Meet
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}