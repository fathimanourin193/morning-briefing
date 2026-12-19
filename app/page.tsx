import { Suspense } from "react";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { SignInButton, SignOutButton } from "./auth-buttons";
import { FetchButton } from "./fetch-button";
import { todayInIST } from "@/lib/calendar";

async function UserBar() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) return <SignInButton />;

  return (
    <div className="flex items-center gap-3">
      <span>Hi, {session.user.name}!</span>
      <SignOutButton />
    </div>
  );
}

async function LatestBriefing() {
  const briefing = await prisma.briefing.findFirst({
    orderBy: { date: "desc" },
  });

  if (!briefing) return <p>No briefing yet.</p>;

  return (
    <div className="border rounded p-4">
      <p className="text-sm text-gray-500">{briefing.date.toDateString()}</p>
      <p className="mt-2">{briefing.summary}</p>
    </div>
  );
}

async function Schedule() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;

  const today = todayInIST();
  const events = await prisma.event.findMany({
    where: {
      start: { lte: new Date(`${today}T23:59:59+05:30`) },
      end: { gte: new Date(`${today}T00:00:00+05:30`) },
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
async function EmailList() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;

  const emails = await prisma.email.findMany({ orderBy: { receivedAt: "desc" } });
  const important = emails.filter((e) => e.label === "important");
  const bills = emails.filter((e) => e.label === "bill");
  const skipped = emails.filter((e) => e.label === "skipped");

  return (
    <div className="space-y-6 mt-6">
      <section>
        <h2 className="font-semibold mb-2">Important ({important.length})</h2>
        <ul className="space-y-2">
          {important.map((e) => (
            <li key={e.id} className="border rounded p-3">
              <p className="text-sm text-gray-500">{e.from}</p>
              <p>{e.subject}</p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="font-semibold mb-2">Bills and payments ({bills.length}) 🔒</h2>
        <ul className="space-y-1 text-sm">
          {bills.map((e) => (
            <li key={e.id}>Reminder from {e.from}</li>
          ))}
        </ul>
      </section>

      <p className="text-sm text-gray-400">{skipped.length} newsletters and muted emails skipped</p>
    </div>
  );
}

export default function Home() {
  return (
    <main className="p-8 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Morning Briefing</h1>
        <Suspense fallback={<span className="text-gray-400">...</span>}>
          <UserBar />
        </Suspense>
      
      </div>
      <Suspense fallback={<p className="text-gray-400">Loading your briefing...</p>}>
        <LatestBriefing />
      </Suspense>
      <FetchButton />
      <Suspense fallback={<p>Loading schedule...</p>}>
       <Schedule />
     </Suspense>
      <Suspense fallback={<p className="text-gray-400">Loading emails...</p>}>
        <EmailList />
      </Suspense>
    </main>
  );
}
