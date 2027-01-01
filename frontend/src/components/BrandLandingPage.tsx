"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Bot,
  Check,
  ChevronDown,
  Film,
  Inbox,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserCheck,
  X,
  Zap,
} from "lucide-react";

type DemoMode = "comment" | "ai_dm" | "reels";
type PersonaKey = "creators" | "brands" | "agencies";

const PERSONA_DATA: Record<
  PersonaKey,
  {
    headline: string;
    desc: string;
    bullets: string[];
    statLabel: string;
    statValue: string;
  }
> = {
  creators: {
    headline: "Deliver links, presets & freebies without paying a viral tax.",
    desc: "When your Reel hits 100K views, ManyChat charges you for every commenter. InstaPilot sends instant DMs with rotating anti-spam replies at flat SaaS economics.",
    bullets: [
      "Upload Reels once — AI watches & writes viral hooks + captions",
      "1-click Cover Frame grabber + 9:16 pre-flight check",
      "Auto-DM commenters with rotating natural replies",
    ],
    statLabel: "Avg. Creator Setup",
    statValue: "90 sec",
  },
  brands: {
    headline: "Answer pricing, stock & booking DMs 24/7 in your exact brand voice.",
    desc: "No fragile 40-node flowcharts. Paste your website or PDF, let Pilot Copilot write your AGENT.md playbook, and watch AI convert DMs into CRM leads.",
    bullets: [
      "Grounded strictly in your Knowledge Base (never invents prices)",
      "Auto-captures pricing & product inquiries into Contacts & CRM",
      "Human-in-the-loop Approval Drafts or 1-click AI Draft in Inbox",
    ],
    statLabel: "DM Response Time",
    statValue: "< 4 sec",
  },
  agencies: {
    headline: "Manage multiple client Instagram profiles from one unified studio.",
    desc: "Switch between client accounts in one click, keep each client's AGENT.md & Knowledge Base isolated, and track daily follower growth & DM ROI.",
    bullets: [
      "Per-account AGENT.md Playbook, Knowledge Base & Automation rules",
      "Unified Instagram Direct Inbox across all connected profiles",
      "AI Audience Radar spots what followers ask most → suggests next Reels",
    ],
    statLabel: "Workspace Isolation",
    statValue: "100%",
  },
};

const FAQS = [
  {
    q: "Is InstaPilot AI safe for my Instagram account?",
    a: "Yes. InstaPilot AI connects exclusively through the official Meta Instagram Graph API v21.0 with OAuth 2.0—we never ask for your Instagram password and enforce Meta's 24-hour messaging window and anti-spam reply rotation.",
  },
  {
    q: "How is this different from ManyChat or CreatorFlow?",
    a: "CreatorFlow only drops static links; ManyChat forces you to build complex flowcharts and spikes your bill per active contact when a Reel goes viral. InstaPilot gives you an AI brain (AGENT.md + Knowledge Base), a full Reels Studio with AI video analysis, and built-in CRM in one place.",
  },
  {
    q: "Do I have to build complex flowcharts?",
    a: "No. Pilot Copilot interviews you in plain English, reads your links/PDFs, and writes your AGENT.md playbook automatically. You can also turn on Comment-to-DM or Story Reply rules in one click.",
  },
  {
    q: "Can I pause AI and reply manually anytime?",
    a: "Yes. Inside the Instagram Direct Unified Inbox, you can pause AI on any conversation, generate a 1-click editable AI Draft, or switch the whole account between Auto, Approval, and Manual modes.",
  },
];

