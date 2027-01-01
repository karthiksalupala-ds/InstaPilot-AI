"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { apiFetch, TokenPair } from "@/lib/api";
import { syncWorkspaceSession } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "bootstrap">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/auth/login" : "/auth/bootstrap";
      const body =
        mode === "login"
          ? { email, password }
          : { email, password, full_name: fullName, workspace_name: "Private Workspace" };

      const tokens = await apiFetch<TokenPair>(endpoint, {
        method: "POST",
        body: JSON.stringify(body),
      });
      localStorage.setItem("instapilot_access_token", tokens.access_token);
      localStorage.setItem("instapilot_refresh_token", tokens.refresh_token);
      await syncWorkspaceSession(tokens.access_token);
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-white text-zinc-950">
      {/* Left Brand Showcase Panel */}
      <div className="relative hidden lg:flex lg:col-span-6 flex-col justify-between overflow-hidden bg-[#09090B] p-10 text-white">
        {/* Background 3D Brand Visual */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/landing/creator-desk.jpg"
          alt="InstaPilot AI Studio"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#09090B]/90 via-[#09090B]/75 to-rose-950/60" />

        <div className="relative z-10 flex items-center justify-between">
          <Link href="/welcome" className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.jpg" alt="InstaPilot AI" className="h-8 w-8 rounded-lg object-cover" />
            <span className="text-sm font-extrabold tracking-tight text-white">INSTAPILOT</span>
          </Link>
          <Link
            href="/welcome"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-zinc-300 hover:text-white transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold text-zinc-300">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Official Meta Graph API v21.0
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight leading-tight">
            Turn every Reel, comment &amp; DM into{" "}
            <span className="bg-gradient-to-r from-[#E1306C] to-[#F77737] bg-clip-text text-transparent">
              autopilot growth.
            </span>
          </h2>
          <ul className="space-y-2.5 text-sm text-zinc-300">
            {[
              "Instant Comment-to-DM with Anti-Spam 5x reply rotation",
              "AI DM replies grounded in your AGENT.md & Knowledge Base",
              "Reels Studio with AI Viral Score & 1-click Cover Picker",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                  <Check className="h-3 w-3" />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 text-xs text-zinc-500">
          © 2027 InstaPilot AI • Built for Instagram Creators &amp; Brands
        </div>
      </div>

      {/* Right Sign-In Form Panel */}
      <div className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between lg:hidden">
          <Link href="/welcome" className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.jpg" alt="InstaPilot AI" className="h-7 w-7 rounded-lg object-cover" />
            <span className="text-sm font-extrabold tracking-tight">INSTAPILOT</span>
          </Link>
          <Link href="/welcome" className="text-xs font-semibold text-zinc-500 hover:text-zinc-950">
            ← Home
          </Link>
        </div>

        <div className="mx-auto w-full max-w-sm space-y-6 my-auto py-8">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-extrabold tracking-tight text-zinc-950">
              {mode === "login" ? "Welcome back" : "Create your studio"}
            </h1>
            <p className="text-xs text-zinc-500">
              {mode === "login"
                ? "Sign in to manage your Instagram AI agents, Reels & inbox."
                : "Private mode: initialize the owner account and workspace."}
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "bootstrap" && (
              <div>
                <label htmlFor="fullName" className="text-xs font-semibold text-zinc-700">
                  Full Name
                </label>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Karthik S"
                  className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-950 focus:bg-white focus:border-zinc-950 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className="text-xs font-semibold text-zinc-700">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-950 focus:bg-white focus:border-zinc-950 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="password" className="text-xs font-semibold text-zinc-700">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 pr-10 text-sm text-zinc-950 focus:bg-white focus:border-zinc-950 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#E1306C] to-[#F77737] py-3 text-sm font-bold text-white shadow-md shadow-rose-500/20 hover:brightness-105 transition disabled:opacity-50"
            >
              <span>{loading ? "Signing in..." : mode === "login" ? "Sign In" : "Create Owner & Workspace"}</span>
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <button
            type="button"
            onClick={() => setMode(mode === "login" ? "bootstrap" : "login")}
            className="w-full text-center text-xs font-medium text-zinc-500 hover:text-zinc-950"
          >
            {mode === "login"
              ? "First time setup? Initialize owner account"
              : "Already initialized? Back to sign in"}
          </button>
        </div>

        <div className="flex items-center justify-center gap-4 text-[11px] text-zinc-400">
          <Link href="/privacy" className="hover:text-zinc-700">
            Privacy Policy
          </Link>
          <span>•</span>
          <Link href="/terms" className="hover:text-zinc-700">
            Terms
          </Link>
          <span>•</span>
          <Link href="/data-deletion" className="hover:text-zinc-700">
            Data Deletion
          </Link>
        </div>
      </div>
    </div>
  );
}
