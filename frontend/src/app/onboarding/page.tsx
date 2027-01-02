"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bot,
  Briefcase,
  Building2,
  Check,
  Film,
  GraduationCap,
  Instagram,
  Loader2,
  MessageCircle,
  Search,
  ShoppingBag,
  Sparkles,
  Users,
  Youtube,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { getStoredAuth, UserMe } from "@/lib/auth";

const HEAR_ABOUT_OPTIONS = [
  { id: "instagram", label: "Instagram Reel / Ad", icon: Instagram },
  { id: "youtube", label: "YouTube", icon: Youtube },
  { id: "friend", label: "Friend / Creator", icon: Users },
  { id: "google", label: "Google Search", icon: Search },
  { id: "x_twitter", label: "X / Twitter", icon: Sparkles },
  { id: "community", label: "Reddit / Community", icon: MessageCircle },
];

const ROLE_OPTIONS = [
  { id: "creator", label: "Creator / Influencer", desc: "Growing audience & monetizing Reels", icon: Sparkles },
  { id: "ecommerce", label: "E-commerce / D2C Brand", desc: "Turning comments into store orders", icon: ShoppingBag },
  { id: "agency", label: "Marketing Agency", desc: "Managing multiple client accounts", icon: Building2 },
  { id: "coach", label: "Coach / Educator", desc: "Selling courses, cohorts & bookings", icon: GraduationCap },
  { id: "saas", label: "SaaS / Tech Startup", desc: "Capturing leads & onboarding demos", icon: Bot },
  { id: "local", label: "Local Business", desc: "Automating DMs & appointments", icon: Briefcase },
];

const GOAL_OPTIONS = [
  { id: "comment_to_dm", label: "Comment-to-DM Links", desc: "Auto-DM links when users comment", icon: MessageCircle },
  { id: "ai_dm_agent", label: "AI DM Replies (AGENT.md)", desc: "Reply 24/7 in your exact voice", icon: Bot },
  { id: "story_replies", label: "Story Mention Replies", desc: "Respond to story tags & reactions", icon: Sparkles },
  { id: "reels_studio", label: "Reels Studio & Viral Score", desc: "Schedule Reels + AI cover & score", icon: Film },
  { id: "follower_radar", label: "Follower / Unfollower Radar", desc: "Track what drives real growth", icon: BarChart3 },
  { id: "lead_crm", label: "Lead Capture & CRM", desc: "Collect emails & warm leads in DMs", icon: Users },
];

const NICHE_OPTIONS = [
  "Tech & AI",
  "Fashion & Beauty",
  "Fitness & Health",
  "Education & Coaching",
  "Finance & Business",
  "E-commerce / D2C",
  "Agency / Marketing",
  "Entertainment",
];

const TONE_OPTIONS = [
  { id: "friendly", label: "Friendly & Warm" },
  { id: "creator", label: "Creator / Casual" },
  { id: "professional", label: "Professional" },
  { id: "direct", label: "Sales & Direct" },
];

const TEAM_SIZE_OPTIONS = ["Just me", "2–5 people", "6–20 people", "20+ agency"];

