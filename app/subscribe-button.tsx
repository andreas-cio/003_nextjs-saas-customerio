"use client";

import { useState } from "react";

export function SubscribeButton() {
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleClick() {
    setStatus("loading");
    setMessage("");
    const response = await fetch("/api/checkout", { method: "POST" });
    const data = await response.json().catch(() => ({}));

    if (response.ok && data.url) {
      window.location.href = data.url;
      return;
    }
    setStatus("error");
    setMessage(
      data.hint || data.error || "Checkout is not available. Check the server logs."
    );
  }

  return (
    <div>
      <button
        onClick={handleClick}
        disabled={status === "loading"}
        className="w-full rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
      >
        {status === "loading" ? "Redirecting…" : "Subscribe — $10/month"}
      </button>
      {status === "error" && (
        <p className="mt-3 text-xs text-amber-700 dark:text-amber-400">{message}</p>
      )}
    </div>
  );
}
