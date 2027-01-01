"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { apiFetch, TokenPair } from "@/lib/api";
import { syncWorkspaceSession } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // Handle Google OAuth callback redirect (?access_token=...&refresh_token=...)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const accessToken = params.get("access_token");
    const refreshToken = params.get("refresh_token");
    const errParam = params.get("error");
    const tabParam = params.get("mode");
    if (tabParam === "register") setMode("register");

    if (errParam) {
      setError("Google sign-in could not be completed. Please try again.");
      return;
    }

    if (accessToken && refreshToken) {
      setLoading(true);
      localStorage.setItem("instapilot_access_token", accessToken);
      localStorage.setItem("instapilot_refresh_token", refreshToken);
      syncWorkspaceSession(accessToken)
        .then(() => router.push("/"))
        .catch(() => {
          setError("Could not initialize your workspace session.");
          setLoading(false);
        });
    }
  }, [router]);

  async function handleGoogleLogin() {
    setError(null);
    setGoogleLoading(true);
    try {
      const res = await apiFetch<{ auth_url: string }>("/auth/google/url");
      window.location.href = res.auth_url;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Google Sign-In is not configured on the server yet."
      );
      setGoogleLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      if (mode === "forgot") {
        const res = await apiFetch<{ message: string }>("/auth/forgot-password", {
          method: "POST",
          body: JSON.stringify({ email }),
        });
        setInfoMsg(res.message);
        setLoading(false);
        return;
      }

      const endpoint = mode === "login" ? "/auth/login" : "/auth/register";
      const body =
        mode === "login"
          ? { email, password }
          : {
              email,
              password,
              full_name: fullName,
              workspace_name: workspaceName.trim() || undefined,
            };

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
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/landing/creator-desk.jpg"
          alt="PilotGram Studio"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#09090B]/90 via-[#09090B]/75 to-rose-950/60" />

        <div className="relative z-10 flex items-center justify-between">
          <Link href="/welcome" className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.jpg" alt="PilotGram" className="h-8 w-8 rounded-lg object-cover" />
            <span className="text-sm font-extrabold tracking-tight text-white">PILOTGRAM</span>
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
          © 2027 PilotGram. Built for Instagram Creators &amp; Brands.
        </div>
      </div>

      {/* Right Auth Panel */}
      <div className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between lg:hidden">
          <Link href="/welcome" className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.jpg" alt="PilotGram" className="h-7 w-7 rounded-lg object-cover" />
            <span className="text-sm font-extrabold tracking-tight">PILOTGRAM</span>
          </Link>
          <Link href="/welcome" className="text-xs font-semibold text-zinc-500 hover:text-zinc-950">
            ← Home
          </Link>
        </div>

        <div className="mx-auto w-full max-w-sm space-y-5 my-auto py-8">
          {/* Segmented Sign In / Create Account Tabs */}
          {mode !== "forgot" && (
            <div className="grid grid-cols-2 rounded-full border border-zinc-200 bg-zinc-100 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                  setInfoMsg(null);
                }}
                className={`rounded-full py-2 transition ${
                  mode === "login" ? "bg-white text-zinc-950 shadow-xs" : "text-zinc-500 hover:text-zinc-900"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setError(null);
                  setInfoMsg(null);
                }}
                className={`rounded-full py-2 transition ${
                  mode === "register" ? "bg-white text-zinc-950 shadow-xs" : "text-zinc-500 hover:text-zinc-900"
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-zinc-950">
              {mode === "login"
                ? "Welcome back to PilotGram"
                : mode === "register"
                  ? "Create your PilotGram account"
                  : "Reset your password"}
            </h1>
            <p className="text-xs text-zinc-500">
              {mode === "login"
                ? "Sign in to manage your Instagram AI agents, Reels & inbox."
                : mode === "register"
                  ? "Start free in under 2 minutes—connect your Instagram next."
                  : "Enter your email and we will send reset instructions."}
            </p>
          </div>

          {/* Continue with Google Button */}
          {mode !== "forgot" && (
            <>
              <button
                type="button"
                disabled={googleLoading || loading}
                onClick={() => void handleGoogleLogin()}
                className="w-full inline-flex items-center justify-center gap-2.5 rounded-full border border-zinc-300 bg-white py-2.5 text-sm font-semibold text-zinc-900 hover:bg-zinc-50 transition disabled:opacity-50"
              >
                {googleLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                )}
                <span>Continue with Google</span>
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-zinc-200" />
                <span className="mx-3 shrink-0 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                  or continue with email
                </span>
                <div className="flex-grow border-t border-zinc-200" />
              </div>
            </>
          )}

          {infoMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              {infoMsg}
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "register" && (
              <>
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
                    className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-950 focus:bg-white focus:border-zinc-950 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="workspaceName" className="text-xs font-semibold text-zinc-700">
                    Workspace / Brand Name (optional)
                  </label>
                  <input
                    id="workspaceName"
                    name="workspaceName"
                    type="text"
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                    placeholder="e.g. Jarvis Studio"
                    className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-950 focus:bg-white focus:border-zinc-950 focus:outline-none"
                  />
                </div>
              </>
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
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-950 focus:bg-white focus:border-zinc-950 focus:outline-none"
              />
            </div>

            {mode !== "forgot" && (
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="password" className="text-xs font-semibold text-zinc-700">
                    Password
                  </label>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode("forgot");
                        setError(null);
                        setInfoMsg(null);
                      }}
                      className="text-[11px] font-semibold text-rose-600 hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative mt-1">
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
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#E1306C] to-[#F77737] py-3 text-sm font-bold text-white shadow-md shadow-rose-500/20 hover:brightness-105 transition disabled:opacity-50"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {loading
                  ? "Please wait..."
                  : mode === "login"
                    ? "Sign In"
                    : mode === "register"
                      ? "Create Account"
                      : "Send Reset Link"}
              </span>
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          {mode === "forgot" && (
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
                setInfoMsg(null);
              }}
              className="w-full text-center text-xs font-semibold text-zinc-600 hover:text-zinc-950"
            >
              ← Back to Sign In
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-zinc-400">
          <Link href="/privacy" className="hover:text-zinc-700">
            Privacy Policy
          </Link>
          <span>•</span>
          <Link href="/terms" className="hover:text-zinc-700">
            Terms
          </Link>
          <span>•</span>
          <Link href="/cookies" className="hover:text-zinc-700">
            Cookies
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