export default function OnboardingPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserMe | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [step, setStep] = useState(1);

  const [heardFrom, setHeardFrom] = useState("");
  const [roleType, setRoleType] = useState("");
  const [goals, setGoals] = useState<string[]>(["comment_to_dm", "ai_dm_agent"]);
  const [brandName, setBrandName] = useState("");
  const [igHandle, setIgHandle] = useState("");
  const [niche, setNiche] = useState("Tech & AI");
  const [aiTone, setAiTone] = useState("friendly");
  const [teamSize, setTeamSize] = useState("Just me");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const auth = getStoredAuth();
    if (!auth) {
      router.replace("/login");
      return;
    }
    apiFetch<UserMe>("/auth/me", { accessToken: auth.accessToken })
      .then((me) => {
        setUser(me);
        if (me.workspaces.length > 0 && me.workspaces[0].name !== "Private Workspace") {
          setBrandName(me.workspaces[0].name);
        }
        setCheckingAuth(false);
      })
      .catch(() => {
        router.replace("/login");
      });
  }, [router]);

  function toggleGoal(id: string) {
    setGoals((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }

  function canProceed(): boolean {
    if (step === 1) return Boolean(heardFrom);
    if (step === 2) return Boolean(roleType);
    if (step === 3) return goals.length > 0;
    return Boolean(brandName.trim());
  }

  function handleComplete(skip = false) {
    setSaving(true);
    if (typeof window !== "undefined" && user) {
      const profile = {
        heardFrom: heardFrom || "other",
        roleType: roleType || "creator",
        goals,
        brandName: brandName.trim() || user.full_name,
        igHandle: igHandle.trim(),
        niche,
        aiTone,
        teamSize,
        completedAt: new Date().toISOString(),
        skipped: skip,
      };
      localStorage.setItem(`pilotgram_onboarding_${user.id}`, "1");
      localStorage.setItem("pilotgram_onboarding_profile", JSON.stringify(profile));
    }
    router.push("/accounts");
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#0066FF]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-zinc-950 grid lg:grid-cols-12">
      {/* Left Rail: Soft Gray Manychat-style Progress & Brand Panel */}
      <div className="hidden lg:flex lg:col-span-4 bg-[#F5F5F7] flex-col justify-between px-10 xl:px-12 py-10">
        <Link href="/welcome" className="inline-flex items-center gap-2.5 w-fit">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.jpg" alt="PilotGram" className="h-7 w-7 rounded-lg object-cover" />
          <span className="text-lg font-extrabold tracking-tight text-zinc-950">PilotGram</span>
        </Link>

        <div className="my-auto space-y-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.jpg"
            alt="PilotGram"
            className="h-20 w-20 rounded-3xl object-cover shadow-md border border-black/5"
          />
          <div className="space-y-1.5">
            <div className="text-xs font-bold uppercase tracking-wider text-[#0066FF]">
              Step {step} of 4
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900">
              Let&apos;s tailor your workspace
            </h1>
            <p className="text-sm text-zinc-500 leading-relaxed">
              Answer a few quick questions so PilotGram configures your AI agent, Reply Tone, and automation templates automatically.
            </p>
          </div>

          <div className="space-y-2.5 pt-2">
            {[
              { n: 1, label: "How you found us" },
              { n: 2, label: "Account profile" },
              { n: 3, label: "Automation goals" },
              { n: 4, label: "Brand & AI setup" },
            ].map((item) => {
              const done = step > item.n;
              const active = step === item.n;
              return (
                <div key={item.n} className="flex items-center gap-3 text-xs">
                  <div
                    className={`h-6 w-6 rounded-full flex items-center justify-center font-bold transition ${
                      done
                        ? "bg-emerald-600 text-white"
                        : active
                          ? "bg-[#0066FF] text-white"
                          : "bg-zinc-200 text-zinc-500"
                    }`}
                  >
                    {done ? <Check className="h-3.5 w-3.5" /> : item.n}
                  </div>
                  <span className={active ? "font-semibold text-zinc-900" : "text-zinc-500"}>
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="text-xs text-zinc-400">
          Signed in as {user?.email}
        </div>
      </div>

      {/* Right Column: Interactive Button Cards */}
      <div className="lg:col-span-8 flex flex-col justify-between bg-white px-6 py-8 sm:px-12">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 lg:hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.jpg" alt="PilotGram" className="h-7 w-7 rounded-lg object-cover" />
            <span className="text-sm font-extrabold text-zinc-950">Step {step} of 4</span>
          </div>
          <div className="hidden lg:block text-xs text-zinc-400">
            Takes less than 30 seconds
          </div>
          <button
            type="button"
            onClick={() => handleComplete(true)}
            className="text-xs font-medium text-zinc-500 hover:text-zinc-900 transition"
          >
            Skip for now
          </button>
        </div>

        <div className="mx-auto w-full max-w-[540px] my-8 space-y-6">
          {step === 1 && (
            <>
              <div className="space-y-1.5">
                <h2 className="text-2xl font-extrabold tracking-tight text-zinc-950">
                  How did you hear about PilotGram?
                </h2>
                <p className="text-sm text-zinc-500">
                  Pick one option so we know where creators like you are finding us.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {HEAR_ABOUT_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const selected = heardFrom === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setHeardFrom(opt.id)}
                      className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                        selected
                          ? "border-[#0066FF] bg-[#0066FF]/5 ring-2 ring-[#0066FF]/15"
                          : "border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50"
                      }`}
                    >
                      <div
                        className={`h-9 w-9 rounded-lg flex items-center justify-center ${
                          selected ? "bg-[#0066FF] text-white" : "bg-zinc-100 text-zinc-700"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="text-sm font-semibold text-zinc-900">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="space-y-1.5">
                <h2 className="text-2xl font-extrabold tracking-tight text-zinc-950">
                  What best describes you?
                </h2>
                <p className="text-sm text-zinc-500">
                  We&apos;ll pre-load the best DM flows and analytics widgets for your account type.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {ROLE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const selected = roleType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setRoleType(opt.id)}
                      className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${
                        selected
                          ? "border-[#0066FF] bg-[#0066FF]/5 ring-2 ring-[#0066FF]/15"
                          : "border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50"
                      }`}
                    >
                      <div
                        className={`mt-0.5 h-9 w-9 shrink-0 rounded-lg flex items-center justify-center ${
                          selected ? "bg-[#0066FF] text-white" : "bg-zinc-100 text-zinc-700"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-zinc-900">{opt.label}</div>
                        <div className="text-xs text-zinc-500 mt-0.5">{opt.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="space-y-1.5">
                <h2 className="text-2xl font-extrabold tracking-tight text-zinc-950">
                  What do you want to automate first?
                </h2>
                <p className="text-sm text-zinc-500">
                  Select all that apply — you can change these anytime.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {GOAL_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const selected = goals.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggleGoal(opt.id)}
                      className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${
                        selected
                          ? "border-[#0066FF] bg-[#0066FF]/5 ring-2 ring-[#0066FF]/15"
                          : "border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50"
                      }`}
                    >
                      <div
                        className={`mt-0.5 h-9 w-9 shrink-0 rounded-lg flex items-center justify-center ${
                          selected ? "bg-[#0066FF] text-white" : "bg-zinc-100 text-zinc-700"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-zinc-900">{opt.label}</span>
                          {selected && <Check className="h-4 w-4 text-[#0066FF] shrink-0" />}
                        </div>
                        <div className="text-xs text-zinc-500 mt-0.5">{opt.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <div className="space-y-1.5">
                <h2 className="text-2xl font-extrabold tracking-tight text-zinc-950">
                  Set up your AI Agent profile
                </h2>
                <p className="text-sm text-zinc-500">
                  Required system info so PilotGram replies accurately in your brand&apos;s voice.
                </p>
              </div>
              <div className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="brandName" className="block text-xs font-semibold text-zinc-700">
                      Brand / Creator Name *
                    </label>
                    <input
                      id="brandName"
                      type="text"
                      value={brandName}
                      onChange={(e) => setBrandName(e.target.value)}
                      placeholder="e.g. We Build AI"
                      className="w-full h-11 rounded-lg border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 focus:border-[#0066FF] focus:outline-none focus:ring-2 focus:ring-[#0066FF]/15"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="igHandle" className="block text-xs font-semibold text-zinc-700">
                      Instagram Handle (optional)
                    </label>
                    <input
                      id="igHandle"
                      type="text"
                      value={igHandle}
                      onChange={(e) => setIgHandle(e.target.value)}
                      placeholder="@we.build.ai"
                      className="w-full h-11 rounded-lg border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 focus:border-[#0066FF] focus:outline-none focus:ring-2 focus:ring-[#0066FF]/15"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-zinc-700">Content Niche</div>
                  <div className="flex flex-wrap gap-2">
                    {NICHE_OPTIONS.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setNiche(item)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition ${
                          niche === item
                            ? "border-[#0066FF] bg-[#0066FF] text-white"
                            : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-zinc-700">Default AI Reply Tone</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {TONE_OPTIONS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setAiTone(item.id)}
                        className={`rounded-lg px-3 py-2 text-xs font-semibold border transition ${
                          aiTone === item.id
                            ? "border-[#0066FF] bg-[#0066FF]/10 text-[#0066FF]"
                            : "border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-zinc-700">Team Size</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {TEAM_SIZE_OPTIONS.map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setTeamSize(size)}
                        className={`rounded-lg px-3 py-2 text-xs font-semibold border transition ${
                          teamSize === size
                            ? "border-[#0066FF] bg-[#0066FF]/10 text-[#0066FF]"
                            : "border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-zinc-100">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-zinc-900 disabled:opacity-30 transition"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>

            {step < 4 ? (
              <button
                type="button"
                disabled={!canProceed()}
                onClick={() => setStep((s) => s + 1)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0066FF] hover:bg-[#0055D4] px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-40 transition"
              >
                Continue
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={!canProceed() || saving}
                onClick={() => handleComplete(false)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0066FF] hover:bg-[#0055D4] px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-40 transition"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Launch Workspace</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div className="text-center text-xs text-zinc-400">
          Next step: Connect your Instagram Professional account securely via Meta OAuth
        </div>
      </div>
    </div>
  );
}
