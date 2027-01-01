"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Bot,
  Check,
  ChevronDown,
  Film,
  Heart,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";

type PhoneTab = "comment" | "ai_dm" | "reels";
type PersonaKey = "creators" | "brands" | "agencies";

const PERSONA_DATA: Record<
  PersonaKey,
  {
    headline: string;
    desc: string;
    bullets: string[];
    metric: string;
    metricLabel: string;
  }
> = {
  creators: {
    headline: "Drop links, presets & guides automatically—without paying a viral tax.",
    desc: "When your Reel hits 100K views, ManyChat charges more for every new commenter. InstaPilot sends instant DMs with anti-spam reply rotation at flat economics.",
    bullets: [
      "AI watches your uploaded MP4 and writes viral hooks & captions",
      "1-click Cover Frame picker + 9:16 pre-flight quality check",
      "Auto-DM commenters with 5 rotating natural replies",
    ],
    metric: "90s",
    metricLabel: "Setup to live funnel",
  },
  brands: {
    headline: "Answer pricing, stock & booking DMs 24/7 in your exact brand voice.",
    desc: "No 40-node flowcharts. Paste your website or PDF, let Pilot Copilot write your AGENT.md playbook, and watch AI convert DMs into CRM leads.",
    bullets: [
      "Grounded strictly in your Knowledge Base (zero hallucinated prices)",
      "Auto-captures pricing & product inquiries into Contacts & CRM",
      "Switch anytime between Auto, Approval Drafts, or 1-click AI Draft",
    ],
    metric: "<4s",
    metricLabel: "Average DM reply speed",
  },
  agencies: {
    headline: "Manage multiple client Instagram profiles from one unified studio.",
    desc: "Switch client accounts in one click, isolate every brand's AGENT.md & Knowledge Base, and track daily follower growth & DM ROI.",
    bullets: [
      "Per-account AGENT.md Playbook, Knowledge Base & Automation rules",
      "Unified Instagram Direct Inbox across all connected profiles",
      "AI Audience Radar turns top DM questions into next Reel ideas",
    ],
    metric: "100%",
    metricLabel: "Per-brand isolation",
  },
};

const FAQS = [
  {
    q: "Is InstaPilot AI safe for my Instagram account?",
    a: "Yes. InstaPilot AI connects exclusively through the official Meta Instagram Graph API v21.0 using OAuth 2.0—we never ask for your password and automatically respect Meta's 24-hour messaging window and anti-spam reply rotation.",
  },
  {
    q: "How is this different from ManyChat or CreatorFlow?",
    a: "CreatorFlow only drops static links; ManyChat forces you to build complex flowcharts and spikes your bill per active contact when a Reel goes viral. InstaPilot gives you an AI brain (AGENT.md + Knowledge Base), a full Reels Studio with AI video analysis, and built-in CRM in one place.",
  },
  {
    q: "Do I have to build complex flowcharts?",
    a: "No. Pilot Copilot interviews you in plain English, reads your links/PDFs, and writes your AGENT.md playbook automatically. Comment-to-DM and Story Reply rules turn on in one click.",
  },
  {
    q: "Can I pause AI and reply manually anytime?",
    a: "Yes. Inside the Instagram Direct Unified Inbox, you can pause AI on any chat, generate a 1-click editable AI Draft, or switch the account between Auto, Approval, and Manual modes.",
  },
];

