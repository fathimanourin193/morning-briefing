import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { EmailActions } from "./email-actions";
import { hoursAgo } from "@/lib/time";

export async function EmailList() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const since = hoursAgo(24);
  const emails = await prisma.email.findMany(
    { where: { receivedAt: { gte: since } },
      orderBy: { receivedAt: "desc" } });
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
            <p>{e.subject || "(No subject)"}</p>
            <EmailActions id={e.id} from={e.from} />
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

