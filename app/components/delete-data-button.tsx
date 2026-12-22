"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { deleteMyData } from "../actions";

export function DeleteDataButton() {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function handleDelete() {
    setBusy(true);
    await deleteMyData();
    setBusy(false);
    setConfirming(false);
    router.refresh();
  }

  if (!confirming) {
    return (
      <button onClick={() => setConfirming(true)} className="rounded border border-red-300 px-3 py-1 text-sm text-red-700 hover:bg-red-50">
        Delete my data
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2 text-sm">
      <span>Delete all stored emails, events, briefings and rules?</span>
      <button onClick={handleDelete} disabled={busy} className="rounded bg-red-600 px-3 py-1 text-white disabled:opacity-50">
        {busy ? "Deleting..." : "Yes, delete"}
      </button>
      <button onClick={() => setConfirming(false)} disabled={busy} className="rounded border px-3 py-1">
        Cancel
      </button>
    </div>
  );
}