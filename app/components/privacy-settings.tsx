import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { DeleteDataButton } from "./delete-data-button";
import { DisconnectButton } from "./disconnect-button";

export async function PrivacySettings() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;

  return (
    <section className="mt-10 border-t pt-4">
      <h2 className="mb-2 font-semibold">Privacy</h2>
      <div className="flex flex-wrap gap-3">
        <DeleteDataButton />
        <DisconnectButton />
      </div>

      <p className="mt-2 text-xs text-gray-500">
        Emails and events are deleted automatically after 7 days. <a href="/privacy" className="underline">Privacy policy</a>
      </p>
    </section>


  );
}
