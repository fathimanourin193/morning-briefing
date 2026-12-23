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
    <div className="flex flex-wrap gap-2">
      <button disabled={busy} onClick={() => run(() => markNotImportant(id))} className="btn">
        Not important
      </button>
      <button disabled={busy} onClick={() => run(() => muteSender(from))} className="btn">
        Mute sender
      </button>
    </div>
  );
}
