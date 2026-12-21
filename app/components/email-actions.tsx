"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { markNotImportant, muteSender } from "../actions";

export function EmailActions({ id, from }: { id: string; from: string }) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function run(action: () => Promise<void>) {
    setBusy(true);
    await action();
    router.refresh();
    setBusy(false);
  }

  return (
    <div className="mt-2 flex gap-2 text-xs">
      <button disabled={busy} onClick={() => run(() => markNotImportant(id))} className="rounded border px-2 py-1 hover:bg-gray-100 disabled:opacity-50">
        Not important
      </button>
      <button disabled={busy} onClick={() => run(() => muteSender(from))} className="rounded border px-2 py-1 hover:bg-gray-100 disabled:opacity-50">
        Mute sender
      </button>
    </div>
  );
}