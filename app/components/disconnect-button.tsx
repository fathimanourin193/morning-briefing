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
      <button onClick={() => setConfirming(true)} className="btn">
        Disconnect Google
      </button>
    );
  }

  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-2 rounded-xl border border-[#f5c27a] bg-[#fff4e5] px-3 py-1.5 text-[13px] text-[#7a3b0b]"
    >
      <span>Stop reading Gmail and Calendar, and sign out?</span>
      <button onClick={handleDisconnect} disabled={busy} className="btn border-navy bg-navy text-white hover:bg-ink">
        {busy ? "Disconnecting..." : "Yes, disconnect"}
      </button>
      <button onClick={() => setConfirming(false)} disabled={busy} className="btn">
        Cancel
      </button>
    </div>
  );
}
