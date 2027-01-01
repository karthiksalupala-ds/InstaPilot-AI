import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center px-4 text-center">
      <div className="max-w-md space-y-5 rounded-3xl border border-zinc-200 bg-white p-10 shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-r from-[#E1306C] to-[#F77737] text-lg font-black text-white">
          404
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-950">Page not found</h1>
          <p className="text-sm text-zinc-500">
            The PilotGram page you&apos;re looking for doesn&apos;t exist or may have been moved.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 px-5 py-2.5 text-xs font-bold text-white hover:bg-zinc-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to PilotGram
          </Link>
          <Link
            href="/contact"
            className="rounded-full border border-zinc-200 bg-zinc-50 px-5 py-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
          >
            Contact Support
          </Link>
        </div>
      </div>
    </div>
  );
}
