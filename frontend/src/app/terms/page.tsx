import Link from "next/link";

export default function TermsPage() {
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
            <Link href="/cookies" className="hover:text-zinc-950">Cookies</Link>
            <Link href="/data-deletion" className="hover:text-zinc-950">Data Deletion</Link>
            <Link href="/login" className="rounded-full bg-zinc-950 px-4 py-1.5 text-white">Sign In</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <article className="rounded-3xl border border-zinc-200 bg-white p-8 sm:p-12 shadow-xs space-y-8 text-sm text-zinc-700 leading-relaxed">
          <div className="border-b border-zinc-100 pb-6 space-y-2">
            <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-rose-600">
              Legal &amp; Compliance
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-zinc-950">
              Terms of Service — PilotGram
            </h1>
            <p className="text-xs text-zinc-500">
              Effective Date: January 1, 2027 • Last Updated: January 1, 2027
            </p>
          </div>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-zinc-950">1. Acceptance of Terms</h2>
            <p>
              By accessing or using PilotGram, you agree to be bound by these Terms of Service and our{" "}
              <Link href="/privacy" className="font-semibold text-rose-600 underline">
                Privacy Policy
              </Link>
              . If you are using PilotGram on behalf of a brand or agency, you confirm that you have
              authority to bind that organization.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-zinc-950">2. Instagram &amp; Meta Platform Compliance</h2>
            <p>
              You may connect only Instagram Professional (Business or Creator) accounts that you own or
              are legally authorized to manage. You agree to comply at all times with Meta Platform Terms,
              Instagram Community Guidelines, and Meta&apos;s 24-hour messaging window rules.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-zinc-950">3. Acceptable Use &amp; Anti-Spam Policy</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Do not use PilotGram to send unsolicited bulk spam, phishing links, or prohibited content.</li>
              <li>Do not upload copyrighted third-party Reels without proper rights or authorization.</li>
              <li>Do not attempt to bypass rate limits, webhook signature checks, or workspace boundaries.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-zinc-950">4. AI-Generated Replies &amp; Content</h2>
            <p>
              PilotGram uses AI models grounded in your Knowledge Base and <code>AGENT.md</code> playbook
              to draft or send replies and generate Reel captions. You remain responsible for reviewing
              your business instructions, pricing facts, and automated rules—and you may switch to Approval
              or Manual mode at any time.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-zinc-950">5. Subscriptions, Beta Access &amp; Termination</h2>
            <p>
              Beta features are provided on an &ldquo;as-is&rdquo; basis. We reserve the right to suspend
              accounts that violate Meta policies or engage in abusive automation. You may cancel or delete
              your workspace data at any time.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-zinc-950">6. Limitation of Liability</h2>
            <p>
              PilotGram is an independent software platform and is not affiliated with Meta Platforms, Inc.
              We are not liable for temporary Meta API downtime, rate limits, or changes to Instagram
              platform policies.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-zinc-950">7. Contact</h2>
            <p>
              Questions regarding these Terms can be sent to{" "}
              <a href="mailto:karthiksalupala@gmail.com" className="font-semibold text-rose-600 underline">
                karthiksalupala@gmail.com
              </a>
              .
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
