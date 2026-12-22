"use client";

import { useState } from "react";
import { disconnectGoogle } from "../actions";

export function DisconnectButton() {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleDisconnect() {
    setBusy(true);
    await disconnectGoogle();
    window.location.href = "/";
  }

  if (!confirming) {
    return (
      <button onClick={() => setConfirming(true)} className="rounded border px-3 py-1 text-sm hover:bg-gray-100">
        Disconnect Google
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2 text-sm">
      <span>Stop reading Gmail and Calendar, and sign out?</span>
      <button onClick={handleDisconnect} disabled={busy} className="rounded bg-gray-800 px-3 py-1 text-white disabled:opacity-50">
        {busy ? "Disconnecting..." : "Yes, disconnect"}
      </button>
      <button onClick={() => setConfirming(false)} disabled={busy} className="rounded border px-3 py-1">
        Cancel
      </button>
    </div>
  );
}