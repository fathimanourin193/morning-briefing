import { Suspense } from "react";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { SignInButton, SignOutButton } from "./auth-buttons";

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
    </main>
  );
}