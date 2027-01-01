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
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-40 rounded-2xl border border-zinc-200 bg-white/95 p-4 shadow-xl backdrop-blur-md space-y-3">
      <p className="text-xs text-zinc-600 leading-relaxed">
        PilotGram uses essential session storage and cookies to keep your Instagram workspace signed in
        and secure.{" "}
        <Link href="/cookies" className="font-semibold text-zinc-950 underline">
          Cookie Policy
        </Link>
      </p>
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => accept("essential")}
          className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-100"
        >
          Essential Only
        </button>
        <button
          type="button"
          onClick={() => accept("all")}
          className="rounded-full bg-zinc-950 px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-zinc-800"
        >
          Accept All
        </button>
      </div>
    </div>
  );
}
