"use client";

import { useState } from "react";
import { CheckCircle2, Mail, MessageSquare, Send } from "lucide-react";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSent(true);
  }

  return (
    <div className="mx-auto max-w-3xl py-10 px-4 space-y-6">
      <div className="rounded-3xl border border-zinc-200 bg-white p-8 shadow-xs space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-950">Contact PilotGram Support</h1>
          <p className="text-sm text-zinc-500 mt-1">
            Questions about Instagram OAuth, Meta App Review, or agency workspaces? We reply within 24 hours.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 text-xs">
          <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 space-y-1">
            <div className="inline-flex items-center gap-1.5 font-bold text-zinc-950">
              <Mail className="h-3.5 w-3.5 text-rose-500" /> Email Support
            </div>
            <div className="text-zinc-600">karthiksalupala@gmail.com</div>
          </div>
          <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 space-y-1">
            <div className="inline-flex items-center gap-1.5 font-bold text-zinc-950">
              <MessageSquare className="h-3.5 w-3.5 text-rose-500" /> Response SLA
            </div>
            <div className="text-zinc-600">Mon–Sat • Under 24 hours</div>
          </div>
        </div>

        {sent ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center space-y-2">
            <CheckCircle2 className="h-8 w-8 text-emerald-600 mx-auto" />
            <div className="text-sm font-bold text-emerald-950">Message received!</div>
            <p className="text-xs text-emerald-800">
              Thanks {name || "there"} — our team will reply to {email} shortly.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="contactName" className="text-xs font-semibold text-zinc-700">
                  Your Name
                </label>
                <input
                  id="contactName"
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="contactEmail" className="text-xs font-semibold text-zinc-700">
                  Email Address
                </label>
                <input
                  id="contactEmail"
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label htmlFor="contactMsg" className="text-xs font-semibold text-zinc-700">
                How can we help?
              </label>
              <textarea
                id="contactMsg"
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-sm"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-full bg-zinc-950 px-6 py-2.5 text-xs font-bold text-white hover:bg-zinc-800"
            >
              <Send className="h-3.5 w-3.5" />
              Send Message
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
