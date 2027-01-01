"use client";

import Link from "next/link";
import { RefreshCw } from "lucide-react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center px-4 text-center">
      <div className="max-w-md space-y-5 rounded-3xl border border-zinc-200 bg-white p-10 shadow-xs">
        <h1 className="text-xl font-extrabold text-zinc-950">Something went wrong</h1>
        <p className="text-sm text-zinc-500">
          PilotGram ran into an unexpected error. Try refreshing this view or return to the dashboard.
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 px-5 py-2.5 text-xs font-bold text-white hover:bg-zinc-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Try Again
          </button>
          <Link
            href="/"
            className="rounded-full border border-zinc-200 bg-zinc-50 px-5 py-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
          >
            Go Home
          </Link>
        </div>
      </div>
    </div>
  );
}
