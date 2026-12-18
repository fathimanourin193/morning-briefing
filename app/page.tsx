import { Suspense } from "react";
import { prisma } from "@/lib/prisma";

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
      <h1 className="text-2xl font-bold mb-4">Morning Briefing</h1>
      <Suspense fallback={<p className="text-gray-400">Loading your briefing...</p>}>
        <LatestBriefing />
      </Suspense>
    </main>
  );
}