import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const STAGES = [
  { key: "source", label: "Source", threshold: 5 },
  { key: "transcribe", label: "Transcribe", threshold: 25 },
  { key: "analyze", label: "Analyze", threshold: 55 },
  { key: "render", label: "Render", threshold: 78 },
];

function formatElapsed(ms) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${String(s).padStart(2, "0")}s` : `${s}s`;
}

export default function Processing({ job, onCancel, onRetry, onNew }) {
  const [showLogs, setShowLogs] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!["queued", "processing"].includes(job.status)) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [job.status]);

  if (job.status === "error" || job.status === "cancelled") {
    const isCancelled = job.status === "cancelled";
    return (
      <section className="max-w-[760px] mx-auto px-6 py-16">
        <div className="bg-card border border-line-strong rounded-[24px] p-8 sm:p-10 text-center shadow-card">
          <div className="w-12 h-12 rounded-full bg-danger/10 border border-danger/30 text-danger grid place-items-center mx-auto mb-5">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v5M12 16h.01" />
            </svg>
          </div>
          <p className="text-xs font-bold tracking-[0.14em] uppercase text-muted mb-2">
            {job.sourceLabel || "Project"}
          </p>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-white mb-3">
            {isCancelled ? "Project cancelled" : "Processing failed"}
          </h2>
          <p className="text-danger text-sm max-w-[520px] mx-auto mb-7 leading-relaxed">
            {job.error || "An unexpected error occurred while generating clips."}
          </p>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                await onRetry?.();
                setBusy(false);
              }}
              className="bg-accent hover:bg-accent-dim text-black font-bold rounded-full px-6 py-2.5 text-sm transition-colors disabled:opacity-50"
            >
              {busy ? "Retrying…" : "Retry project"}
            </button>
            <button
              type="button"
              onClick={onNew}
              className="bg-surface hover:bg-line text-white border border-line-strong font-medium rounded-full px-6 py-2.5 text-sm transition-colors"
            >
              Start new project
            </button>
            <Link
              to="/dashboard"
              className="text-sm text-muted hover:text-white px-4 py-2.5"
            >
              My projects
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (job.status === "expired") {
    return (
      <section className="max-w-[760px] mx-auto px-6 py-16">
        <div className="bg-card border border-line-strong rounded-[24px] p-8 sm:p-10 text-center shadow-card">
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-white mb-3">
            Clips expired
          </h2>
          <p className="text-muted text-sm max-w-[460px] mx-auto mb-7">
            Media files for this project were automatically cleaned up after the retention period.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={onNew}
              className="bg-accent hover:bg-accent-dim text-black font-bold rounded-full px-6 py-2.5 text-sm"
            >
              Create new clips
            </button>
            <Link
              to="/dashboard"
              className="bg-surface hover:bg-line text-white border border-line-strong rounded-full px-6 py-2.5 text-sm"
            >
              My projects
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const progress = Math.min(100, Math.max(0, Number(job.progress) || 0));

  return (
    <section className="max-w-[820px] mx-auto px-6 py-14 sm:py-20">
      <div className="bg-card border border-line-strong rounded-[24px] p-7 sm:p-10 shadow-card">
        <div className="flex items-start justify-between gap-4 flex-wrap mb-8">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent bg-accent/10 border border-accent/25 rounded-full px-3 py-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                {job.status === "queued" ? "In queue" : "Processing"}
              </span>
              <span className="text-xs text-muted border border-line rounded-full px-2.5 py-0.5">
                {job.clipCount || 5} clips · {job.aspectRatio || "9:16"}
              </span>
              <span className="text-xs text-muted">
                Elapsed {formatElapsed(now - (job.createdAt || now))}
              </span>
            </div>
            <h1 className="font-display font-bold text-xl sm:text-2xl text-white truncate">
              {job.sourceLabel || "ClipNova project"}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/dashboard"
              className="text-xs sm:text-sm text-muted hover:text-white border border-line hover:border-line-strong rounded-full px-4 py-2 transition-colors"
            >
              My projects
            </Link>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                await onCancel?.();
                setBusy(false);
              }}
              className="text-xs sm:text-sm text-danger hover:bg-danger/10 border border-danger/30 rounded-full px-4 py-2 transition-colors disabled:opacity-50"
            >
              {busy ? "Cancelling…" : "Cancel"}
            </button>
          </div>
        </div>

        {/* Center Status */}
        <div className="text-center py-4">
          <div className="spinner mx-auto mb-5" />
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-white mb-2">
            {job.stage || "Preparing pipeline"}
          </h2>
          <p className="text-sm text-muted mb-6">
            {progress}% complete · Runs safely in the background if you navigate to My projects.
          </p>

          <div className="h-2.5 rounded-full bg-surface border border-line max-w-[540px] mx-auto overflow-hidden">
            <div className="bar-fill" style={{ width: `${Math.max(3, progress)}%` }} />
          </div>
        </div>

        {/* 4-Stage Stepper */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-9 pt-7 border-t border-line">
          {STAGES.map((stage, idx) => {
            const nextThreshold = STAGES[idx + 1]?.threshold ?? 100;
            const isDone = progress >= nextThreshold;
            const isCurrent = !isDone && progress >= stage.threshold;
            return (
              <div
                key={stage.key}
                className={`rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                  isDone
                    ? "border-accent/40 bg-accent/5"
                    : isCurrent
                      ? "border-line-strong bg-surface"
                      : "border-line bg-bg/60 opacity-60"
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-muted font-medium">0{idx + 1}</span>
                  {isDone ? (
                    <span className="text-accent font-bold">Done</span>
                  ) : isCurrent ? (
                    <span className="text-white font-medium">Active</span>
                  ) : (
                    <span className="text-muted">Pending</span>
                  )}
                </div>
                <p className="text-sm font-medium text-white">{stage.label}</p>
              </div>
            );
          })}
        </div>

        {/* Collapsible Live Logs */}
        {Array.isArray(job.logs) && job.logs.length > 0 && (
          <div className="mt-6">
            <button
              type="button"
              onClick={() => setShowLogs((prev) => !prev)}
              className="text-xs text-muted hover:text-white flex items-center gap-1.5"
            >
              <span>{showLogs ? "Hide engine logs" : "Show engine logs"}</span>
              <span className="text-[11px] opacity-70">({job.logs.length})</span>
            </button>
            {showLogs && (
              <div className="mt-2.5 rounded-xl bg-bg border border-line p-3.5 max-h-44 overflow-y-auto font-mono text-xs text-muted space-y-1">
                {job.logs.map((line, i) => (
                  <div key={i} className="break-all">
                    {line}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
