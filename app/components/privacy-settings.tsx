import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { DeleteDataButton } from "./delete-data-button";

export async function PrivacySettings() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;

  return (
    <footer className="mt-4 flex flex-col items-center gap-3 border-t border-line pt-6 text-center">
      <DeleteDataButton />
      <p className="m-0 text-xs text-muted">
        Read-only access to Gmail and Calendar: nothing is ever sent or deleted. Emails and events are removed
        automatically after 7 days.{" "}
        <a href="/privacy" className="text-brand underline hover:text-brand-dark">
          Privacy policy
        </a>
      </p>
    </footer>
  );
}
