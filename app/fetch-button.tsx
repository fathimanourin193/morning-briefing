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
    setMessage(`Fetched ${result.emails} emails and ${result.events} events`);
    setLoading(false);
    router.refresh();
  }

  return (
    <div className="flex items-center gap-3 mb-4">
      <button
        onClick={handleClick}
        disabled={loading}
        className="bg-blue-600 text-white rounded px-4 py-2 disabled:opacity-50"
      >
        {loading ? "Fetching..." : "Fetch now"}
      </button>
      {message && <span className="text-sm text-gray-500">{message}</span>}
    </div>
  );
}