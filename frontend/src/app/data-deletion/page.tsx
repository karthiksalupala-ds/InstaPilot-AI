export default function DataDeletionPage() {
  return (
    <div className="mx-auto max-w-3xl py-8">
      <div className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-xs space-y-4 text-sm text-zinc-700 leading-relaxed">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
          User Data Deletion — InstaPilot AI
        </h1>
        <p>
          You can disconnect your Instagram account and delete all associated OAuth tokens, messages,
          knowledge base documents, and customer records at any time from the{" "}
          <strong>Instagram Profiles</strong> page in your dashboard.
        </p>
        <p>
          To request manual deletion of all workspace data, email{" "}
          <a href="mailto:karthiksalupala@gmail.com" className="font-semibold text-indigo-600 underline">
            karthiksalupala@gmail.com
          </a>{" "}
          with your workspace email or Instagram handle, and all records will be permanently deleted
          within 48 hours.
        </p>
      </div>
    </div>
  );
}
