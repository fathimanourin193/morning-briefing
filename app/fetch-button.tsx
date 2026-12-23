"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { fetchNow } from "./actions";

export function FetchButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleClick() {
    setLoading(true);
    const result = await fetchNow();
    const counts = `Updated · ${result.emails} emails, ${result.events} events`;
    const notes = {
      gemini: "",
      simple: "",
      "gemini-busy": " · Gemini is busy, so a simple summary was made. Try again later.",
      kept: " · Gemini is busy, so your earlier briefing was kept.",
      failed: " · The briefing could not be made.",
    };
    setMessage(counts + notes[result.briefing]);
    setLoading(false);
    router.refresh();
  }

  return (
    <>
      {message && (
        <span role="status" className="text-[13px] text-muted">
          {message}
        </span>
      )}
      <button onClick={handleClick} disabled={loading} className="btn btn-primary gap-2">
        <svg
          aria-hidden="true"
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={loading ? "animate-spin motion-reduce:animate-none" : ""}
        >
          <path d="M21 12a9 9 0 1 1-2.64-6.36" />
          <path d="M21 3v6h-6" />
        </svg>
        {loading ? "Refreshing..." : "Refresh"}
      </button>
    </>
  );
}
