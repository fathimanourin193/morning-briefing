import { Suspense } from "react";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { SignInButton, SignOutButton } from "./auth-buttons";
import { FetchButton } from "./fetch-button";
import { Schedule } from "./components/schedule";
import { LatestBriefing } from "./components/latest-briefing";
import { EmailList } from "./components/email-list";
import { StatsRow } from "./components/stats-row";
import { PrivacySettings } from "./components/privacy-settings";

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




export default function Home() {
  return (
    <main className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Morning Briefing ☀️</h1>
        <Suspense fallback={<span className="text-gray-400">...</span>}>
          <UserBar />
        </Suspense>
      </div>

      <Suspense fallback={<p className="text-gray-400">Loading stats...</p>}>
        <StatsRow />
      </Suspense>

      <div className="mb-4">
        <FetchButton />
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2 space-y-6">
          <Suspense fallback={<p className="text-gray-400">Loading your briefing...</p>}>
            <LatestBriefing />
          </Suspense>
          <Suspense fallback={<p className="text-gray-400">Loading emails...</p>}>
            <EmailList />
          </Suspense>
        </div>

        <div>
          <Suspense fallback={<p className="text-gray-400">Loading schedule...</p>}>
            <Schedule />
          </Suspense>
        </div>
      </div>
      <Suspense fallback={null}>
        <PrivacySettings />
      </Suspense>
    </main>
  );
}