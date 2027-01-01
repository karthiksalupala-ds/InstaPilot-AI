"use client";

import { useEffect, useState } from "react";
import { CalendarClock, Film, Play, Send, Sparkles, Trash2, Upload, Zap } from "lucide-react";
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
  cover_url?: string | null;
  caption: string;
  status: string;
  scheduled_at?: string | null;
  published_at?: string | null;
  ig_media_id?: string | null;
  error_message?: string | null;
  auto_dm_config?: {
    enabled?: boolean;
    keywords?: string[];
  };
  automation_rule_id?: string | null;
  created_at: string;
}

export default function ReelsStudioPage() {
  const [accounts, setAccounts] = useState<IgAccount[]>([]);
  const [accountId, setAccountId] = useState("");
  const [reels, setReels] = useState<ReelRow[]>([]);

  const [videoUrl, setVideoUrl] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [uploading, setUploading] = useState(false);

  const [topic, setTopic] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [hooks, setHooks] = useState<string[]>([]);
  const [caption, setCaption] = useState("");
  const [bestTimeLabel, setBestTimeLabel] = useState<string | null>(null);
  const [bestTimeIso, setBestTimeIso] = useState<string | null>(null);
  const [scheduledAt, setScheduledAt] = useState("");

  // 1-Step Publish & Auto-DM
  const [autoDmEnabled, setAutoDmEnabled] = useState(true);
  const [dmKeywords, setDmKeywords] = useState("LINK");
  const [commentReply, setCommentReply] = useState("Sent to your DM! Check your messages 👇");
  const [dmText, setDmText] = useState("Here is the link you asked for!");
  const [buttonTitle, setButtonTitle] = useState("Open Link");
  const [linkUrl, setLinkUrl] = useState("");

  const [submitting, setSubmitting] = useState(false);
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

  async function handleVideoUpload(file: File | undefined) {
    if (!file) return;
    const auth = getStoredAuth();
    if (!auth) return;
    setUploading(true);
    setError(null);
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
      const data = (await resp.json()) as { video_url?: string; detail?: string };
      if (!resp.ok || !data.video_url) {
        throw new Error(data.detail || "Video upload failed");
      }
      setVideoUrl(data.video_url);
      setStatusMsg("Video uploaded & ready for Instagram Reels!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleAiCompose() {
    const auth = getStoredAuth();
    if (!auth || !accountId || !topic.trim()) return;
    setAiLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{
        hooks: string[];
        caption: string;
        hashtags: string;
        best_time_label: string;
        best_scheduled_at: string;
      }>("/reels/ai-compose", {
        ...auth,
        method: "POST",
        body: JSON.stringify({
          instagram_account_id: accountId,
          topic,
          auto_dm_keyword: dmKeywords.split(",")[0]?.trim() || "LINK",
        }),
      });
      setHooks(res.hooks || []);
      setCaption(`${res.caption}\n\n${res.hashtags}`.trim());
      setBestTimeLabel(res.best_time_label);
      setBestTimeIso(res.best_scheduled_at);
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI Co-Director failed");
    } finally {
      setAiLoading(false);
    }
  }

  async function submitReel(publishNow: boolean) {
    const auth = getStoredAuth();
    if (!auth || !accountId || !videoUrl.trim()) {
      setError("Please upload a video or paste a public .mp4 URL first.");
      return;
    }
    setSubmitting(true);
    setError(null);
    setStatusMsg(null);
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
          cover_url: coverUrl.trim() || null,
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
      } else if (res.status === "published") {
        setStatusMsg(
          res.automation_rule_id
            ? "Reel published to Instagram & Auto-DM rule is LIVE!"
            : "Reel published to Instagram!"
        );
      } else {
        setStatusMsg("Reel scheduled! Auto-DM will bind automatically when it goes live.");
      }
      await loadReels();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save Reel");
    } finally {
      setSubmitting(false);
    }
  }

  async function publishExisting(id: string) {
    const auth = getStoredAuth();
    if (!auth) return;
    setError(null);
    setStatusMsg("Publishing Reel to Instagram (processing video)...");
    try {
      const res = await apiFetch<ReelRow>(`/reels/${id}/publish`, { ...auth, method: "POST" });
      if (res.status === "failed") {
        setError(res.error_message || "Publish failed");
      } else {
        setStatusMsg("Reel published to Instagram!");
      }
      await loadReels();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Publish failed");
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
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">Reels Studio &amp; Auto-DM</h1>
          <p className="text-sm text-zinc-500">
            Upload, generate viral hooks with AI, schedule at peak IST hours &amp; auto-bind Comment-to-DM in one step.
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
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {statusMsg}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left: Composer */}
        <div className="lg:col-span-7 space-y-4">
          {/* 1. Video Upload / URL */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <Film className="h-4 w-4 text-zinc-950" />
              <h2 className="text-sm font-bold text-zinc-950">1. Reel Video Source</h2>
            </div>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-zinc-200 bg-zinc-50 px-4 py-5 text-xs font-semibold text-zinc-600 hover:border-zinc-400 transition">
              <Upload className="h-4 w-4 text-zinc-950" />
              {uploading ? "Uploading MP4..." : "Click to upload .MP4 / .MOV (max 60 MB)"}
              <input
                type="file"
                accept="video/mp4,video/quicktime,.mp4,.mov"
                className="hidden"
                onChange={(e) => void handleVideoUpload(e.target.files?.[0])}
              />
            </label>
            <input
              type="url"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="Or paste a public HTTPS .mp4 URL..."
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
            />
            <input
              type="url"
              value={coverUrl}
              onChange={(e) => setCoverUrl(e.target.value)}
              placeholder="Optional Cover Image URL (https://...)"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
            />
          </div>

          {/* 2. AI Reel Co-Director */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-rose-500" />
                <h2 className="text-sm font-bold text-zinc-950">2. AI Reel Co-Director</h2>
              </div>
              {bestTimeLabel && (
                <button
                  type="button"
                  onClick={() => {
                    if (bestTimeIso) setScheduledAt(new Date(bestTimeIso).toISOString().slice(0, 16));
                  }}
                  className="rounded-full bg-zinc-100 px-3 py-1 text-[11px] font-semibold text-zinc-800 hover:bg-zinc-200"
                >
                  Use Peak Time: {bestTimeLabel}
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="What is this Reel about? (e.g. 3 AI presets for reels editing)"
                className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={handleAiCompose}
                disabled={aiLoading || !topic.trim()}
                className="rounded-full bg-zinc-950 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-40 shrink-0"
              >
                {aiLoading ? "Writing..." : "✨ Generate Hooks"}
              </button>
            </div>
            {hooks.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-zinc-500">Click a viral hook to prepend:</div>
                <div className="flex flex-wrap gap-1.5">
                  {hooks.map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setCaption((prev) => `${h}\n\n${prev}`.trim())}
                      className="rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-left text-[11px] font-medium text-zinc-800 hover:border-zinc-950"
                    >
                      “{h}”
                    </button>
                  ))}
                </div>
              </div>
            )}
            <textarea
              rows={4}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Write your Reel caption + hashtags..."
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs leading-relaxed"
            />
          </div>

          {/* 3. 1-Step Publish & Auto-DM */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-rose-500" />
                <div>
                  <h2 className="text-sm font-bold text-zinc-950">3. Auto-DM Commenters on Publish</h2>
                  <p className="text-[11px] text-zinc-500">
                    Automatically binds Comment-to-DM the second this Reel goes live.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAutoDmEnabled((v) => !v)}
                className={`rounded-full px-3.5 py-1 text-xs font-bold transition ${
                  autoDmEnabled ? "bg-zinc-950 text-white" : "bg-zinc-200 text-zinc-600"
                }`}
              >
                {autoDmEnabled ? "Enabled" : "Disabled"}
              </button>
            </div>
            {autoDmEnabled && (
              <div className="space-y-2.5 border-t border-zinc-100 pt-3">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={dmKeywords}
                    onChange={(e) => setDmKeywords(e.target.value)}
                    placeholder="Trigger keywords (e.g. LINK, PRESET)"
                    className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={commentReply}
                    onChange={(e) => setCommentReply(e.target.value)}
                    placeholder="Public comment reply"
                    className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
                  />
                </div>
                <input
                  type="text"
                  value={dmText}
                  onChange={(e) => setDmText(e.target.value)}
                  placeholder="DM message sent to commenter..."
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={buttonTitle}
                    onChange={(e) => setButtonTitle(e.target.value)}
                    placeholder="Button label (e.g. Get Preset)"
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

          {/* 4. Publish or Schedule */}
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
                disabled={submitting || !videoUrl.trim()}
                onClick={() => void submitReel(false)}
                className="rounded-full border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-50 disabled:opacity-40"
              >
                Schedule Reel
              </button>
              <button
                type="button"
                disabled={submitting || !videoUrl.trim()}
                onClick={() => void submitReel(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 px-5 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
                {submitting ? "Publishing..." : "Publish Now"}
              </button>
            </div>
          </div>
        </div>

        {/* Right: 9:16 Live Mobile Preview & Queue */}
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
                  <div>Upload an MP4 or paste a video URL to preview your Reel</div>
                </div>
              )}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-3.5 text-white">
                <div className="text-xs font-bold">@{activeUsername}</div>
                <div className="text-[11px] text-zinc-200 line-clamp-2 mt-0.5">
                  {caption || "Your Reel caption & CTA will appear here..."}
                </div>
              </div>
            </div>
          </div>

          {/* Queue */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-zinc-950">Reels Queue ({reels.length})</h3>
            {reels.length === 0 ? (
              <div className="text-xs text-zinc-400">No scheduled or published Reels yet.</div>
            ) : (
              <div className="space-y-2.5">
                {reels.map((r) => (
                  <div key={r.id} className="rounded-xl border border-zinc-100 bg-zinc-50 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-zinc-950 truncate">
                        {r.caption.slice(0, 48) || "Untitled Reel"}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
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
                    <div className="flex items-center justify-between text-[11px] text-zinc-500">
                      <span>
                        {r.automation_rule_id
                          ? "⚡ Auto-DM Active"
                          : r.auto_dm_config?.enabled
                            ? "⚡ Auto-DM Queued"
                            : "Standard Reel"}
                      </span>
                      <div className="flex items-center gap-2">
                        {r.status !== "published" && (
                          <button
                            type="button"
                            onClick={() => void publishExisting(r.id)}
                            className="rounded-full bg-zinc-950 px-2.5 py-0.5 text-[10px] font-semibold text-white hover:bg-zinc-800"
                          >
                            Publish Now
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
                    {r.error_message && (
                      <div className="text-[11px] text-rose-600">{r.error_message}</div>
                    )}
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