export function BrandLandingPage() {
  const [demoMode, setDemoMode] = useState<DemoMode>("comment");
  const [persona, setPersona] = useState<PersonaKey>("creators");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const activePersona = PERSONA_DATA[persona];

  return (
    <div className="min-h-screen bg-[#09090B] text-white selection:bg-rose-500 selection:text-white">
      {/* 1. Floating Frosted-Glass Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#09090B]/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.jpg" alt="InstaPilot AI" className="h-8 w-8 rounded-lg object-cover" />
            <span className="text-sm font-extrabold tracking-tight text-white">INSTAPILOT</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-zinc-400">
            <a href="#live-demo" className="hover:text-white transition">
              Live Demo
            </a>
            <a href="#before-after" className="hover:text-white transition">
              Why InstaPilot
            </a>
            <a href="#features" className="hover:text-white transition">
              Features
            </a>
            <a href="#faq" className="hover:text-white transition">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="rounded-full px-3.5 py-1.5 text-xs font-semibold text-zinc-300 hover:text-white transition"
            >
              Sign In
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#E1306C] to-[#F77737] px-4 py-1.5 text-xs font-bold text-white shadow-sm hover:brightness-110 transition"
            >
              Start Free
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* 2. Hero + Resend-Style Dual-Window Interactive Demo */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="pointer-events-none absolute inset-x-0 -top-40 h-80 bg-gradient-to-b from-rose-500/10 via-orange-500/5 to-transparent blur-3xl" />

        <div className="mx-auto max-w-6xl px-4 pt-16 pb-20 sm:px-6 lg:pt-24">
          <div className="mx-auto max-w-3xl text-center space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 font-mono text-[11px] uppercase tracking-wider text-zinc-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Official Meta Graph API • Zero Per-Contact Viral Tax
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl leading-[1.06]">
              Your AI Co-Pilot for{" "}
              <span className="bg-gradient-to-r from-[#E1306C] via-pink-400 to-[#F77737] bg-clip-text text-transparent">
                Instagram Growth.
              </span>
            </h1>

            <p className="mx-auto max-w-2xl text-base text-zinc-400 sm:text-lg leading-relaxed">
              Turn Reel comments into instant DMs, reply to followers in your exact voice using{" "}
              <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-zinc-200">AGENT.md</code>, and
              publish Reels with AI hooks &amp; anti-spam protection—without building a single flowchart.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#E1306C] to-[#F77737] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-rose-500/20 hover:brightness-110 transition"
              >
                Connect Instagram Free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#live-demo"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-zinc-200 hover:bg-white/10 transition"
              >
                Try Interactive Demo
              </a>
            </div>
          </div>

          {/* Dual-Window Interactive Live Demo */}
          <div id="live-demo" className="mt-14 scroll-mt-24">
            <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
              {(
                [
                  ["comment", "1. Comment-to-DM Funnel"],
                  ["ai_dm", "2. AI DM Agent (AGENT.md)"],
                  ["reels", "3. Reels Studio + Viral Score"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setDemoMode(key)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    demoMode === key
                      ? "bg-white text-zinc-950"
                      : "border border-white/15 bg-white/5 text-zinc-400 hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="grid gap-4 lg:grid-cols-11 items-center">
              {/* Left Window: InstaPilot Brain */}
              <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#111114] p-5 shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    <span className="ml-2 font-mono text-[11px] text-zinc-400">instapilot.studio</span>
                  </div>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                    Live Engine
                  </span>
                </div>

                {demoMode === "comment" && (
                  <div className="space-y-3 text-xs">
                    <div className="font-mono text-[11px] text-zinc-400">TRIGGER: REEL COMMENT</div>
                    <div className="rounded-xl border border-white/10 bg-black/50 p-3 space-y-1.5">
                      <div className="text-zinc-400">
                        Keyword Match: <span className="font-bold text-white">&ldquo;LINK&rdquo;</span>
                      </div>
                      <div className="text-zinc-400">
                        Anti-Spam Rotation:{" "}
                        <span className="text-emerald-400 font-semibold">5 natural variations active</span>
                      </div>
                      <div className="text-zinc-400">
                        Follow Gate: <span className="text-zinc-200">Optional 1-tap verify</span>
                      </div>
                    </div>
                  </div>
                )}

                {demoMode === "ai_dm" && (
                  <div className="space-y-3 text-xs">
                    <div className="font-mono text-[11px] text-zinc-400">AGENT.MD + KNOWLEDGE BASE</div>
                    <div className="rounded-xl border border-white/10 bg-black/50 p-3 font-mono text-[11px] text-zinc-300 space-y-1 leading-relaxed">
                      <div className="text-rose-400"># @your_brand Playbook</div>
                      <div>- Tone: Friendly, concise, creator-first</div>
                      <div>- Creator Pack: ₹999/mo (grounded in KB)</div>
                      <div>- Auto-capture high-intent DMs → CRM</div>
                    </div>
                  </div>
                )}

                {demoMode === "reels" && (
                  <div className="space-y-3 text-xs">
                    <div className="font-mono text-[11px] text-zinc-400">REELS STUDIO PRE-FLIGHT</div>
                    <div className="rounded-xl border border-white/10 bg-black/50 p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-300">1080×1920 • 9:16 Vertical ✓</span>
                        <span className="rounded-full bg-gradient-to-r from-[#E1306C] to-[#F77737] px-2.5 py-0.5 text-[10px] font-bold text-white">
                          Viral Score: 9/10
                        </span>
                      </div>
                      <div className="text-zinc-400">
                        Auto-DM Bound: <span className="text-white font-semibold">LINK → Preset Pack</span>
                      </div>
                      <div className="text-zinc-400">
                        Peak Schedule: <span className="text-emerald-400 font-semibold">6:00 PM IST</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Center Pulse Connector */}
              <div className="lg:col-span-1 flex items-center justify-center py-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-full border border-rose-500/40 bg-rose-500/15 text-rose-400 shadow-lg shadow-rose-500/20">
                  <Zap className="h-4 w-4 animate-pulse" />
                </div>
              </div>

              {/* Right Window: Instagram Result */}
              <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#111114] p-5 shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span className="text-xs font-bold text-white">Instagram Direct Output</span>
                  <span className="font-mono text-[10px] text-zinc-400">Meta API v21.0</span>
                </div>

                {demoMode === "comment" && (
                  <div className="space-y-2.5 text-xs">
                    <div className="rounded-xl bg-white/5 p-2.5 text-zinc-300">
                      <span className="font-bold text-white">@alex_creates</span> commented:{" "}
                      <span className="text-rose-300 font-semibold">LINK please!</span>
                    </div>
                    <div className="ml-4 rounded-xl border border-white/10 bg-white/5 p-2.5 text-zinc-300">
                      <span className="font-bold text-white">You replied:</span> Just DMed you the details! ✨
                    </div>
                    <div className="rounded-2xl bg-gradient-to-tr from-[#E1306C] to-[#F77737] p-3.5 text-white space-y-2">
                      <div>Hey Alex! Here’s the exact workflow &amp; link you asked for 👇</div>
                      <div className="rounded-lg bg-black/25 px-3 py-1.5 text-center font-bold">
                        Open Resource Link ↗
                      </div>
                    </div>
                  </div>
                )}

                {demoMode === "ai_dm" && (
                  <div className="space-y-2.5 text-xs">
                    <div className="max-w-[80%] rounded-2xl rounded-bl-sm bg-white/10 px-3.5 py-2.5 text-zinc-200">
                      Hey! What’s included in your Creator Pack and price?
                    </div>
                    <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-gradient-to-tr from-[#E1306C] to-[#F77737] px-3.5 py-2.5 text-white">
                      Hey! Our Monthly Creator Pack is ₹999/mo and includes full Reel presets + 48h turnaround. Want the booking link?
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-300">
                      <span>✓ Lead auto-saved to CRM</span>
                      <span className="font-mono">Pricing Question</span>
                    </div>
                  </div>
                )}

                {demoMode === "reels" && (
                  <div className="space-y-2.5 text-xs">
                    <div className="rounded-xl border border-white/10 bg-black/50 p-3 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white">Reel Published to @your_brand</span>
                        <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                          LIVE
                        </span>
                      </div>
                      <div className="text-zinc-400">
                        &ldquo;Stop scrolling—here are the 3 presets I use for every viral edit... Comment LINK below!&rdquo;
                      </div>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[11px] text-zinc-300">
                      <span>⚡ Comment-to-DM automatically bound</span>
                      <span className="font-bold text-white">42 DMs sent</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Crisp Light Band: Persona Switcher + Before / After */}
      <section id="before-after" className="bg-[#F8F9FB] text-zinc-950 py-20 border-b border-zinc-200 scroll-mt-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-16">
          {/* Persona Switcher */}
          <div className="space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-rose-600">
                  Built For How You Grow
                </div>
                <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-zinc-950">
                  One studio for solo creators, brands &amp; agencies.
                </h2>
              </div>
              <div className="inline-flex rounded-full border border-zinc-200 bg-white p-1 text-xs font-semibold shadow-xs">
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

            <div className="grid gap-6 rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8 shadow-xs lg:grid-cols-12 items-center">
              <div className="lg:col-span-8 space-y-4">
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
                <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                  {activePersona.statLabel}
                </div>
                <div className="text-4xl font-extrabold bg-gradient-to-r from-[#E1306C] to-[#F77737] bg-clip-text text-transparent">
                  {activePersona.statValue}
                </div>
                <Link
                  href="/login"
                  className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-zinc-100"
                >
                  Try This Workflow <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Before / After Comparison */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-3xl border border-zinc-200 bg-white p-7 space-y-4">
              <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Before InstaPilot AI
              </div>
              <h3 className="text-xl font-bold text-zinc-950">Manual replies &amp; fragile tool chains</h3>
              <ul className="space-y-3 text-sm text-zinc-600">
                {[
                  "Copy-pasting the same DM link 200 times after a Reel pops off",
                  "Paying ManyChat more every time a viral Reel brings new commenters",
                  "Building 30-box flowcharts that still can't answer real questions",
                  "Uploading Reels blindly with no cover picker or Auto-DM binding",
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
              <h3 className="text-xl font-bold text-white">One AI-native Instagram growth engine</h3>
              <ul className="space-y-3 text-sm text-zinc-300">
                {[
                  "AI answers DMs 24/7 from your Knowledge Base & AGENT.md playbook",
                  "Anti-spam 5x comment reply rotation keeps viral Reel reach safe",
                  "Reels Studio watches your video, scores retention & binds Auto-DM",
                  "High-intent DMs auto-save into your CRM with 1-click chat jump",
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

      {/* 4. Obsidian Dark Band: 5-Card 1px Hairline Bento Grid */}
      <section id="features" className="py-20 border-b border-white/10 scroll-mt-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
          <div className="max-w-2xl space-y-2">
            <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-rose-400">
              Everything Included
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight text-white">
              Built for real Instagram growth—not bloated flowcharts.
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-6">
            <div className="md:col-span-3 rounded-2xl border border-white/10 bg-[#111114] p-6 space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
                <Film className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-white">Reels Studio + Pre-Flight Check</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Upload your MP4—AI watches the video, scores retention, generates viral hooks &amp; captions,
                lets you capture any frame as your Cover, and binds Comment-to-DM in one step.
              </p>
            </div>

            <div className="md:col-span-3 rounded-2xl border border-white/10 bg-[#111114] p-6 space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
                <Bot className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-white">AGENT.md Playbook &amp; Pilot Copilot</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Drop a Linktree, website URL, or PDF. Pilot Copilot interviews you and writes your{" "}
                <code className="text-zinc-200">AGENT.md</code> playbook so replies sound 100% like you.
              </p>
            </div>

            <div className="md:col-span-2 rounded-2xl border border-white/10 bg-[#111114] p-6 space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-white">Anti-Spam 5x Rotation</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Automatically rotates natural public comment replies so Meta never flags your viral Reels.
              </p>
            </div>

            <div className="md:col-span-2 rounded-2xl border border-white/10 bg-[#111114] p-6 space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white">
                <Inbox className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-white">IG Direct Inbox + AI Draft</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Familiar Instagram Direct chat UI with live unread counts, human takeover, and 1-click AI Draft.
              </p>
            </div>

            <div className="md:col-span-2 rounded-2xl border border-white/10 bg-[#111114] p-6 space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white">
                <TrendingUp className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-white">Smart CRM &amp; Follower Growth</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Auto-captures pricing &amp; booking leads, tracks daily follower deltas, and recommends next Reels.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Light Band: FAQ + Meta Compliance Strip */}
      <section id="faq" className="bg-[#F8F9FB] text-zinc-950 py-20 scroll-mt-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 space-y-12">
          <div className="text-center space-y-2">
            <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-rose-600">
              Questions &amp; Answers
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight text-zinc-950">Frequently asked</h2>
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

          <div className="rounded-2xl border border-zinc-200 bg-white p-6 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-600">
            <div className="flex items-center gap-2.5">
              <UserCheck className="h-4 w-4 text-emerald-600" />
              <span>
                <strong className="text-zinc-950">Official Meta Graph API v21.0</strong> • Encrypted OAuth Tokens •
                Workspace Data Isolation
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

      {/* 6. Final CTA + Footer Watermark */}
      <footer className="bg-[#09090B] pt-20 pb-10 border-t border-white/10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-16">
          <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#16161B] to-[#09090B] p-10 text-center space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-zinc-300">
              <Sparkles className="h-3.5 w-3.5 text-rose-400" />
              Start in under 2 minutes
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Ready to put your Instagram on Autopilot?
            </h2>
            <p className="mx-auto max-w-xl text-sm text-zinc-400">
              Connect your Instagram Business or Creator account and turn every Reel and DM into measurable growth.
            </p>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#E1306C] to-[#F77737] px-7 py-3 text-sm font-bold text-white shadow-lg shadow-rose-500/20 hover:brightness-110 transition"
            >
              Get Started Free
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-zinc-500">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-rose-500" />
              <span>© 2027 InstaPilot AI. Built for Instagram Creators &amp; Brands.</span>
            </div>
            <div className="flex items-center gap-5">
              <Link href="/privacy" className="hover:text-zinc-300">
                Privacy
              </Link>
              <Link href="/terms" className="hover:text-zinc-300">
                Terms
              </Link>
              <Link href="/data-deletion" className="hover:text-zinc-300">
                Data Deletion
              </Link>
            </div>
          </div>

          <div className="select-none overflow-hidden text-center text-[12vw] font-black leading-none tracking-tighter text-white/[0.03]">
            INSTAPILOT
          </div>
        </div>
      </footer>
    </div>
  );
}
