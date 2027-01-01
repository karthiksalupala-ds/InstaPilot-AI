import Link from "next/link";

export default function DataDeletionPage() {
  return (
    <div className="min-h-screen bg-[#F8F9FB] text-zinc-950">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link href="/welcome" className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.jpg" alt="PilotGram" className="h-7 w-7 rounded-lg object-cover" />
            <span className="text-sm font-extrabold tracking-tight">PILOTGRAM</span>
          </Link>
          <div className="flex items-center gap-4 text-xs font-semibold text-zinc-600">
            <Link href="/privacy" className="hover:text-zinc-950">Privacy</Link>
            <Link href="/terms" className="hover:text-zinc-950">Terms</Link>
            <Link href="/cookies" className="hover:text-zinc-950">Cookies</Link>
            <Link href="/login" className="rounded-full bg-zinc-950 px-4 py-1.5 text-white">Sign In</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <article className="rounded-3xl border border-zinc-200 bg-white p-8 sm:p-12 shadow-xs space-y-8 text-sm text-zinc-700 leading-relaxed">
          <div className="border-b border-zinc-100 pb-6 space-y-2">
            <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-rose-600">
              Meta &amp; Privacy Compliance
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-zinc-950">
              User Data Deletion Instructions — PilotGram
            </h1>
            <p className="text-xs text-zinc-500">Effective Date: January 1, 2027</p>
          </div>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-zinc-950">1. Instant Self-Service Deletion</h2>
            <p>
              You can disconnect any connected Instagram Professional account at any time from{" "}
              <strong>Instagram Profiles</strong> in your PilotGram dashboard. Disconnecting immediately
              revokes active automation and purges stored OAuth tokens for that account.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-zinc-950">2. Revoke Access Directly via Instagram</h2>
            <ol className="list-decimal pl-5 space-y-1.5">
              <li>Open Instagram → <strong>Settings and privacy</strong> → <strong>Website permissions</strong> → <strong>Apps and websites</strong>.</li>
              <li>Select <strong>PilotGram</strong> and tap <strong>Remove</strong>.</li>
            </ol>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-zinc-950">3. Complete Workspace Purge Request (48-Hour SLA)</h2>
            <p>
              To permanently delete your entire workspace—including all conversation histories, CRM leads,
              Knowledge Base documents, <code>AGENT.md</code> playbooks, and scheduled Reels—send an email
              to{" "}
              <a href="mailto:karthiksalupala@gmail.com" className="font-semibold text-rose-600 underline">
                karthiksalupala@gmail.com
              </a>{" "}
              from your registered email address with the subject <strong>&ldquo;Data Deletion Request&rdquo;</strong>.
              All records are permanently erased within 48 hours and confirmed via email.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
