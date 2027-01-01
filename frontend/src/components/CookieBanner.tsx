"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const STORAGE_KEY = "pilotgram_cookie_consent";

export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!localStorage.getItem(STORAGE_KEY)) {
      setVisible(true);
    }
  }, []);

  function accept(choice: "all" | "essential") {
    localStorage.setItem(STORAGE_KEY, choice);
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-4xl rounded-2xl border border-zinc-200 bg-white/95 p-4 shadow-xl backdrop-blur-md flex flex-wrap items-center justify-between gap-4">
      <p className="text-xs text-zinc-600 flex-1 min-w-56 leading-relaxed">
        PilotGram uses essential session storage and cookies to keep your Instagram workspace signed in
        and secure. See our{" "}
        <Link href="/cookies" className="font-semibold text-zinc-950 underline">
          Cookie Policy
        </Link>
        .
      </p>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => accept("essential")}
          className="rounded-full border border-zinc-200 bg-zinc-50 px-3.5 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
        >
          Essential Only
        </button>
        <button
          type="button"
          onClick={() => accept("all")}
          className="rounded-full bg-zinc-950 px-4 py-1.5 text-xs font-bold text-white hover:bg-zinc-800"
        >
          Accept All
        </button>
      </div>
    </div>
  );
}
