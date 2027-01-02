"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck } from "lucide-react";
import { apiFetch, TokenPair } from "@/lib/api";
import { syncWorkspaceSession } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const passwordChecks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    number: /\d/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  };
  const strengthScore = Object.values(passwordChecks).filter(Boolean).length;
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;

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
        .then((me) => {
          const onboarded = localStorage.getItem(`pilotgram_onboarding_${me.id}`);
          router.push(onboarded ? "/" : "/onboarding");
        })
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
    if (mode === "register") {
      if (strengthScore < 3) {
        setError("Please use a stronger password (at least 8 characters with uppercase, number, or symbol).");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
      if (!acceptTerms) {
        setError("Please accept the Terms of Service and Privacy Policy to continue.");
        return;
      }
    }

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
      localStorage.setItem("pilotgram_remember_me", rememberMe ? "1" : "0");
      const me = await syncWorkspaceSession(tokens.access_token);
      const onboarded = localStorage.getItem(`pilotgram_onboarding_${me.id}`);
      router.push(mode === "register" || !onboarded ? "/onboarding" : "/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white text-zinc-950 grid lg:grid-cols-12">
      {/* Left Column: Soft Light-Gray Brand Panel (Manychat style) */}
      <div className="hidden lg:flex lg:col-span-5 bg-[#F5F5F7] flex-col justify-between px-12 xl:px-16 py-10">
        <Link href="/welcome" className="inline-flex items-center gap-2.5 w-fit">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.jpg" alt="PilotGram" className="h-7 w-7 rounded-lg object-cover" />
          <span className="text-lg font-extrabold tracking-tight text-zinc-950">PilotGram</span>
        </Link>

        <div className="my-auto max-w-xs space-y-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.jpg"
            alt="PilotGram Favicon"
            className="h-24 w-24 rounded-3xl object-cover shadow-md border border-black/5"
          />
          <div className="space-y-2">
            <h1 className="text-4xl font-extrabold tracking-tight text-zinc-900">
              {mode === "login"
                ? "Welcome back"
                : mode === "register"
                  ? "Get started free"
                  : "Reset password"}
            </h1>
            <p className="text-base text-zinc-500">
              {mode === "login"
                ? "Let's get you signed in"
                : mode === "register"
                  ? "Create your PilotGram workspace"
                  : "We'll send reset instructions to your email"}
            </p>
          </div>
        </div>

        <div className="text-xs text-zinc-400">
          Official Meta Graph API v21.0
        </div>
      </div>

      {/* Right Column: Pure White Clean Auth Form */}
      <div className="lg:col-span-7 flex flex-col justify-between bg-white px-6 py-8 sm:px-12">
        <div className="flex items-center justify-between lg:justify-end gap-4">
          <Link href="/welcome" className="inline-flex items-center gap-2 lg:hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.jpg" alt="PilotGram" className="h-7 w-7 rounded-lg object-cover" />
            <span className="text-base font-extrabold tracking-tight text-zinc-950">PilotGram</span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/welcome"
              className="text-xs font-medium text-zinc-500 hover:text-zinc-900 transition"
            >
              Home
            </Link>
            <button
              type="button"
              onClick={() => {
                setMode(mode === "register" ? "login" : "register");
                setError(null);
                setInfoMsg(null);
              }}
              className="rounded-full border border-[#0066FF] px-5 py-2 text-xs font-bold uppercase tracking-wide text-[#0066FF] hover:bg-[#0066FF]/5 transition"
            >
              {mode === "register" ? "Sign In" : "Get Started Free"}
            </button>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[360px] space-y-5 my-10">
          {/* Mobile-only Welcome heading */}
          <div className="lg:hidden flex flex-col items-center text-center space-y-3 pb-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.jpg"
              alt="PilotGram"
              className="h-16 w-16 rounded-2xl object-cover shadow-sm"
            />
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900">
                {mode === "login"
                  ? "Welcome back"
                  : mode === "register"
                    ? "Get started free"
                    : "Reset password"}
              </h1>
              <p className="text-sm text-zinc-500 mt-0.5">
                {mode === "login"
                  ? "Let's get you signed in"
                  : mode === "register"
                    ? "Create your PilotGram workspace"
                    : "We'll send reset instructions"}
              </p>
            </div>
          </div>

          {infoMsg && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              {infoMsg}
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "register" && (
              <>
                <div className="space-y-1">
                  <label htmlFor="fullName" className="block text-xs font-medium text-zinc-700">
                    Full name
                  </label>
                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Karthik S"
                    className="w-full h-11 rounded-lg border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-[#0066FF] focus:outline-none focus:ring-2 focus:ring-[#0066FF]/15"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="workspaceName" className="block text-xs font-medium text-zinc-700">
                    Brand / Workspace (optional)
                  </label>
                  <input
                    id="workspaceName"
                    name="workspaceName"
                    type="text"
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                    placeholder="e.g. Jarvis Studio"
                    className="w-full h-11 rounded-lg border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-[#0066FF] focus:outline-none focus:ring-2 focus:ring-[#0066FF]/15"
                  />
                </div>
              </>
            )}

            <div className="space-y-1">
              <label htmlFor="email" className="block text-xs font-medium text-zinc-700">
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
                className="w-full h-11 rounded-lg border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-[#0066FF] focus:outline-none focus:ring-2 focus:ring-[#0066FF]/15"
              />
            </div>

            {mode !== "forgot" && (
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label htmlFor="password" className="block text-xs font-medium text-zinc-700">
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
                      className="text-xs font-medium text-[#0066FF] hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 8 characters"
                    className="w-full h-11 rounded-lg border border-zinc-300 bg-white px-3.5 pr-10 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-[#0066FF] focus:outline-none focus:ring-2 focus:ring-[#0066FF]/15"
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

                {mode === "register" && password.length > 0 && (
                  <div className="pt-1.5 space-y-1.5">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4].map((level) => (
                        <div
                          key={level}
                          className={`h-1 flex-1 rounded-full transition-colors ${
                            strengthScore >= level
                              ? strengthScore <= 1
                                ? "bg-rose-500"
                                : strengthScore === 2
                                  ? "bg-amber-500"
                                  : strengthScore === 3
                                    ? "bg-sky-500"
                                    : "bg-emerald-500"
                              : "bg-zinc-200"
                          }`}
                        />
                      ))}
                      <span className="ml-1.5 text-[10px] font-semibold text-zinc-500">
                        {strengthScore <= 1 ? "Weak" : strengthScore === 2 ? "Fair" : strengthScore === 3 ? "Good" : "Strong"}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px]">
                      {[
                        { ok: passwordChecks.length, label: "8+ characters" },
                        { ok: passwordChecks.upper, label: "Uppercase (A-Z)" },
                        { ok: passwordChecks.number, label: "Number (0-9)" },
                        { ok: passwordChecks.symbol, label: "Symbol (!@#$)" },
                      ].map((rule) => (
                        <span
                          key={rule.label}
                          className={`inline-flex items-center gap-1 ${rule.ok ? "text-emerald-600 font-medium" : "text-zinc-400"}`}
                        >
                          <Check className="h-3 w-3" />
                          {rule.label}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {mode === "register" && (
              <>
                <div className="space-y-1">
                  <label htmlFor="confirmPassword" className="block text-xs font-medium text-zinc-700">
                    Confirm password
                  </label>
                  <div className="relative">
                    <input
                      id="confirmPassword"
                      name="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full h-11 rounded-lg border border-zinc-300 bg-white px-3.5 pr-10 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-[#0066FF] focus:outline-none focus:ring-2 focus:ring-[#0066FF]/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                      aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {confirmPassword.length > 0 && (
                    <p className={`text-[11px] font-medium ${passwordsMatch ? "text-emerald-600" : "text-rose-600"}`}>
                      {passwordsMatch ? "Passwords match" : "Passwords do not match"}
                    </p>
                  )}
                </div>

                <label className="flex items-start gap-2.5 pt-1 text-xs text-zinc-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptTerms}
                    onChange={(e) => setAcceptTerms(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-[#0066FF] focus:ring-[#0066FF]"
                  />
                  <span>
                    I agree to PilotGram&apos;s{" "}
                    <Link href="/terms" className="text-[#0066FF] hover:underline">Terms</Link>,{" "}
                    <Link href="/privacy" className="text-[#0066FF] hover:underline">Privacy Policy</Link>, and{" "}
                    <Link href="/data-deletion" className="text-[#0066FF] hover:underline">Data Deletion</Link>.
                  </span>
                </label>
              </>
            )}

            {mode === "login" && (
              <label className="flex items-center gap-2 text-xs text-zinc-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-300 text-[#0066FF] focus:ring-[#0066FF]"
                />
                <span>Keep me signed in for 30 days</span>
              </label>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-lg bg-[#0066FF] hover:bg-[#0055D4] text-sm font-semibold text-white flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : mode === "login" ? (
                <Lock className="h-4 w-4" />
              ) : (
                <Mail className="h-4 w-4" />
              )}
              <span>
                {loading
                  ? "Please wait..."
                  : mode === "login"
                    ? "Sign In"
                    : mode === "register"
                      ? "Create Account"
                      : "Send Reset Link"}
              </span>
            </button>
          </form>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-400">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>256-bit TLS encrypted · Official Meta OAuth</span>
          </div>

          {mode !== "forgot" && (
            <>
              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-zinc-200" />
                <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                  OR SIGN IN WITH
                </span>
                <div className="h-px flex-1 bg-zinc-200" />
              </div>

              <button
                type="button"
                disabled={googleLoading || loading}
                onClick={() => void handleGoogleLogin()}
                className="w-full h-11 rounded-lg border border-zinc-300 bg-white hover:bg-zinc-50 text-sm font-medium text-zinc-800 flex items-center justify-center gap-2.5 transition disabled:opacity-50"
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
                <span>Sign In With Google</span>
              </button>
            </>
          )}

          <div className="text-center text-xs text-zinc-500 pt-1">
            {mode === "login" ? (
              <>
                New to PilotGram?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("register");
                    setError(null);
                    setInfoMsg(null);
                  }}
                  className="font-semibold text-[#0066FF] hover:underline"
                >
                  Sign up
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
                className="font-semibold text-[#0066FF] hover:underline"
              >
                Already have an account? Sign in
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-[#0066FF]">
          <Link href="/terms" className="hover:underline">Terms of Service</Link>
          <Link href="/privacy" className="hover:underline">Privacy Policy</Link>
          <Link href="/data-deletion" className="hover:underline">Data Deletion</Link>
        </div>
      </div>
    </div>
  );
}
