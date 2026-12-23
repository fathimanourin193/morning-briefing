import { Suspense } from "react";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatLongDate, formatTime, greeting } from "@/lib/format";
import { SignInButton, SignOutButton } from "./auth-buttons";
import { FetchButton } from "./fetch-button";
import { Schedule } from "./components/schedule";
import { BriefingGlance, BriefingTasks } from "./components/latest-briefing";
import { EmailList } from "./components/email-list";
import { StatsRow } from "./components/stats-row";
import { PrivacySettings } from "./components/privacy-settings";
import { DisconnectButton } from "./components/disconnect-button";

/** The daily job runs at 7:00 AM India time (01:30 UTC in vercel.json). */
function nextRunDay(now: Date) {
  // Minutes since midnight in India (UTC + 5:30)
  const minutesIst = (now.getUTCHours() * 60 + now.getUTCMinutes() + 330) % 1440;
  return minutesIst < 7 * 60 ? "today" : "tomorrow";
}

function Loading({ label }: { label: string }) {
  return <div className="card text-sm text-muted">{label}</div>;
}

async function Header() {
  const session = await auth.api.getSession({ headers: await headers() });
  const now = new Date();

  if (!session) {
    return (
      <header className="flex flex-col gap-4">
        <div className="text-sm font-medium text-muted">{formatLongDate(now)}</div>
        <h1 className="m-0 font-display text-[34px] font-semibold tracking-tight">Morning Briefing</h1>
        <p className="m-0 max-w-xl text-[15px] text-muted">
          Sign in with Google to get a daily summary of your important emails, today&apos;s meetings and a
          to-do list. Read-only access: nothing is ever sent or deleted.
        </p>
        <div>
          <SignInButton />
        </div>
      </header>
    );
  }

  const briefing = await prisma.briefing.findFirst({ orderBy: { date: "desc" } });
  const firstName = session.user.name.split(" ")[0];

  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1.5">
        <div className="text-sm font-medium text-muted">{formatLongDate(now)}</div>
        <h1 className="m-0 font-display text-[34px] font-semibold tracking-tight">
          {greeting(now)}, {firstName}
        </h1>
        <div className="text-sm text-muted">
          {briefing
            ? `Briefing ready at ${formatTime(briefing.createdAt)} IST · Next one ${nextRunDay(now)} at 7:00 AM`
            : "No briefing yet · Click Refresh to make one"}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#e3f6ec] px-3 py-2 text-[13px] font-medium text-[#05603a]">
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          Read-only access · Gmail &amp; Calendar
        </span>
        <FetchButton />
        <DisconnectButton />
        <SignOutButton />
      </div>
    </header>
  );
}

async function Dashboard() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;

  return (
          <>
            <Suspense fallback={<Loading label="Loading stats..." />}>
              <StatsRow />
            </Suspense>

            <div className="flex flex-wrap items-start gap-5">
              <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
                <Suspense fallback={<Loading label="Loading your briefing..." />}>
                  <BriefingGlance />
                </Suspense>
                <Suspense fallback={<Loading label="Loading emails..." />}>
                  <EmailList />
                </Suspense>
              </div>

              <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-5">
                <Suspense fallback={<Loading label="Loading schedule..." />}>
                  <Schedule />
                </Suspense>
                <Suspense fallback={<Loading label="Loading tasks..." />}>
                  <BriefingTasks />
                </Suspense>
              </div>
            </div>

            <Suspense fallback={null}>
              <PrivacySettings />
            </Suspense>
          </>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen px-5 pt-7 pb-12">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-5">
        <Suspense fallback={<div className="h-24" />}>
          <Header />
        </Suspense>
        <Suspense fallback={<Loading label="Loading your dashboard..." />}>
          <Dashboard />
        </Suspense>
      </div>
    </main>
  );
}
