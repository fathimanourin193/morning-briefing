import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { EmailActions } from "./email-actions";
import { hoursAgo } from "@/lib/time";
import { formatReceived, initials, senderName } from "@/lib/format";
import { keyLines } from "@/lib/key-lines";

/** Key lines picked from the email by our own code (emails Gemini never saw). */
function KeyLinesBox({ body }: { body: string | null }) {
  const lines = keyLines(body);
  if (!lines) return null;

  const at = lines.highlight ? lines.text.indexOf(lines.highlight) : -1;
  const text =
    at < 0 ? (
      lines.text
    ) : (
      <>
        {lines.text.slice(0, at)}
        <strong className="font-semibold text-ink">{lines.highlight}</strong>
        {lines.text.slice(at + lines.highlight!.length)}
      </>
    );

  return (
    <div className="rounded-[10px] bg-[#f9fafb] px-3 py-2.5 text-sm leading-normal text-ink-2">
      {text}
    </div>
  );
}

export async function EmailList() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const since = hoursAgo(24);
  const emails = await prisma.email.findMany({
    where: { receivedAt: { gte: since } },
    orderBy: { receivedAt: "desc" },
  });
  // Bills sit in the same list as important emails, newest first
  const shown = emails.filter((e) => e.label === "important" || e.label === "bill");
  const skipped = emails.filter((e) => e.label === "skipped");

  return (
    <section className="card flex flex-col gap-1">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="card-title">Important emails</h2>
        <span className="text-[13px] text-muted">Last 24 hours · newest first</span>
      </div>

      {shown.length === 0 && (
        <p className="m-0 border-t border-line-2 py-4 text-sm text-muted">Nothing important in the last 24 hours.</p>
      )}

      {shown.map((e) => {
        const name = senderName(e.from);
        const isBill = e.label === "bill";
        return (
          <article key={e.id} className="flex flex-col gap-2 border-t border-line-2 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-semibold text-brand-dark">
                  {initials(name)}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">{name}</div>
                  <div className="text-xs text-muted">{formatReceived(e.receivedAt)}</div>
                </div>
              </div>
              {isBill && <span className="chip chip-medium">Bill</span>}
            </div>
            <div className="text-[15px] font-medium">{e.subject || "(No subject)"}</div>
            {!isBill && e.summary && (
              <div className="rounded-[10px] bg-[#f9fafb] px-3 py-2.5 text-sm leading-normal text-ink-2">
                {e.summary}
              </div>
            )}
            {!isBill && !e.summary && <KeyLinesBox body={e.body} />}
            {isBill && (
              <div className="rounded-[10px] bg-[#f9fafb] px-3 py-2.5 text-sm leading-normal text-ink-2">
                Bill email, kept private: not sent to Gemini and no amounts stored. A reminder was added to your
                to-do list.
              </div>
            )}
            <EmailActions id={e.id} from={e.from} />
          </article>
        );
      })}

      <p className="m-0 border-t border-line-2 pt-3 text-[13px] text-muted">
        {skipped.length} newsletters, promotions, one-time codes and muted emails filtered out
      </p>
    </section>
  );
}