export function BrandLandingPage() {
  const [phoneTab, setPhoneTab] = useState<PhoneTab>("comment");
  const [persona, setPersona] = useState<PersonaKey>("creators");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const activePersona = PERSONA_DATA[persona];

  return (
    <div className="min-h-screen bg-white text-zinc-950 selection:bg-rose-500 selection:text-white">
      {/* 1. Crisp Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.jpg" alt="InstaPilot AI" className="h-8 w-8 rounded-lg object-cover" />
            <span className="text-sm font-extrabold tracking-tight text-zinc-950">INSTAPILOT</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-semibold text-zinc-500">
            <a href="#features" className="hover:text-zinc-950 transition">
              Features
            </a>
            <a href="#use-cases" className="hover:text-zinc-950 transition">
              Use Cases
            </a>
            <a href="#compare" className="hover:text-zinc-950 transition">
              Why InstaPilot
            </a>
            <a href="#faq" className="hover:text-zinc-950 transition">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="rounded-full px-3.5 py-1.5 text-xs font-semibold text-zinc-700 hover:text-zinc-950 transition"
            >
              Sign In
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 px-4 py-2 text-xs font-bold text-white hover:bg-zinc-800 transition"
            >
              Start Free
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* 2. Above-the-Fold 2-Column Hero with Realistic Instagram iPhone Mockup */}
      <section className="relative overflow-hidden border-b border-zinc-200 bg-gradient-to-b from-rose-50/50 via-white to-white">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-20">
          {/* Left Copy */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-zinc-700 shadow-2xs">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Official Meta Graph API • Zero Viral Tax
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-zinc-950 sm:text-5xl lg:text-[54px] leading-[1.06]">
              Turn every Reel &amp; DM into{" "}
              <span className="bg-gradient-to-r from-[#E1306C] to-[#F77737] bg-clip-text text-transparent">
                autopilot growth.
              </span>
            </h1>

            <p className="max-w-xl text-base text-zinc-600 leading-relaxed">
              Publish Reels with AI hooks &amp; Viral Score, reply to keyword comments with anti-spam
              rotation, and answer DMs 24/7 using your <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs font-semibold text-zinc-900">AGENT.md</code> playbook.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#E1306C] to-[#F77737] px-6 py-3 text-sm font-bold text-white shadow-md shadow-rose-500/20 hover:brightness-105 transition"
              >
                Connect Instagram Free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 rounded-full border border-zinc-300 bg-white px-6 py-3 text-sm font-semibold text-zinc-800 hover:bg-zinc-50 transition"
              >
                Explore Features
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-zinc-500">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <ShieldCheck className="h-4 w-4 text-emerald-600" /> No password required
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Check className="h-4 w-4 text-emerald-600" /> Free to start
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Check className="h-4 w-4 text-emerald-600" /> Built-in CRM &amp; Analytics
              </span>
            </div>
          </div>

          {/* Right: Interactive Instagram iPhone Mockup */}
          <div className="lg:col-span-6 flex flex-col items-center">
            <div className="mb-3 inline-flex rounded-full border border-zinc-200 bg-white p-1 text-xs font-semibold shadow-xs">
              {(
                [
                  ["comment", "Comment-to-DM"],
                  ["ai_dm", "AI DM Chat"],
                  ["reels", "Reels Studio"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPhoneTab(key)}
                  className={`rounded-full px-3.5 py-1 transition ${
                    phoneTab === key ? "bg-zinc-950 text-white" : "text-zinc-600 hover:text-zinc-950"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Realistic iPhone Frame */}
            <div className="w-full max-w-[330px] rounded-[36px] border-[6px] border-zinc-950 bg-white p-4 shadow-2xl space-y-3">
              <div className="mx-auto h-1.5 w-16 rounded-full bg-zinc-200" />

              {phoneTab === "comment" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-full bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-600 p-[2px]">
                        <div className="h-full w-full rounded-full bg-white flex items-center justify-center text-[10px] font-bold">
                          J
                        </div>
                      </div>
                      <span className="text-xs font-bold text-zinc-950">@your_brand</span>
                    </div>
                    <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-600">
                      Keyword: LINK
                    </span>
                  </div>

                  <div className="rounded-2xl bg-gradient-to-br from-zinc-900 to-zinc-800 p-3.5 text-white space-y-2">
                    <div className="flex items-center justify-between text-[10px] text-zinc-300">
                      <span>REEL • 14.2K views</span>
                      <span className="flex items-center gap-1">
                        <Heart className="h-3 w-3 text-rose-400 fill-rose-400" /> 1,240
                      </span>
                    </div>
                    <div className="text-xs font-semibold">
                      &ldquo;Comment LINK below &amp; I&apos;ll DM my full workflow!&rdquo;
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="rounded-xl bg-zinc-100 px-3 py-2 text-zinc-800">
                      <strong className="text-zinc-950">@alex_edits:</strong> LINK please! 🔥
                    </div>
                    <div className="ml-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] text-emerald-800">
                      <strong>Auto-replied (Anti-Spam):</strong> Just DMed you! ✨
                    </div>
                    <div className="rounded-2xl bg-gradient-to-tr from-[#E1306C] to-[#F77737] p-3 text-white space-y-2">
                      <div>Hey Alex! Here&apos;s the link you asked for 👇</div>
                      <div className="rounded-lg bg-white/20 py-1.5 text-center font-bold text-[11px]">
                        Open Preset Pack ↗
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {phoneTab === "ai_dm" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
                    <span className="text-xs font-bold text-zinc-950">@maya_studio</span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                      AGENT.md Active
                    </span>
                  </div>
                  <div className="space-y-2.5 text-xs">
                    <div className="max-w-[82%] rounded-2xl rounded-bl-sm bg-[#efefef] px-3 py-2 text-zinc-900">
                      Hi! What&apos;s the price of your monthly Reel editing pack?
                    </div>
                    <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-gradient-to-tr from-[#E1306C] to-[#F77737] px-3 py-2 text-white">
                      Hey Maya! Our Creator Pack is ₹999/mo (8 Reels + 48h delivery). Want me to send the booking link?
                    </div>
                    <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-zinc-800">✓ Lead Saved to CRM</span>
                      <span className="text-zinc-500">Pricing Inquiry</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-[11px] text-zinc-400">
                    <Sparkles className="h-3.5 w-3.5 text-rose-500" />
                    <span className="flex-1">AI Draft ready or type manual reply...</span>
                    <Send className="h-3 w-3 text-zinc-950" />
                  </div>
                </div>
              )}

              {phoneTab === "reels" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
                    <span className="text-xs font-bold text-zinc-950">Reels Studio</span>
                    <span className="rounded-full bg-zinc-950 px-2.5 py-0.5 text-[10px] font-bold text-white">
                      Viral Score: 9/10
                    </span>
                  </div>
                  <div className="rounded-2xl bg-zinc-950 p-3.5 text-white space-y-2">
                    <div className="flex items-center justify-between text-[10px] text-zinc-400">
                      <span>1080×1920 • 9:16 ✓</span>
                      <span>Custom Cover ✓</span>
                    </div>
                    <div className="text-xs font-semibold leading-snug">
                      &ldquo;Stop scrolling—here are the 3 AI presets behind my latest edits. Comment PRESET!&rdquo;
                    </div>
                    <div className="flex items-center gap-2 pt-1 text-[10px]">
                      <span className="rounded-full bg-white/15 px-2 py-0.5">⚡ Auto-DM Bound</span>
                      <span className="rounded-full bg-emerald-500/20 text-emerald-300 px-2 py-0.5">
                        Peak: 6:00 PM IST
                      </span>
                    </div>
                  </div>
                  <div className="rounded-xl bg-zinc-100 px-3 py-2 text-[11px] text-zinc-700">
                    <strong>AI Retention Tip:</strong> Bold hook in the first 2s boosts 3-second hold rate.
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Visual 3-Column Feature Showcase (With Mini UI Mockups) */}
      <section id="features" className="bg-[#F8F9FB] py-18 border-b border-zinc-200 scroll-mt-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
          <div className="max-w-2xl space-y-2">
            <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-rose-600">
              Built Different
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight text-zinc-950">
              Not just link drops. A complete Instagram AI studio.
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {/* Card 1: Reels Studio */}
            <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-xs flex flex-col justify-between space-y-5">
              <div className="space-y-2">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                  <Film className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-zinc-950">Reels Studio + Cover Picker</h3>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  AI watches your video, checks 9:16 quality, grabs any frame as your cover, and binds Auto-DM on publish.
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3 space-y-2 text-[11px]">
                <div className="flex items-center justify-between font-semibold">
                  <span>1080×1920 • 9:16 ✓</span>
                  <span className="rounded-full bg-zinc-950 px-2 py-0.5 text-[10px] text-white">Score 9/10</span>
                </div>
                <div className="text-zinc-500">⚡ Auto-DM: LINK (42 sent)</div>
              </div>
            </div>

            {/* Card 2: Anti-Spam Rotation */}
            <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-xs flex flex-col justify-between space-y-5">
              <div className="space-y-2">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-zinc-950">Anti-Spam 5x Reply Rotation</h3>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Never repeat the exact same comment reply 500 times. Rotate 5 natural variations automatically.
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3 space-y-1.5 text-[11px] text-zinc-700">
                <div className="rounded-lg bg-white px-2.5 py-1 border border-zinc-200">“Sent to your DM! 👇”</div>
                <div className="rounded-lg bg-white px-2.5 py-1 border border-zinc-200">“Just DMed you the details! ✨”</div>
                <div className="rounded-lg bg-white px-2.5 py-1 border border-zinc-200">“Check your inbox! 🙌”</div>
              </div>
            </div>

            {/* Card 3: AGENT.md + CRM */}
            <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-xs flex flex-col justify-between space-y-5">
              <div className="space-y-2">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-100 text-zinc-950">
                  <Bot className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-zinc-950">AGENT.md Brain + Auto-CRM</h3>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Pilot Copilot interviews you, reads your PDFs/links, replies in IG Direct, and saves warm leads automatically.
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3 space-y-2 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-zinc-950">@maya_studio</span>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    New Lead
                  </span>
                </div>
                <div className="text-zinc-500">Pricing Question • Open Chat →</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Persona Switcher + Before / After */}
      <section id="use-cases" className="py-18 border-b border-zinc-200 scroll-mt-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-14">
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-rose-600">
                  Who It&apos;s For
                </div>
                <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-zinc-950">
                  Built for creators, brands &amp; agencies.
                </h2>
              </div>
              <div className="inline-flex rounded-full border border-zinc-200 bg-zinc-50 p-1 text-xs font-semibold">
                {(
                  [
                    ["creators", "Creators"],
                    ["brands", "Brands"],
                    ["agencies", "Agencies"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPersona(key)}
                    className={`rounded-full px-4 py-1.5 transition ${
                      persona === key ? "bg-zinc-950 text-white" : "text-zinc-600 hover:text-zinc-950"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-6 rounded-3xl border border-zinc-200 bg-[#F8F9FB] p-6 sm:p-8 lg:grid-cols-12 items-center">
              <div className="lg:col-span-8 space-y-3">
                <h3 className="text-xl font-bold text-zinc-950">{activePersona.headline}</h3>
                <p className="text-sm text-zinc-600 leading-relaxed">{activePersona.desc}</p>
                <ul className="space-y-2 pt-1">
                  {activePersona.bullets.map((b) => (
                    <li key={b} className="flex items-center gap-2.5 text-sm font-medium text-zinc-800">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="lg:col-span-4 rounded-2xl bg-zinc-950 p-6 text-white text-center space-y-2">
                <div className="text-4xl font-extrabold bg-gradient-to-r from-[#E1306C] to-[#F77737] bg-clip-text text-transparent">
                  {activePersona.metric}
                </div>
                <div className="text-xs text-zinc-400">{activePersona.metricLabel}</div>
                <Link
                  href="/login"
                  className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-zinc-100"
                >
                  Start Free <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Before / After */}
          <div id="compare" className="grid gap-6 md:grid-cols-2 scroll-mt-20">
            <div className="rounded-3xl border border-zinc-200 bg-white p-7 space-y-4">
              <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Before InstaPilot AI
              </div>
              <h3 className="text-xl font-bold text-zinc-950">Manual grinding &amp; viral bill spikes</h3>
              <ul className="space-y-3 text-sm text-zinc-600">
                {[
                  "Copy-pasting DM links by hand when a Reel takes off",
                  "Paying ManyChat more every time a viral Reel gets comments",
                  "Building 30-box flowcharts that still fail real questions",
                  "Publishing Reels with no cover picker or Auto-DM binding",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                      <X className="h-3.5 w-3.5" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl border border-zinc-900 bg-zinc-950 p-7 text-white space-y-4">
              <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-rose-400">
                With InstaPilot AI
              </div>
              <h3 className="text-xl font-bold text-white">One AI-native Instagram studio</h3>
              <ul className="space-y-3 text-sm text-zinc-300">
                {[
                  "AI answers DMs 24/7 from your Knowledge Base & AGENT.md",
                  "Anti-spam 5x reply rotation protects viral Reel reach",
                  "Reels Studio watches your video, grabs cover & binds Auto-DM",
                  "High-intent DMs auto-save into CRM with 1-click Inbox jump",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 5. FAQ + Meta Compliance Strip */}
      <section id="faq" className="bg-[#F8F9FB] py-18 scroll-mt-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 space-y-10">
          <div className="text-center space-y-2">
            <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-rose-600">FAQ</div>
            <h2 className="text-3xl font-extrabold tracking-tight text-zinc-950">Common questions</h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="rounded-2xl border border-zinc-200 bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between px-6 py-4 text-left text-sm font-bold text-zinc-950"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-zinc-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                  {isOpen && <div className="px-6 pb-5 text-sm text-zinc-600 leading-relaxed">{item.a}</div>}
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-600">
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-emerald-600" />
              <span>
                <strong className="text-zinc-950">Official Meta Graph API v21.0</strong> • Encrypted OAuth Tokens
              </span>
            </div>
            <div className="flex items-center gap-4 font-semibold text-zinc-800">
              <Link href="/privacy" className="hover:underline">
                Privacy Policy
              </Link>
              <Link href="/terms" className="hover:underline">
                Terms
              </Link>
              <Link href="/data-deletion" className="hover:underline">
                Data Deletion
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Final CTA + Clean Footer */}
      <footer className="bg-zinc-950 text-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-12">
          <div className="flex flex-wrap items-center justify-between gap-6 rounded-3xl border border-white/10 bg-white/5 p-8 sm:p-10">
            <div className="space-y-2 max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Ready to put your Instagram on Autopilot?
              </h2>
              <p className="text-sm text-zinc-400">
                Connect your Instagram Professional account in under 2 minutes.
              </p>
            </div>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#E1306C] to-[#F77737] px-7 py-3 text-sm font-bold text-white shadow-lg hover:brightness-110 transition"
            >
              Get Started Free
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-zinc-400">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-rose-400" />
              <span>© 2027 InstaPilot AI. Built for Instagram Creators &amp; Brands.</span>
            </div>
            <div className="flex items-center gap-5">
              <Link href="/privacy" className="hover:text-white">
                Privacy
              </Link>
              <Link href="/terms" className="hover:text-white">
                Terms
              </Link>
              <Link href="/data-deletion" className="hover:text-white">
                Data Deletion
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
