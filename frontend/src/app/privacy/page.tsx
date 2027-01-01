import Link from "next/link";

export default function PrivacyPolicyPage() {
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
            <Link href="/terms" className="hover:text-zinc-950">Terms</Link>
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
              Privacy Policy — PilotGram
            </h1>
            <p className="text-xs text-zinc-500">
              Effective Date: January 1, 2027 • Last Updated: January 1, 2027
            </p>
          </div>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-zinc-950">1. Overview</h2>
            <p>
              PilotGram (&ldquo;we,&rdquo; &ldquo;our,&rdquo; or &ldquo;us&rdquo;) provides an AI-powered Instagram
              automation, Direct Message management, CRM, and Reels publishing platform. This Privacy Policy
              explains what information we collect, how we process data through the official Meta Instagram
              Graph API, how we protect your workspace, and the rights you hold over your data.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-zinc-950">2. Information We Collect</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Account &amp; Workspace Information:</strong> Your name, email address, hashed
                authentication credentials (or Google OAuth profile email/name), and workspace role.
              </li>
              <li>
                <strong>Instagram Professional Account Data:</strong> Instagram Business/Creator user ID,
                username, profile counts (followers, media count), media metadata, and encrypted Meta OAuth
                access tokens granted explicitly by you.
              </li>
              <li>
                <strong>Messaging &amp; Comment Data:</strong> Incoming Direct Messages, comment threads,
                story replies/mentions, and AI or operator replies required to operate your Unified Inbox,
                automation rules, and CRM leads.
              </li>
              <li>
                <strong>Knowledge Base &amp; Playbook Content:</strong> URLs, PDFs, FAQs, and{" "}
                <code>AGENT.md</code> instructions you upload to train your workspace AI assistant, as well
                as video/cover assets uploaded to Reels Studio.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-zinc-950">3. How We Use Information</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>To execute your configured Comment-to-DM, Story Reply, DM Keyword, and AI reply workflows.</li>
              <li>To publish or schedule Instagram Reels when explicitly triggered by you via Reels Studio.</li>
              <li>To generate AI insights, retention scores, and daily follower growth snapshots inside Analytics.</li>
              <li>To maintain workspace security, prevent abuse, and enforce Meta&apos;s 24-hour messaging window.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-zinc-950">4. AI Processing &amp; Strict Workspace Isolation</h2>
            <p>
              All Knowledge Base documents, <code>AGENT.md</code> playbooks, conversations, and CRM records
              are strictly isolated per workspace and per Instagram account. PilotGram does{" "}
              <strong>not</strong> sell customer data, never shares your Knowledge Base with other
              workspaces, and never uses your private Instagram DMs to train public third-party models.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-zinc-950">5. Infrastructure &amp; Subprocessors</h2>
            <p>
              To operate reliably, PilotGram uses trusted infrastructure providers: Meta Platforms, Inc.
              (Instagram Graph API), Vercel (frontend hosting), Render (backend API &amp; worker), Supabase
              PostgreSQL &amp; Redis (database &amp; queue), and Google Gemini / Groq (AI inference). All
              OAuth access tokens are encrypted at rest using symmetric Fernet encryption.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-zinc-950">6. Data Retention &amp; Deletion</h2>
            <p>
              We retain workspace data only as long as your account remains active or as needed to deliver
              automated services. You may disconnect an Instagram account or request full deletion of all
              associated records at any time—see our{" "}
              <Link href="/data-deletion" className="font-semibold text-rose-600 underline">
                User Data Deletion
              </Link>{" "}
              page for step-by-step instructions.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-zinc-950">7. Your Privacy Rights</h2>
            <p>
              Depending on your jurisdiction (including GDPR, CCPA, and India DPDP), you have the right to
              access, export, correct, or permanently delete your personal data, and to revoke Instagram
              OAuth permissions at any time from your Instagram Settings or PilotGram dashboard.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-zinc-950">8. Contact Us</h2>
            <p>
              For privacy questions or data requests, contact our Data Protection contact at{" "}
              <a href="mailto:karthiksalupala@gmail.com" className="font-semibold text-rose-600 underline">
                karthiksalupala@gmail.com
              </a>{" "}
              or via our{" "}
              <Link href="/contact" className="font-semibold text-rose-600 underline">
                Support Page
              </Link>
              .
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
