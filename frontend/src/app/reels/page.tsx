"use client";

import { useEffect, useRef, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  Film,
  Loader2,
  Play,
  Send,
  Sparkles,
  Trash2,
  Upload,
  Zap,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { getActiveAccountId, onActiveAccountChange } from "@/lib/active-account";
import { getStoredAuth } from "@/lib/auth";

interface IgAccount {
  id: string;
  ig_username: string;
}

interface ReelRow {
  id: string;
  instagram_account_id: string;
  ig_username: string;
  video_url: string;
  caption: string;
  status: string;
  scheduled_at?: string | null;
  published_at?: string | null;
  error_message?: string | null;
  auto_dm_config?: {
    enabled?: boolean;
    keywords?: string[];
  };
  automation_rule_id?: string | null;
  dms_triggered?: number;
}

const DM_QUICK_PRESETS = [
  { label: "Send Link", kw: "LINK", reply: "Sent to your DM! 👇", dm: "Here is the link you asked for:", btn: "Open Link" },
  { label: "Send Price", kw: "PRICE", reply: "DMed you our pricing! ✨", dm: "Hey! Here are our latest pricing & packages:", btn: "View Pricing" },
  { label: "Send Preset", kw: "PRESET", reply: "Check your DMs! 🎬", dm: "Here is the preset pack you requested:", btn: "Download Preset" },
];

export default function ReelsStudioPage() {
  const [accounts, setAccounts] = useState<IgAccount[]>([]);
  const [accountId, setAccountId] = useState("");
  const [reels, setReels] = useState<ReelRow[]>([]);

  const [videoUrl, setVideoUrl] = useState("");
  const [uploadedFilename, setUploadedFilename] = useState<string | null>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [topic, setTopic] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [hooks, setHooks] = useState<string[]>([]);
  const [caption, setCaption] = useState("");
  const [viralScore, setViralScore] = useState<number | null>(null);
  const [viralTip, setViralTip] = useState<string | null>(null);
  const [bestTimeLabel, setBestTimeLabel] = useState<string | null>(null);
  const [bestTimeIso, setBestTimeIso] = useState<string | null>(null);
  const [scheduledAt, setScheduledAt] = useState("");

  // Optional 1-Step Auto-DM (collapsed by default)
  const [autoDmEnabled, setAutoDmEnabled] = useState(false);
  const [dmKeywords, setDmKeywords] = useState("LINK");
  const [commentReply, setCommentReply] = useState("Sent to your DM! 👇");
  const [dmText, setDmText] = useState("Here is the link you asked for:");
  const [buttonTitle, setButtonTitle] = useState("Open Link");
  const [linkUrl, setLinkUrl] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const submitLockRef = useRef(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadReels(accId = accountId) {
    const auth = getStoredAuth();
    if (!auth) return;
    const qs = accId ? `?account_id=${accId}` : "";
    const list = await apiFetch<ReelRow[]>(`/reels${qs}`, auth);
    setReels(list);
  }

  useEffect(() => {
    const auth = getStoredAuth();
    const initial = getActiveAccountId();
    setAccountId(initial);
    if (auth) {
      apiFetch<IgAccount[]>("/instagram/accounts", auth)
        .then((accs) => {
          setAccounts(accs);
          const chosen = accs.find((a) => a.id === initial)?.id || accs[0]?.id || "";
          setAccountId(chosen);
          void loadReels(chosen);
        })
        .catch(() => undefined);
    }
    return onActiveAccountChange((newId) => {
      setAccountId(newId);
      void loadReels(newId).catch(() => undefined);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function runAiCompose(filenameOverride?: string | null): Promise<boolean> {
    const auth = getStoredAuth();
    if (!auth || !accountId) return false;
    const fn = filenameOverride !== undefined ? filenameOverride : uploadedFilename;
    if (!fn && !topic.trim() && !caption.trim()) return false;
    setAiLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{
        hooks: string[];
        caption: string;
        hashtags: string;
        viral_score?: number;
        viral_tip?: string;
        best_time_label: string;
        best_scheduled_at: string;
      }>("/reels/ai-compose", {
        ...auth,
        method: "POST",
        body: JSON.stringify({
          instagram_account_id: accountId,
          topic: topic.trim() || caption.trim().slice(0, 300),
          filename: fn,
          auto_dm_keyword: autoDmEnabled ? dmKeywords.split(",")[0]?.trim() || "LINK" : null,
        }),
      });
      setHooks(res.hooks || []);
      setCaption(`${res.caption}\n\n${res.hashtags}`.trim());
      setViralScore(res.viral_score ?? null);
      setViralTip(res.viral_tip ?? null);
      setBestTimeLabel(res.best_time_label);
      setBestTimeIso(res.best_scheduled_at);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI caption failed");
      return false;
    } finally {
      setAiLoading(false);
    }
  }

  async function handleVideoUpload(file: File | undefined) {
    if (!file) return;
    const auth = getStoredAuth();
    if (!auth) return;
    setUploading(true);
    setError(null);
    setStatusMsg("Uploading video...");
    try {
      const form = new FormData();
      form.append("file", file);
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
      const resp = await fetch(`${apiBase}/reels/upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
          "X-Workspace-Id": auth.workspaceId,
        },
        body: form,
      });
      const data = (await resp.json()) as { video_url?: string; filename?: string; detail?: string };
      if (!resp.ok || !data.video_url) {
        throw new Error(data.detail || "Video upload failed");
      }
      setVideoUrl(data.video_url);
      setUploadedFilename(data.filename || null);
      setStatusMsg("Video uploaded! AI is watching it to write your caption & Viral Score...");
      const ok = await runAiCompose(data.filename || null);
      setStatusMsg(ok ? "Video uploaded & AI caption ready!" : "Video uploaded! Click 'Rewrite with AI' or write a caption.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function submitReel(publishNow: boolean) {
    if (submitLockRef.current) return;
    const auth = getStoredAuth();
    if (!auth || !accountId || !videoUrl.trim()) {
      setError("Please upload a video first.");
      return;
    }
    submitLockRef.current = true;
    setSubmitting(true);
    setError(null);
    setStatusMsg(
      publishNow
        ? "Publishing Reel to Instagram (Meta processes video in ~15–30s, please wait)..."
        : "Scheduling Reel..."
    );
    try {
      const scheduledIso = publishNow
        ? null
        : scheduledAt
          ? new Date(scheduledAt).toISOString()
          : bestTimeIso || new Date(Date.now() + 3600 * 1000).toISOString();

      const res = await apiFetch<ReelRow>("/reels", {
        ...auth,
        method: "POST",
        body: JSON.stringify({
          instagram_account_id: accountId,
          video_url: videoUrl.trim(),
          caption,
          publish_now: publishNow,
          scheduled_at: scheduledIso,
          auto_dm: {
            enabled: autoDmEnabled,
            keywords: dmKeywords.split(",").map((k) => k.trim()).filter(Boolean),
            comment_reply: commentReply,
            dm_text: dmText,
            button_title: buttonTitle.trim() || null,
            link_url: linkUrl.trim() || null,
          },
        }),
      });

      if (res.status === "failed") {
        setError(res.error_message || "Publishing failed");
        setStatusMsg(null);
      } else if (res.status === "published") {
        setStatusMsg(
          res.automation_rule_id
            ? "Reel published to Instagram & Auto-DM rule is LIVE!"
            : "Reel published to Instagram!"
        );
      } else {
        setStatusMsg("Reel scheduled! View it in the Reels Queue on the right.");
      }
      await loadReels();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save Reel");
      setStatusMsg(null);
    } finally {
      setSubmitting(false);
      submitLockRef.current = false;
    }
  }

  async function publishExisting(id: string) {
    if (publishingId) return;
    const auth = getStoredAuth();
    if (!auth) return;
    setPublishingId(id);
    setError(null);
    setStatusMsg("Publishing Reel to Instagram (~15–30s)...");
    try {
      const res = await apiFetch<ReelRow>(`/reels/${id}/publish`, { ...auth, method: "POST" });
      if (res.status === "failed") {
        setError(res.error_message || "Publish failed");
        setStatusMsg(null);
      } else {
        setStatusMsg("Reel published to Instagram!");
      }
      await loadReels();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Publish failed");
      setStatusMsg(null);
    } finally {
      setPublishingId(null);
    }
  }

  async function deleteReel(id: string) {
    const auth = getStoredAuth();
    if (!auth) return;
    await apiFetch(`/reels/${id}`, { ...auth, method: "DELETE" });
    await loadReels();
  }

  const activeUsername = accounts.find((a) => a.id === accountId)?.ig_username || "your_account";

  return (
    <div className="space-y-6 max-w-6xl pb-24">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">Reels Studio</h1>
          <p className="text-sm text-zinc-500">
            Upload your Reel — AI watches it, scores retention, writes the caption &amp; auto-binds Comment-to-DM.
          </p>
        </div>
        <select
          value={accountId}
          onChange={(e) => {
            setAccountId(e.target.value);
            void loadReels(e.target.value);
          }}
          className="rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-900"
        >
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              @{a.ig_username}
            </option>
          ))}
        </select>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {(uploading || submitting || publishingId) && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          <span>{statusMsg}</span>
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left: Zero-Friction Composer */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Film className="h-4 w-4 text-zinc-950" />
                <h2 className="text-sm font-bold text-zinc-950">1. Upload Reel</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowUrlInput((v) => !v)}
                className="text-[11px] font-semibold text-zinc-500 hover:text-zinc-900"
              >
                {showUrlInput ? "Hide URL input" : "Or paste MP4 link"}
              </button>
            </div>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-zinc-200 bg-zinc-50 px-4 py-6 text-xs font-semibold text-zinc-700 hover:border-zinc-400 transition">
              {uploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-zinc-950" />
                  <span>Uploading &amp; analyzing video...</span>
                </>
              ) : videoUrl ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Video ready! Click to replace (.MP4 / .MOV)</span>
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 text-zinc-950" />
                  <span>Drop or click to upload Reel (.MP4 / .MOV)</span>
                </>
              )}
              <input
                type="file"
                accept="video/mp4,video/quicktime,.mp4,.mov"
                className="hidden"
                disabled={uploading}
                onChange={(e) => void handleVideoUpload(e.target.files?.[0])}
              />
            </label>
            {showUrlInput && (
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => {
                  setVideoUrl(e.target.value);
                  setUploadedFilename(null);
                }}
                placeholder="Paste public HTTPS .mp4 URL..."
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
              />
            )}
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-rose-500" />
                <h2 className="text-sm font-bold text-zinc-950">2. AI Viral Score &amp; Caption</h2>
              </div>
              <div className="flex items-center gap-2">
                {bestTimeLabel && (
                  <button
                    type="button"
                    onClick={() => {
                      if (bestTimeIso) setScheduledAt(new Date(bestTimeIso).toISOString().slice(0, 16));
                    }}
                    className="rounded-full bg-zinc-100 px-3 py-1 text-[11px] font-semibold text-zinc-800 hover:bg-zinc-200"
                  >
                    Peak Time: {bestTimeLabel}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void runAiCompose()}
                  disabled={aiLoading || (!uploadedFilename && !topic.trim() && !caption.trim())}
                  className="inline-flex items-center gap-1 rounded-full bg-zinc-950 px-3.5 py-1 text-[11px] font-semibold text-white hover:bg-zinc-800 disabled:opacity-40"
                >
                  {aiLoading && <Loader2 className="h-3 w-3 animate-spin" />}
                  {aiLoading ? "Analyzing..." : "✨ Rewrite with AI"}
                </button>
              </div>
            </div>

            {viralScore !== null && (
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div className="text-xs text-zinc-700">
                  <span className="font-bold text-zinc-950">AI Retention Tip:</span> {viralTip}
                </div>
                <span className="shrink-0 rounded-full bg-zinc-950 px-2.5 py-1 text-[11px] font-bold text-white">
                  Viral Score: {viralScore}/10
                </span>
              </div>
            )}

            {hooks.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {hooks.map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setCaption((prev) => `${h}\n\n${prev}`.trim())}
                    className="rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-left text-[11px] font-medium text-zinc-800 hover:border-zinc-950"
                  >
                    + “{h}”
                  </button>
                ))}
              </div>
            )}

            <textarea
              rows={5}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder={
                aiLoading
                  ? "AI is watching your video and writing a viral caption..."
                  : "Upload a video and AI will auto-write your caption & hashtags here..."
              }
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-950"
            />
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Optional extra hint for AI (e.g. 'promote my editing preset')..."
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-700"
            />
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-rose-500" />
                <div>
                  <h2 className="text-sm font-bold text-zinc-950">3. Auto-DM Commenters (Optional)</h2>
                  <p className="text-[11px] text-zinc-500">
                    Automatically send a DM + link when someone comments a keyword on this Reel.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAutoDmEnabled((v) => !v)}
                className={`rounded-full px-3.5 py-1 text-xs font-bold transition ${
                  autoDmEnabled ? "bg-zinc-950 text-white" : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                }`}
              >
                {autoDmEnabled ? "ON" : "Enable"}
              </button>
            </div>
            {autoDmEnabled && (
              <div className="space-y-2.5 border-t border-zinc-100 pt-3">
                <div className="flex flex-wrap gap-1.5">
                  {DM_QUICK_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        setDmKeywords(p.kw);
                        setCommentReply(p.reply);
                        setDmText(p.dm);
                        setButtonTitle(p.btn);
                      }}
                      className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-950 hover:text-white transition"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={dmKeywords}
                    onChange={(e) => setDmKeywords(e.target.value)}
                    placeholder="Keyword (e.g. LINK)"
                    className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
                  />
                  <input
                    type="url"
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="https://your-link.com"
                    className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-zinc-500" />
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={submitting || uploading || !videoUrl.trim()}
                onClick={() => void submitReel(false)}
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-50 disabled:opacity-40"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Schedule
              </button>
              <button
                type="button"
                disabled={submitting || uploading || !videoUrl.trim()}
                onClick={() => void submitReel(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 px-5 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-40"
              >
                {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                {submitting ? "Publishing..." : "Publish Now"}
              </button>
            </div>
          </div>
        </div>

        {/* Right: 9:16 Live Preview & Visual Queue */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs flex flex-col items-center">
            <div className="w-full flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-zinc-950">Instagram Reel Preview</span>
              {autoDmEnabled && (
                <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[10px] font-bold text-zinc-800">
                  ⚡ Auto-DM: {dmKeywords || "LINK"}
                </span>
              )}
            </div>
            <div className="relative w-[240px] aspect-[9/16] rounded-[28px] bg-zinc-950 overflow-hidden border-4 border-zinc-900 shadow-lg flex items-center justify-center">
              {videoUrl ? (
                <video
                  src={videoUrl}
                  controls
                  playsInline
                  muted
                  loop
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="text-center px-6 text-zinc-500 text-xs space-y-2">
                  <Play className="h-8 w-8 mx-auto text-zinc-700" />
                  <div>Upload or click any queued Reel below to watch</div>
                </div>
              )}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-3.5 text-white">
                <div className="text-xs font-bold">@{activeUsername}</div>
                <div className="text-[11px] text-zinc-200 line-clamp-2 mt-0.5">
                  {caption || "Caption will appear here..."}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-zinc-950">Reels Queue &amp; Funnel ({reels.length})</h3>
            {reels.length === 0 ? (
              <div className="text-xs text-zinc-400">No scheduled or published Reels yet.</div>
            ) : (
              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {reels.map((r) => (
                  <div
                    key={r.id}
                    onClick={() => {
                      setVideoUrl(r.video_url);
                      setCaption(r.caption);
                    }}
                    className="cursor-pointer rounded-xl border border-zinc-100 bg-zinc-50 p-2.5 flex gap-3 items-center hover:border-zinc-300 transition"
                  >
                    <div className="relative h-16 w-10 shrink-0 rounded-lg bg-zinc-950 overflow-hidden">
                      <video src={r.video_url} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                      <Play className="h-3 w-3 text-white absolute inset-0 m-auto drop-shadow" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-zinc-950 truncate">
                          {r.caption.slice(0, 42) || "Untitled Reel"}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase shrink-0 ${
                            r.status === "published"
                              ? "bg-emerald-100 text-emerald-800"
                              : r.status === "failed"
                                ? "bg-rose-100 text-rose-700"
                                : "bg-zinc-200 text-zinc-800"
                          }`}
                        >
                          {r.status}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-zinc-500">
                        <span>
                          {r.automation_rule_id
                            ? `⚡ Auto-DM (${r.dms_triggered || 0} sent)`
                            : r.scheduled_at && r.status === "scheduled"
                              ? `Scheduled ${new Date(r.scheduled_at).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}`
                              : "Standard Reel"}
                        </span>
                        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                          {r.status !== "published" && (
                            <button
                              type="button"
                              disabled={publishingId === r.id}
                              onClick={() => void publishExisting(r.id)}
                              className="inline-flex items-center gap-1 rounded-full bg-zinc-950 px-2.5 py-0.5 text-[10px] font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
                            >
                              {publishingId === r.id && <Loader2 className="h-2.5 w-2.5 animate-spin" />}
                              {publishingId === r.id ? "Publishing..." : "Publish Now"}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void deleteReel(r.id)}
                            className="text-zinc-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      {r.error_message && <div className="text-[10px] text-rose-600 truncate">{r.error_message}</div>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
