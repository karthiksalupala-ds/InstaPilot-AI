export default function CookiesPage() {
  return (
    <div className="mx-auto max-w-3xl py-10 px-4">
      <div className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-xs space-y-4 text-sm text-zinc-700 leading-relaxed">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">Cookie Policy — PilotGram</h1>
          <p className="text-xs text-zinc-500 mt-1">Effective Date: January 1, 2027</p>
        </div>
        <p>
          PilotGram uses strictly necessary browser storage and cookies to authenticate your session,
          remember your active workspace, and store your cookie preference.
        </p>
        <h2 className="text-base font-bold text-zinc-950 pt-2">Types of Storage We Use</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Essential Authentication Tokens:</strong> Keeps you securely signed into your
            PilotGram workspace.
          </li>
          <li>
            <strong>Workspace Preferences:</strong> Remembers your selected Instagram profile and
            cookie consent choice.
          </li>
        </ul>
        <p>
          PilotGram does not sell personal data or run third-party advertising trackers inside your
          workspace.
        </p>
      </div>
    </div>
  );
}
