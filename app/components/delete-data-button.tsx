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
      <button onClick={() => setConfirming(true)} className="btn border-[#fda29b] text-[#b42318] hover:bg-[#fef3f2]">
        Delete my data
      </button>
    );
  }

  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-[#fda29b] bg-[#fef3f2] px-3 py-1.5 text-[13px] text-[#912018]"
    >
      <span>Delete all stored emails, events, briefings and rules?</span>
      <button onClick={handleDelete} disabled={busy} className="btn border-[#d92d20] bg-[#d92d20] text-white hover:bg-[#b42318]">
        {busy ? "Deleting..." : "Yes, delete"}
      </button>
      <button onClick={() => setConfirming(false)} disabled={busy} className="btn">
        Cancel
      </button>
    </div>
  );
}
