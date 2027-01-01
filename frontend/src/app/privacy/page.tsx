export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl py-10 px-4">
      <div className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-xs space-y-4 text-sm text-zinc-700 leading-relaxed">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Privacy Policy — PilotGram
          </h1>
          <p className="text-xs text-zinc-500 mt-1">Effective Date: January 1, 2027</p>
        </div>
        <p>
          PilotGram connects to Instagram Professional accounts via official Meta APIs solely to
          process authorized Direct Messages, comments, Reels publishing, and workspace CRM data.
        </p>
        <h2 className="text-base font-bold text-zinc-950 pt-2">Data We Process</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>Instagram account profile metadata and encrypted OAuth access tokens.</li>
          <li>Incoming messages, comments, and customer interaction records scoped to your workspace.</li>
          <li>User-provided Knowledge Base documents, FAQs, and AI Playbook (`AGENT.md`) instructions.</li>
        </ul>
        <h2 className="text-base font-bold text-zinc-950 pt-2">Data Isolation &amp; Security</h2>
        <p>
          We never store Instagram passwords, never sell customer data, and strictly isolate data per
          workspace and Instagram account. OAuth tokens are encrypted at rest.
        </p>
        <h2 className="text-base font-bold text-zinc-950 pt-2">Contact</h2>
        <p>
          For privacy inquiries, contact:{" "}
          <a href="mailto:karthiksalupala@gmail.com" className="font-semibold text-rose-600 underline">
            karthiksalupala@gmail.com
          </a>
        </p>
      </div>
    </div>
  );
}
