import Link from "next/link";

export default function CookiesPage() {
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
              Cookie Policy — PilotGram
            </h1>
            <p className="text-xs text-zinc-500">Effective Date: January 1, 2027</p>
          </div>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-zinc-950">1. What Are Cookies &amp; Local Storage?</h2>
            <p>
              Cookies and browser local storage are small files saved on your device so web applications
              can keep you signed in, remember your selected workspace, and store security preferences.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-zinc-950">2. Storage Keys Used by PilotGram</h2>
            <div className="overflow-hidden rounded-2xl border border-zinc-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 uppercase">
                  <tr>
                    <th className="p-3">Key</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Purpose</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  <tr>
                    <td className="p-3 font-mono font-semibold">instapilot_access_token</td>
                    <td className="p-3">Essential</td>
                    <td className="p-3">Authenticates your API requests securely.</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono font-semibold">instapilot_workspace_id</td>
                    <td className="p-3">Essential</td>
                    <td className="p-3">Keeps your active brand workspace selected.</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono font-semibold">pilotgram_cookie_consent</td>
                    <td className="p-3">Preference</td>
                    <td className="p-3">Remembers your cookie banner choice.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-zinc-950">3. No Third-Party Ad Trackers</h2>
            <p>
              PilotGram does not place third-party advertising cookies or cross-site behavioral trackers
              inside your workspace. You can clear cookies and local storage anytime via your browser
              settings.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
