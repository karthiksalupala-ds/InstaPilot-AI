"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Bot,
  Eye,
  EyeOff,
  Film,
  Loader2,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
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
    <div className="min-h-screen bg-white text-zinc-950 grid lg:grid-cols-12">
      {/* Left 50%: Pure White Unboxed Auth Column (CreatorFlow + Figma craft) */}
      <div className="lg:col-span-6 flex flex-col justify-between px-6 py-8 sm:px-12">
        <div className="flex items-center justify-between">
          <Link href="/welcome" className="inline-flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.jpg" alt="PilotGram" className="h-7 w-7 rounded-lg object-cover" />
            <span className="text-xs font-extrabold tracking-widest text-zinc-950">PILOTGRAM</span>
          </Link>
          <Link href="/welcome" className="text-xs font-medium text-zinc-500 hover:text-zinc-950 transition">
            Back to home
          </Link>
        </div>

        <div className="mx-auto w-full max-w-[360px] space-y-6 my-10">
          <div className="space-y-2">
            <h1 className="text-3xl font-extrabold tracking-[-0.03em] leading-[1.1] text-zinc-950">
              {mode === "login"
                ? "Welcome to PilotGram"
                : mode === "register"
                  ? "Create your account"
                  : "Reset your password"}
            </h1>
            <p className="text-sm text-zinc-500 leading-relaxed">
              {mode === "login"
                ? "Sign in with Google or email to manage your Instagram Reels, Comment-to-DM & AI inbox."
                : mode === "register"
                  ? "Start free in under 2 minutes and connect your Instagram Professional account next."
                  : "Enter your email address and we will send password reset instructions."}
            </p>
          </div>

          {mode !== "forgot" && (
            <>
              <button
                type="button"
                disabled={googleLoading || loading}
                onClick={() => void handleGoogleLogin()}
                className="w-full h-12 rounded-xl border-[1.5px] border-zinc-900 bg-white hover:bg-zinc-50 text-sm font-semibold text-zinc-950 flex items-center justify-center gap-2.5 transition disabled:opacity-50"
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

              <div className="text-center text-xs text-zinc-400">or</div>
            </>
          )}

          {infoMsg && (
            <div className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              {infoMsg}
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === "register" && (
              <>
                <div className="rounded-xl bg-[#F3F3F3] px-3.5 py-2">
                  <label htmlFor="fullName" className="block font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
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
                    className="w-full bg-transparent pt-0.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none"
                  />
                </div>
                <div className="rounded-xl bg-[#F3F3F3] px-3.5 py-2">
                  <label htmlFor="workspaceName" className="block font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    Brand / Workspace (Optional)
                  </label>
                  <input
                    id="workspaceName"
                    name="workspaceName"
                    type="text"
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                    placeholder="e.g. Jarvis Studio"
                    className="w-full bg-transparent pt-0.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none"
                  />
                </div>
              </>
            )}

            <div className="rounded-xl bg-[#F3F3F3] px-3.5 py-2">
              <label htmlFor="email" className="block font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full bg-transparent pt-0.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none"
              />
            </div>

            {mode !== "forgot" && (
              <div className="rounded-xl bg-[#F3F3F3] px-3.5 py-2 relative">
                <label htmlFor="password" className="block font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  className="w-full bg-transparent pt-0.5 pr-8 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-sm font-semibold text-white flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {loading
                  ? "Please wait..."
                  : mode === "login"
                    ? "Log in"
                    : mode === "register"
                      ? "Create account"
                      : "Send reset instructions"}
              </span>
            </button>
          </form>

          <div className="space-y-2 text-center text-xs text-zinc-500">
            {mode === "login" && (
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setMode("forgot");
                    setError(null);
                    setInfoMsg(null);
                  }}
                  className="font-medium text-rose-600 hover:underline"
                >
                  Reset password
                </button>
              </div>
            )}
            <div>
              {mode === "login" ? (
                <>
                  No account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("register");
                      setError(null);
                      setInfoMsg(null);
                    }}
                    className="font-semibold text-zinc-950 underline"
                  >
                    Create one
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError(null);
                    setInfoMsg(null);
                  }}
                  className="font-semibold text-zinc-950 underline"
                >
                  Already have an account? Log in
                </button>
              )}
            </div>
          </div>
        </div>

        <p className="mx-auto max-w-[360px] text-center text-[11px] text-zinc-400 leading-relaxed">
          By continuing, you agree to PilotGram&apos;s{" "}
          <Link href="/terms" className="underline hover:text-zinc-700">Terms</Link>,{" "}
          <Link href="/privacy" className="underline hover:text-zinc-700">Privacy Policy</Link>, and{" "}
          <Link href="/cookies" className="underline hover:text-zinc-700">Cookies</Link>.
        </p>
      </div>

      {/* Right 50%: Inset Soft Light-Gray Showcase Panel (CreatorFlow style) */}
      <div className="hidden lg:flex lg:col-span-6 p-4">
        <div className="w-full rounded-[24px] bg-[#F4F4F5] p-10 xl:p-12 flex flex-col justify-between">
          <div className="space-y-2 max-w-md">
            <h2 className="text-3xl font-extrabold tracking-[-0.03em] leading-[1.1] text-zinc-950">
              Instant replies to every Reel, comment, story &amp; DM
            </h2>
            <p className="text-sm text-zinc-500">
              Everything you need to turn Instagram engagement into autopilot leads.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 my-8">
            {[
              { icon: MessageCircle, color: "bg-rose-100 text-rose-600", title: "Comment to DM", desc: "Instant keyword replies + links" },
              { icon: Sparkles, color: "bg-amber-100 text-amber-600", title: "Story Replies", desc: "Auto-DM mentions & reactions" },
              { icon: Bot, color: "bg-violet-100 text-violet-600", title: "AGENT.md AI", desc: "Replies in your exact voice" },
              { icon: Film, color: "bg-emerald-100 text-emerald-600", title: "Reels Studio", desc: "Viral Score + Cover Picker" },
              { icon: ShieldCheck, color: "bg-sky-100 text-sky-600", title: "Anti-Spam 5x", desc: "Rotates natural replies safely" },
              { icon: BarChart3, color: "bg-zinc-200 text-zinc-800", title: "CRM & Radar", desc: "Auto-capture warm leads" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-2xl bg-white p-4 border border-zinc-200/70 space-y-2">
                  <div className={`inline-flex h-8 w-8 items-center justify-center rounded-xl ${item.color}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="text-xs font-bold text-zinc-950">{item.title}</div>
                  <div className="text-[11px] text-zinc-500">{item.desc}</div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200/80 pt-5 text-xs text-zinc-500">
            <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-800">
              <UserCheck className="h-4 w-4 text-emerald-600" />
              Official Meta Graph API v21.0
            </span>
            <span>Zero per-contact viral fees</span>
          </div>
        </div>
      </div>
    </div>
  );
}
