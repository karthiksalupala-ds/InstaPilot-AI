import { Lock, ShieldCheck, Server } from "lucide-react";

export default function SecurityPage() {
  return (
    <div className="mx-auto max-w-3xl py-10 px-4">
      <div className="rounded-3xl border border-zinc-200 bg-white p-8 shadow-xs space-y-6 text-sm text-zinc-700 leading-relaxed">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-950">
            Security &amp; Meta Compliance — PilotGram
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Built from day one for official Instagram Graph API safety and workspace isolation.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3 text-xs">
          <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 space-y-1.5">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            <div className="font-bold text-zinc-950">Official OAuth 2.0</div>
            <p className="text-zinc-600">Zero Instagram passwords stored. Revoke access anytime.</p>
          </div>
          <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 space-y-1.5">
            <Lock className="h-5 w-5 text-zinc-950" />
            <div className="font-bold text-zinc-950">Encrypted Tokens</div>
            <p className="text-zinc-600">All Meta access tokens are encrypted at rest with Fernet.</p>
          </div>
          <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 space-y-1.5">
            <Server className="h-5 w-5 text-rose-600" />
            <div className="font-bold text-zinc-950">Workspace Isolation</div>
            <p className="text-zinc-600">Strict per-workspace &amp; per-account database scoping.</p>
          </div>
        </div>

        <p>
          PilotGram enforces Meta&apos;s 24-hour messaging window, validates all incoming webhooks via
          HMAC-SHA256 signatures, and rotates public comment replies to protect creator accounts from
          spam flags.
        </p>
      </div>
    </div>
  );
}
