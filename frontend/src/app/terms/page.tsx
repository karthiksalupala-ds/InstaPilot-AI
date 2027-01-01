export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl py-8">
      <div className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-xs space-y-4 text-sm text-zinc-700 leading-relaxed">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Terms of Service — InstaPilot AI
          </h1>
          <p className="text-xs text-zinc-500 mt-1">Effective Date: November 26, 2026</p>
        </div>
        <p>
          By using InstaPilot AI, you agree to connect only Instagram Professional accounts you own or
          are authorized to manage, and to comply with Meta Platform Terms and Instagram Community
          Guidelines.
        </p>
        <p>
          Automated replies and comment actions must never be used for unsolicited spam or policy
          violations. You may disconnect any account or purge workspace data at any time.
        </p>
        <p>
          Contact:{" "}
          <a href="mailto:karthiksalupala@gmail.com" className="font-semibold text-indigo-600 underline">
            karthiksalupala@gmail.com
          </a>
        </p>
      </div>
    </div>
  );
}
