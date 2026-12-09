import { useState } from "react";
import { Link } from "react-router-dom";
import {
  clipDownloadUrl,
  clipStreamUrl,
  jobZipDownloadUrl,
} from "../services/jobService";
import "./Results.css";

function formatTimecode(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, "0")}`;
}

function formatBytes(bytes) {
  if (!bytes) return "";
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

function aspectClass(ratio) {
  if (ratio === "1:1") return "aspect-square";
  if (ratio === "4:5") return "aspect-[4/5]";
  return "aspect-[9/16]";
}

export default function Results({
  job,
  token,
  onRename,
  onDeleteClip,
  onReset,
}) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(job.sourceLabel || "");
  const [savingTitle, setSavingTitle] = useState(false);
  const [confirmClip, setConfirmClip] = useState(null);
  const [deletingClip, setDeletingClip] = useState(null);
  const [expandedClip, setExpandedClip] = useState(null);

  const clips = Array.isArray(job.clips) ? job.clips : [];

  const handleRenameSubmit = async (e) => {
    e.preventDefault();
    const trimmed = titleDraft.trim();
    if (trimmed.length < 2 || trimmed === job.sourceLabel) {
      setEditingTitle(false);
      return;
    }
    setSavingTitle(true);
    try {
      await onRename?.(trimmed);
      setEditingTitle(false);
    } finally {
      setSavingTitle(false);
    }
  };

  const handleDeleteClip = async (file) => {
    setDeletingClip(file);
    try {
      await onDeleteClip?.(file);
      setConfirmClip(null);
    } finally {
      setDeletingClip(null);
    }
  };

  return (
    <section className="max-w-[1140px] mx-auto px-6 pt-12 pb-16">
      {/* Header Bar */}
      <div className="bg-card border border-line-strong rounded-[24px] p-6 sm:p-7 mb-8 shadow-card">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-accent bg-accent/10 border border-accent/25 rounded-full px-3 py-0.5">
                {clips.length} {clips.length === 1 ? "clip" : "clips"} ready
              </span>
              <span className="text-xs text-muted border border-line rounded-full px-2.5 py-0.5">
                {job.aspectRatio || "9:16"}
              </span>
              <span className="text-xs text-muted">
                {job.sourceType === "upload" ? "Uploaded video" : "YouTube"}
              </span>
            </div>

            {editingTitle ? (
              <form onSubmit={handleRenameSubmit} className="flex items-center gap-2 flex-wrap">
                <input
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  minLength={2}
                  maxLength={120}
                  autoFocus
                  className="bg-bg border border-accent rounded-xl px-3.5 py-1.5 text-white text-lg font-display font-bold outline-none min-w-[240px] max-w-full"
                />
                <button
                  type="submit"
                  disabled={savingTitle}
                  className="bg-accent text-black font-bold rounded-full px-4 py-1.5 text-xs"
                >
                  {savingTitle ? "Saving…" : "Save"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingTitle(false);
                    setTitleDraft(job.sourceLabel || "");
                  }}
                  className="text-xs text-muted hover:text-white px-2 py-1.5"
                >
                  Cancel
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-2.5">
                <h1 className="font-display font-bold text-2xl sm:text-3xl text-white truncate">
                  {job.sourceLabel || "Generated Shorts"}
                </h1>
                {onRename && (
                  <button
                    type="button"
                    onClick={() => {
                      setTitleDraft(job.sourceLabel || "");
                      setEditingTitle(true);
                    }}
                    title="Rename project"
                    className="text-xs text-muted hover:text-white border border-line rounded-full px-2.5 py-1 shrink-0 transition-colors"
                  >
                    Rename
                  </button>
                )}
              </div>
            )}

            <p className="text-muted text-xs sm:text-sm mt-2">
              Files remain available in your workspace for 7 days. Stream directly or download individual clips & SRT subtitles.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            {clips.length > 0 && (
              <a
                href={jobZipDownloadUrl(job.id, token)}
                download
                className="bg-accent hover:bg-accent-dim text-black font-bold rounded-full px-6 py-2.5 text-sm transition-all shadow-glow"
              >
                Download all (ZIP)
              </a>
            )}
            <Link
              to="/dashboard"
              className="bg-surface hover:bg-line text-white border border-line-strong font-medium rounded-full px-5 py-2.5 text-sm transition-colors"
            >
              My projects
            </Link>
            <button
              type="button"
              onClick={onReset}
              className="bg-transparent hover:border-line-strong text-muted hover:text-white border border-line font-medium rounded-full px-5 py-2.5 text-sm transition-colors"
            >
              New project
            </button>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {!clips.length ? (
        <div className="bg-card border border-line rounded-[24px] p-12 text-center">
          <p className="text-white font-display font-semibold text-lg mb-2">
            No clips left in this project
          </p>
          <p className="text-muted text-sm mb-6">
            All clips were removed from this project. Start a new video to generate fresh shorts.
          </p>
          <button
            type="button"
            onClick={onReset}
            className="bg-accent hover:bg-accent-dim text-black font-bold rounded-full px-6 py-2.5 text-sm"
          >
            Create new clips
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {clips.map((clip, index) => {
            const isExpanded = expandedClip === clip.file;
            const isConfirming = confirmClip === clip.file;
            const isDeleting = deletingClip === clip.file;

            return (
              <article
                key={clip.file}
                className="flex flex-col bg-card border border-line hover:border-line-strong rounded-[20px] p-3.5 transition-all duration-200"
              >
                <div className="relative rounded-xl overflow-hidden bg-black">
                  <video
                    className={`clip-video ${aspectClass(job.aspectRatio)}`}
                    src={clipStreamUrl(job.id, clip.file, token)}
                    controls
                    preload="metadata"
                    playsInline
                  />
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 pointer-events-none">
                    <span className="bg-black/75 backdrop-blur-sm border border-white/15 text-white text-xs font-bold rounded-full px-2.5 py-0.5">
                      #{index + 1}
                    </span>
                    {clip.score !== null && clip.score !== undefined && (
                      <span className="bg-black/75 backdrop-blur-sm border border-accent/40 text-accent text-xs font-bold rounded-full px-2.5 py-0.5">
                        Score {clip.score}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex-1 flex flex-col pt-3 px-1">
                  <h3 className="font-display font-semibold text-sm sm:text-base text-white leading-snug line-clamp-2 min-h-[2.6rem]">
                    {clip.title || `Clip ${index + 1}`}
                  </h3>

                  <div className="flex items-center justify-between text-xs text-muted mt-2">
                    <span>
                      {clip.startTime !== undefined && clip.endTime !== undefined
                        ? `${formatTimecode(clip.startTime)} – ${formatTimecode(clip.endTime)} · `
                        : ""}
                      {clip.duration}s
                    </span>
                    {clip.sizeBytes ? <span>{formatBytes(clip.sizeBytes)}</span> : null}
                  </div>

                  {(clip.hook || clip.reason) && (
                    <div className="mt-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedClip(isExpanded ? null : clip.file)
                        }
                        className="text-xs text-accent hover:underline"
                      >
                        {isExpanded ? "Hide AI note" : "Why this moment?"}
                      </button>
                      {isExpanded && (
                        <div className="mt-2 rounded-xl bg-bg border border-line p-2.5 text-xs text-muted space-y-1.5">
                          {clip.hook && (
                            <p className="text-white/90">“{clip.hook}”</p>
                          )}
                          {clip.reason && <p>{clip.reason}</p>}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="mt-auto pt-4 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <a
                        href={clipDownloadUrl(job.id, clip.file, token)}
                        download={clip.file}
                        className="bg-accent hover:bg-accent-dim text-black font-bold rounded-full px-4 py-1.5 text-xs transition-colors"
                      >
                        MP4
                      </a>
                      {clip.srtFile && (
                        <a
                          href={clipDownloadUrl(job.id, clip.srtFile, token)}
                          download={clip.srtFile}
                          className="bg-surface hover:bg-line text-white border border-line-strong font-medium rounded-full px-3.5 py-1.5 text-xs transition-colors"
                        >
                          SRT
                        </a>
                      )}
                    </div>

                    {isConfirming ? (
                      <div className="flex items-center gap-1.5 text-xs">
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => handleDeleteClip(clip.file)}
                          className="text-danger font-bold hover:underline"
                        >
                          {isDeleting ? "…" : "Confirm"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClip(null)}
                          className="text-muted hover:text-white"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmClip(clip.file)}
                        className="text-xs text-muted hover:text-danger transition-colors"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
