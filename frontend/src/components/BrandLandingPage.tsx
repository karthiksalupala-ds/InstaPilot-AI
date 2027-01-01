"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  FileText,
  Film,
  Link2,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";

const FAQS = [
  {
    q: "Is PILOTGRAM AI safe for my Instagram account?",
    a: "Yes. PILOTGRAM AI connects exclusively through the official Meta Instagram Graph API v21.0 using OAuth 2.0—we never ask for your password and automatically respect Meta's 24-hour messaging window and anti-spam reply rotation.",
  },
  {
    q: "How is this different from ManyChat or CreatorFlow?",
    a: "CreatorFlow only drops static links; ManyChat forces you to build complex flowcharts and spikes your bill per active contact when a Reel goes viral. PILOTGRAM gives you an AI brain (AGENT.md + Knowledge Base), a full Reels Studio with AI video analysis, and built-in CRM in one place.",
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
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-white text-zinc-950 selection:bg-rose-500 selection:text-white">
      {/* 1. Clean Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.jpg" alt="PILOTGRAM AI" className="h-8 w-8 rounded-lg object-cover" />
            <span className="text-sm font-extrabold tracking-tight text-zinc-950">PILOTGRAM</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-semibold text-zinc-500">
            <a href="#triggers" className="hover:text-zinc-950 transition">
              Auto-Replies
            </a>
            <a href="#upgraded" className="hover:text-zinc-950 transition">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-zinc-950 transition">
              How It Works
            </a>
            <a href="#pricing" className="hover:text-zinc-950 transition">
              Pricing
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
              Get started
            </Link>
          </div>
        </div>
      </header>

      {/* 2. Meta-Inspired Editorial Hero with Studio Photo + Floating IG DM Bubbles */}
      <section className="mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          {/* Left Copy */}
          <div className="lg:col-span-5 space-y-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.jpg" alt="PILOTGRAM" className="h-10 w-10 rounded-xl object-cover shadow-xs" />

            <h1 className="text-4xl font-extrabold tracking-tight text-zinc-950 sm:text-5xl leading-[1.06]">
              Introducing an AI Agent for your Instagram messages
            </h1>

            <p className="text-base text-zinc-600 leading-relaxed">
              PILOTGRAM AI replies 24/7 with personalized support in your voice, turns Reel comments into
              instant DMs, and publishes Reels with AI hooks—right where your followers already reach you.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#E1306C] to-[#F77737] px-6 py-3 text-sm font-bold text-white shadow-md shadow-rose-500/20 hover:brightness-105 transition"
              >
                Get started free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#upgraded"
                className="inline-flex items-center gap-2 rounded-full border border-zinc-300 bg-white px-5 py-3 text-sm font-semibold text-zinc-800 hover:bg-zinc-50 transition"
              >
                See how it works
              </a>
            </div>

            <div className="text-xs text-zinc-500 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>Official Meta Graph API v21.0 • Zero per-contact viral fees</span>
            </div>
          </div>

          {/* Right Studio Visual + Floating IG Bubbles */}
          <div className="lg:col-span-7">
            <div className="relative overflow-hidden rounded-3xl border border-zinc-200/80 shadow-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/landing/hero-showcase.jpg"
                alt="Creator studio products"
                className="h-[380px] sm:h-[440px] w-full object-cover"
              />

              {/* Floating Bubble 1 */}
              <div className="absolute top-6 right-5 sm:right-8 flex items-center gap-2 max-w-[260px]">
                <div className="rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-lg">
                  How much does the Creator Pack cost?
                </div>
                <div className="h-7 w-7 shrink-0 rounded-full bg-white/90 border border-white flex items-center justify-center text-[10px] font-bold text-zinc-900 shadow">
                  A
                </div>
              </div>

              {/* Floating Bubble 2 */}
              <div className="hidden sm:flex absolute top-20 right-10 items-center gap-2">
                <div className="rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-3.5 py-1.5 text-[11px] font-medium text-white shadow-lg">
                  Do you have editing presets?
                </div>
                <div className="h-6 w-6 shrink-0 rounded-full bg-white/90 border border-white flex items-center justify-center text-[10px] font-bold text-zinc-900 shadow">
                  M
                </div>
              </div>

              {/* Floating Product / Pack Card */}
              <div className="absolute top-32 right-6 sm:right-12 w-40 rounded-2xl bg-white/95 backdrop-blur p-2.5 shadow-xl border border-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/landing/creator-desk.jpg"
                  alt="Creator Pack"
                  className="h-20 w-full rounded-xl object-cover"
                />
                <div className="mt-2 text-center">
                  <div className="text-xs font-bold text-zinc-950">Creator Pack</div>
                  <div className="text-[10px] text-zinc-500">Presets &amp; AI Guide</div>
                </div>
              </div>

              {/* Floating Bubble 3 + AI Reply */}
              <div className="absolute bottom-20 right-5 sm:right-10 flex items-center gap-2 max-w-[270px]">
                <div className="rounded-2xl bg-gradient-to-r from-[#E1306C] to-[#F77737] px-3.5 py-2 text-xs font-medium text-white shadow-lg">
                  Can you send me the link &amp; discount?
                </div>
                <div className="h-7 w-7 shrink-0 rounded-full bg-white/90 border border-white flex items-center justify-center text-[10px] font-bold text-zinc-900 shadow">
                  R
                </div>
              </div>

              <div className="absolute bottom-5 right-5 sm:right-10 flex items-center gap-2 max-w-[290px]">
                <div className="h-7 w-7 shrink-0 rounded-full bg-zinc-950 text-white flex items-center justify-center text-[10px] font-bold shadow">
                  AI
                </div>
                <div className="rounded-2xl bg-white px-3.5 py-2 text-xs font-medium text-zinc-900 shadow-lg border border-zinc-100">
                  Yes! Here&apos;s our Creator Pack (₹999/mo) + instant booking link 👇
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. CreatorFlow-Inspired 4-Card Visual Trigger Showcase */}
      <section id="triggers" className="bg-[#F4F5F7] py-16 border-y border-zinc-200/80 scroll-mt-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
          <div className="grid gap-4 md:grid-cols-12 md:items-end">
            <h2 className="md:col-span-6 text-3xl font-extrabold tracking-tight text-zinc-950">
              Instagram auto-reply wherever people ask for your link
            </h2>
            <p className="md:col-span-6 text-sm text-zinc-600 leading-relaxed">
              Every touchpoint can trigger an automated DM—Posts, Reels, Story replies, or direct keywords.
              Reply naturally in seconds without lifting a finger.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                img: "/landing/creator-reel.jpg",
                tag: "Reel Comment",
                keyword: "LINK",
                reply: "Here's your link! 👇",
                title: "Reel comments that bring clicks",
                desc: "Every comment on your Reel turns into a private DM with your link.",
              },
              {
                img: "/landing/creator-desk.jpg",
                tag: "Post Comment",
                keyword: "PRICE",
                reply: "Sent our pricing pack! ✨",
                title: "Post comments that turn into buyers",
                desc: "Your post goes viral, and every commenter gets your offer instantly.",
              },
              {
                img: "/landing/hero-showcase.jpg",
                tag: "Story Reply",
                keyword: "STORY",
                reply: "Thanks for replying! 🙌",
                title: "Story replies & mentions",
                desc: "Auto-DM anyone who replies to your Story or @mentions your account.",
              },
              {
                img: "/landing/creator-reel.jpg",
                tag: "DM Keyword",
                keyword: "GUIDE",
                reply: "Instant AI Answer ✓",
                title: "DM keywords that answer 24/7",
                desc: "Answer pricing, collab & booking questions straight from your Knowledge Base.",
              },
            ].map((card) => (
              <div
                key={card.title}
                className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs flex flex-col justify-between space-y-4"
              >
                <div className="relative h-44 overflow-hidden rounded-xl bg-zinc-900">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={card.img} alt={card.title} className="h-full w-full object-cover opacity-90" />
                  <div className="absolute top-2.5 left-2.5 rounded-full bg-black/70 px-2.5 py-0.5 text-[10px] font-bold text-white">
                    Keyword: {card.keyword}
                  </div>
                  <div className="absolute bottom-2.5 right-2.5 rounded-full bg-[#0095F6] px-3 py-1 text-[10px] font-bold text-white shadow">
                    {card.reply}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-rose-600">{card.tag}</div>
                  <h3 className="text-sm font-bold text-zinc-950">{card.title}</h3>
                  <p className="text-xs text-zinc-500 leading-relaxed">{card.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Jotform-Inspired Vibrant Gradient Feature Cards */}
      <section id="upgraded" className="py-18 scroll-mt-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-3xl font-extrabold tracking-tight text-zinc-950 sm:text-4xl">
              Your Instagram, <span className="text-rose-600">upgraded</span>
            </h2>
            <p className="text-sm text-zinc-600">
              From replying to comments and answering DMs to publishing Reels with AI Viral Score—PILOTGRAM does the heavy lifting.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Gradient Card 1: Automate DMs */}
            <div className="rounded-3xl bg-gradient-to-br from-[#F43F5E] via-[#EC4899] to-[#FB923C] p-6 sm:p-7 text-white space-y-5 shadow-lg">
              <div className="space-y-1.5">
                <h3 className="text-xl font-extrabold">Automate your DMs</h3>
                <p className="text-xs text-white/90 leading-relaxed">
                  Never miss a message again—AI learns from your AGENT.md playbook &amp; Knowledge Base to reply like you.
                </p>
              </div>
              <div className="rounded-2xl bg-white p-4 text-zinc-900 shadow-md space-y-2.5 text-xs">
                <div className="rounded-xl bg-zinc-100 px-3 py-2 max-w-[85%]">
                  Hey! Do you have slots open for Reel editing this week?
                </div>
                <div className="ml-auto rounded-xl bg-gradient-to-r from-[#E1306C] to-[#F77737] px-3 py-2 text-white max-w-[88%]">
                  Yes! We have 2 slots open. Here&apos;s our Creator Pack &amp; booking link 👇
                </div>
                <div className="rounded-lg border border-zinc-200 bg-zinc-50 py-1.5 text-center font-bold text-zinc-900">
                  Book Slot Now ↗
                </div>
              </div>
            </div>

            {/* Gradient Card 2: Anti-Spam Comment Replies */}
            <div className="rounded-3xl bg-gradient-to-br from-[#6366F1] via-[#8B5CF6] to-[#EC4899] p-6 sm:p-7 text-white space-y-5 shadow-lg">
              <div className="space-y-1.5">
                <h3 className="text-xl font-extrabold">Reply to comments (Anti-Spam)</h3>
                <p className="text-xs text-white/90 leading-relaxed">
                  Auto-rotate 5 natural public comment replies + send an instant private DM so viral Reels stay safe.
                </p>
              </div>
              <div className="rounded-2xl bg-white p-4 text-zinc-900 shadow-md space-y-2 text-xs">
                <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
                  <span className="font-bold">@rahul.creates</span>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    5x Anti-Spam Active
                  </span>
                </div>
                <div className="rounded-lg bg-zinc-100 px-3 py-1.5">Commented: “LINK please!”</div>
                <div className="rounded-lg bg-violet-50 border border-violet-200 px-3 py-1.5 text-violet-900 font-medium">
                  Replied: “Just DMed you the details! ✨”
                </div>
              </div>
            </div>

            {/* Gradient Card 3: Reels Studio */}
            <div className="rounded-3xl bg-gradient-to-br from-[#10B981] via-[#059669] to-[#0D9488] p-6 sm:p-7 text-white space-y-5 shadow-lg">
              <div className="space-y-1.5">
                <h3 className="text-xl font-extrabold">Reels Studio + Cover Picker</h3>
                <p className="text-xs text-white/90 leading-relaxed">
                  AI watches your video, checks 9:16 quality, grabs any frame as Cover, and binds Auto-DM in one step.
                </p>
              </div>
              <div className="rounded-2xl bg-white p-4 text-zinc-900 shadow-md space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-bold">
                    <Film className="h-4 w-4 text-emerald-600" /> 1080×1920 • 9:16 ✓
                  </span>
                  <span className="rounded-full bg-zinc-950 px-2.5 py-0.5 text-[10px] font-bold text-white">
                    Viral Score: 9/10
                  </span>
                </div>
                <div className="rounded-lg bg-zinc-50 border border-zinc-200 px-3 py-2 text-[11px] text-zinc-600">
                  ⚡ Auto-DM bound on publish • Peak schedule: 6:00 PM IST
                </div>
              </div>
            </div>

            {/* Gradient Card 4: Knowledge Base & AGENT.md */}
            <div className="rounded-3xl bg-gradient-to-br from-[#0EA5E9] via-[#2563EB] to-[#4F46E5] p-6 sm:p-7 text-white space-y-5 shadow-lg">
              <div className="space-y-1.5">
                <h3 className="text-xl font-extrabold">Train with links, PDFs &amp; AGENT.md</h3>
                <p className="text-xs text-white/90 leading-relaxed">
                  Drop your Linktree, website, or PDF pricing sheet—Pilot Copilot writes your AI playbook automatically.
                </p>
              </div>
              <div className="rounded-2xl bg-white p-4 text-zinc-900 shadow-md space-y-2 text-xs">
                <div className="flex items-center justify-between rounded-lg bg-zinc-50 px-3 py-1.5 border border-zinc-200">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Link2 className="h-3.5 w-3.5 text-blue-600" /> Pricing &amp; Collab Link
                  </span>
                  <span className="text-emerald-600 font-bold">Ready ✓</span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-zinc-50 px-3 py-1.5 border border-zinc-200">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <FileText className="h-3.5 w-3.5 text-blue-600" /> Services_Catalog.pdf
                  </span>
                  <span className="text-emerald-600 font-bold">Ready ✓</span>
                </div>
              </div>
            </div>

            {/* Full-Width Gradient Card 5: Auto-CRM & Leads */}
            <div className="md:col-span-2 rounded-3xl bg-gradient-to-r from-[#F59E0B] via-[#F97316] to-[#E1306C] p-6 sm:p-8 text-white shadow-lg">
              <div className="grid gap-6 md:grid-cols-12 items-center">
                <div className="md:col-span-5 space-y-2">
                  <h3 className="text-2xl font-extrabold">Generate &amp; capture leads automatically</h3>
                  <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
                    Every high-intent DM (pricing, booking, or contact info) is auto-saved into Contacts &amp; CRM with 1-click chat jump &amp; CSV export.
                  </p>
                </div>
                <div className="md:col-span-7 rounded-2xl bg-white p-4 text-zinc-900 shadow-md grid gap-3 sm:grid-cols-2 text-xs">
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold">@maya_studio</span>
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        New Lead
                      </span>
                    </div>
                    <div className="text-zinc-500">Pricing Question • Auto-captured</div>
                  </div>
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold">@arjun.fitness</span>
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        Qualified
                      </span>
                    </div>
                    <div className="text-zinc-500">Booking Request • Open Chat →</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. How PILOTGRAM Works in 3 Easy Steps */}
      <section id="how-it-works" className="bg-[#F4F5F7] py-16 border-y border-zinc-200/80 scroll-mt-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-3xl font-extrabold tracking-tight text-zinc-950">
                Go live with Instagram automation in 3 steps
              </h2>
              <p className="text-sm text-zinc-600 mt-1">No flowcharts. Takes under 2 minutes.</p>
            </div>
            <Link
              href="/login"
              className="rounded-full bg-gradient-to-r from-[#E1306C] to-[#F77737] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:brightness-105"
            >
              Get started free
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                num: "1",
                title: "Connect your Instagram",
                desc: "One tap with Meta's official OAuth 2.0. Zero passwords shared—disconnect anytime.",
                badge: "@your_brand • Connected ✓",
              },
              {
                num: "2",
                title: "Train AI or pick a Reel",
                desc: "Drop a link/PDF for Pilot Copilot, or upload a Reel & let AI write hooks and bind Auto-DM.",
                badge: "AGENT.md + Viral Score Ready",
              },
              {
                num: "3",
                title: "Watch DMs & Leads grow",
                desc: "Replies go out 24/7 in your voice while Analytics tracks follower growth & top Reel ROI.",
                badge: "42 Auto-DMs • 12 CRM Leads",
              },
            ].map((step) => (
              <div key={step.num} className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-950 text-xs font-bold text-white">
                    {step.num}
                  </span>
                  <span className="rounded-full bg-zinc-100 px-2.5 py-1 text-[10px] font-semibold text-zinc-700">
                    {step.badge}
                  </span>
                </div>
                <h3 className="text-base font-bold text-zinc-950">{step.title}</h3>
                <p className="text-xs text-zinc-600 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Simple Flat-Rate Pricing (No Viral Tax) */}
      <section id="pricing" className="py-16 border-b border-zinc-200 scroll-mt-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-rose-600">
              Predictable Pricing
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight text-zinc-950">
              Zero per-contact viral tax.
            </h2>
            <p className="text-sm text-zinc-600">
              Go viral without worrying about your monthly bill exploding.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                name: "Free Beta",
                price: "₹0",
                sub: "Forever free for getting started",
                features: ["1 Instagram Professional account", "Comment-to-DM & Story Replies", "AI DM replies & AGENT.md", "Reels Studio + Viral Score"],
                cta: "Start Free",
                highlight: false,
              },
              {
                name: "Creator Pro",
                price: "₹799",
                sub: "per month • Flat rate",
                features: ["Up to 3 Instagram accounts", "Unlimited Comment-to-DM & Contacts", "Anti-Spam 5x Reply Rotation", "Auto-CRM + Follower Growth Radar"],
                cta: "Start Pro Trial",
                highlight: true,
              },
              {
                name: "Agency",
                price: "₹2,499",
                sub: "per month • Multi-brand",
                features: ["Up to 15 client accounts", "Isolated Client Workspaces & Team", "Unified Multi-Account Inbox", "Priority Meta Review & Support"],
                cta: "Contact Sales",
                highlight: false,
              },
            ].map((plan) => (
              <div
                key={plan.name}
                className={`rounded-3xl p-7 flex flex-col justify-between space-y-6 ${
                  plan.highlight
                    ? "bg-zinc-950 text-white border-2 border-zinc-950 shadow-xl"
                    : "bg-white text-zinc-950 border border-zinc-200"
                }`}
              >
                <div className="space-y-3">
                  <div className="text-sm font-bold">{plan.name}</div>
                  <div className="text-4xl font-extrabold tracking-tight">{plan.price}</div>
                  <div className={`text-xs ${plan.highlight ? "text-zinc-400" : "text-zinc-500"}`}>{plan.sub}</div>
                  <ul className="space-y-2 pt-3 text-xs">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-center gap-2">
                        <Check className={`h-3.5 w-3.5 shrink-0 ${plan.highlight ? "text-rose-400" : "text-emerald-600"}`} />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  href={plan.name === "Agency" ? "/contact" : "/login?mode=register"}
                  className={`block w-full rounded-full py-2.5 text-center text-xs font-bold transition ${
                    plan.highlight
                      ? "bg-gradient-to-r from-[#E1306C] to-[#F77737] text-white hover:brightness-110"
                      : "bg-zinc-950 text-white hover:bg-zinc-800"
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. FAQ + Meta Compliance Strip */}
      <section id="faq" className="py-16 scroll-mt-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 space-y-10">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-extrabold tracking-tight text-zinc-950">
              Your Instagram automation questions, answered
            </h2>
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

          <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-5 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-600">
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

      {/* 7. Final CTA + Full Multi-Column Footer */}
      <footer className="bg-[#09090B] text-white pt-16 pb-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-14">
          <div className="flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-gradient-to-r from-[#E1306C] to-[#F77737] p-8 sm:p-10 text-white">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white/90">
                <Sparkles className="h-3.5 w-3.5" /> Start in 2 minutes
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Turn your next Reel into clicks, leads &amp; sales.
              </h2>
            </div>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full bg-zinc-950 px-7 py-3 text-sm font-bold text-white shadow-lg hover:bg-zinc-800 transition"
            >
              Get Started Free
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Multi-Column Brand & Navigation Grid */}
          <div className="grid gap-10 lg:grid-cols-12 pt-4">
            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo.jpg" alt="PILOTGRAM AI" className="h-8 w-8 rounded-lg object-cover" />
                <span className="text-base font-extrabold tracking-tight text-white">PILOTGRAM</span>
              </div>
              <p className="text-sm font-bold text-white">
                More clicks, leads &amp; sales from Instagram.
              </p>
              <p className="text-xs text-zinc-400 leading-relaxed max-w-xs">
                AI-native Instagram automation that turns Reel comments, story replies, and DMs into instant
                replies, captured CRM leads, and scheduled Reels—on autopilot.
              </p>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold text-zinc-300">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Official Meta Graph API v21.0
              </div>
            </div>

            <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8 text-xs">
              <div className="space-y-3">
                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  Product
                </div>
                <ul className="space-y-2 text-zinc-400">
                  <li><a href="#triggers" className="hover:text-white transition">Comment-to-DM</a></li>
                  <li><a href="#triggers" className="hover:text-white transition">Story Replies</a></li>
                  <li><a href="#upgraded" className="hover:text-white transition">AI DM Agent</a></li>
                  <li><Link href="/reels" className="hover:text-white transition">Reels Studio</Link></li>
                  <li><Link href="/inbox" className="hover:text-white transition">Unified Inbox</Link></li>
                  <li><Link href="/leads" className="hover:text-white transition">Contacts &amp; CRM</Link></li>
                  <li><Link href="/analytics" className="hover:text-white transition">Analytics &amp; Radar</Link></li>
                </ul>
              </div>

              <div className="space-y-3">
                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  Solutions
                </div>
                <ul className="space-y-2 text-zinc-400">
                  <li><a href="#upgraded" className="hover:text-white transition">Content Creators</a></li>
                  <li><a href="#upgraded" className="hover:text-white transition">Video Editors</a></li>
                  <li><a href="#upgraded" className="hover:text-white transition">Coaches &amp; Courses</a></li>
                  <li><a href="#upgraded" className="hover:text-white transition">E-commerce Brands</a></li>
                  <li><a href="#upgraded" className="hover:text-white transition">Social Agencies</a></li>
                  <li><a href="#upgraded" className="hover:text-white transition">Affiliate Marketers</a></li>
                </ul>
              </div>

              <div className="space-y-3">
                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  Use Cases
                </div>
                <ul className="space-y-2 text-zinc-400">
                  <li><a href="#triggers" className="hover:text-white transition">Send Links in DMs</a></li>
                  <li><a href="#upgraded" className="hover:text-white transition">Anti-Spam Replies</a></li>
                  <li><a href="#upgraded" className="hover:text-white transition">Follow Gate Links</a></li>
                  <li><a href="#upgraded" className="hover:text-white transition">AI Viral Score</a></li>
                  <li><a href="#upgraded" className="hover:text-white transition">Capture Pricing Leads</a></li>
                  <li><a href="#how-it-works" className="hover:text-white transition">3-Step Setup →</a></li>
                </ul>
              </div>

              <div className="space-y-3">
                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  Company &amp; Legal
                </div>
                <ul className="space-y-2 text-zinc-400">
                  <li><Link href="/login?mode=register" className="hover:text-white transition">Get Started Free</Link></li>
                  <li><Link href="/login" className="hover:text-white transition">Sign In</Link></li>
                  <li><Link href="/contact" className="hover:text-white transition">Contact Support</Link></li>
                  <li><Link href="/security" className="hover:text-white transition">Security &amp; Meta</Link></li>
                  <li><Link href="/privacy" className="hover:text-white transition">Privacy Policy</Link></li>
                  <li><Link href="/terms" className="hover:text-white transition">Terms of Service</Link></li>
                  <li><Link href="/cookies" className="hover:text-white transition">Cookie Policy</Link></li>
                  <li><Link href="/data-deletion" className="hover:text-white transition">Data Deletion</Link></li>
                </ul>
              </div>
            </div>
          </div>

          {/* Bottom Legal & Meta Disclaimer Bar */}
          <div className="grid gap-6 border-t border-white/10 pt-8 md:grid-cols-12 text-[11px] text-zinc-500">
            <div className="md:col-span-5 space-y-2">
              <div className="font-semibold text-zinc-300">© 2027 PILOTGRAM AI. All rights reserved.</div>
              <div className="flex flex-wrap items-center gap-4">
                <Link href="/privacy" className="hover:text-zinc-300">Privacy</Link>
                <Link href="/terms" className="hover:text-zinc-300">Terms</Link>
                <Link href="/data-deletion" className="hover:text-zinc-300">Data Deletion</Link>
              </div>
            </div>
            <div className="md:col-span-7 leading-relaxed">
              Instagram is a trademark of Meta Platforms, Inc. PILOTGRAM AI is not affiliated with or endorsed by
              Meta Platforms, Inc. PILOTGRAM AI uses Instagram&apos;s official Graph API and respects Meta&apos;s
              24-hour messaging window and community guidelines.
            </div>
          </div>

          {/* Subtle Oversized Watermark */}
          <div className="select-none overflow-hidden text-center text-[13vw] font-black leading-none tracking-tighter text-white/[0.04]">
            PILOTGRAM
          </div>
        </div>
      </footer>
    </div>
  );
}
