import { useRef, useState } from "react";
import "./Hero.css";

const ASPECT_OPTIONS = [
  { value: "9:16", label: "9:16 Vertical" },
  { value: "4:5", label: "4:5 Portrait" },
  { value: "1:1", label: "1:1 Square" },
];

const LANGUAGE_OPTIONS = [
  { value: "auto", label: "Auto language" },
  { value: "en", label: "English" },
  { value: "hi", label: "Hindi" },
];

function formatBytes(bytes) {
  if (!bytes) return "0 MB";
  const mb = bytes / (1024 * 1024);
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
  return `${mb.toFixed(1)} MB`;
}

export default function Hero({
  onSubmitYoutube,
  onSubmitUpload,
  uploadProgress,
  error,
  health,
}) {
  const [sourceMode, setSourceMode] = useState("youtube");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [clipCount, setClipCount] = useState(5);
  const [aspectRatio, setAspectRatio] = useState("9:16");
  const [language, setLanguage] = useState("auto");
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  const isUploading = uploadProgress !== null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || isUploading) return;

    setSubmitting(true);
    try {
      if (sourceMode === "youtube") {
        await onSubmitYoutube({ url: url.trim(), clipCount, aspectRatio, language });
      } else if (file) {
        await onSubmitUpload({ file, clipCount, aspectRatio, language });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleFilePick = (picked) => {
    if (!picked) return;
    setFile(picked);
  };

  const envWarning =
    health && !health.ok
      ? "Local FFmpeg or Python generator is not fully configured on the server."
      : "";

  return (
    <section id="top" className="ambient-hero hero-anim">
      <div className="max-w-[1140px] mx-auto px-6 pt-20 pb-16 sm:pt-28 sm:pb-20 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-card px-4 py-1.5 text-xs font-medium text-muted mb-7">
          <span className="w-2 h-2 rounded-full bg-accent" />
          <span>AI Highlight Detection · Whisper Transcription · Vertical Export</span>
        </div>

        <h1
          className="font-display font-extrabold leading-[1.03] max-w-[880px] mx-auto mb-5 text-white"
          style={{ fontSize: "clamp(2.5rem, 6.5vw, 4.9rem)" }}
        >
          Turn long videos into{" "}
          <span className="hero-highlight">viral shorts</span>
        </h1>

        <p className="text-muted text-base sm:text-lg max-w-[600px] mx-auto mb-10">
          Paste a YouTube link or upload a video file. ClipNova transcribes your
          audio, ranks the strongest hooks, and exports clean vertical clips with
          ready-to-use captions.
        </p>

        {/* Studio Input Card */}
        <div className="max-w-[760px] mx-auto bg-card border border-line-strong rounded-[24px] p-4 sm:p-5 shadow-card text-left">
          {/* Source Tabs */}
          <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
            <div className="inline-flex p-1 rounded-xl bg-bg border border-line">
              <button
                type="button"
                onClick={() => setSourceMode("youtube")}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  sourceMode === "youtube"
                    ? "bg-surface text-white"
                    : "text-muted hover:text-white"
                }`}
              >
                YouTube Link
              </button>
              <button
                type="button"
                onClick={() => setSourceMode("upload")}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  sourceMode === "upload"
                    ? "bg-surface text-white"
                    : "text-muted hover:text-white"
                }`}
              >
                Upload Video
              </button>
            </div>
            <span className="text-xs text-muted">
              Supports long podcasts, interviews & tutorials
            </span>
          </div>

          <form onSubmit={handleSubmit} className="grid gap-4">
            {sourceMode === "youtube" ? (
              <div className="flex items-center bg-bg border border-line focus-within:border-accent rounded-2xl px-4 transition-colors">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="text-muted shrink-0 mr-3"
                >
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                </svg>
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  required
                  className="w-full bg-transparent py-3.5 text-white placeholder:text-muted/60 outline-none text-sm sm:text-base"
                />
                {url && (
                  <button
                    type="button"
                    onClick={() => setUrl("")}
                    aria-label="Clear URL"
                    className="text-xs text-muted hover:text-white ml-2 px-2 py-1"
                  >
                    Clear
                  </button>
                )}
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  handleFilePick(e.dataTransfer.files?.[0]);
                }}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`cursor-pointer rounded-2xl border border-dashed p-5 text-center transition-colors ${
                  dragOver
                    ? "border-accent bg-accent/5"
                    : "border-line-strong bg-bg hover:border-muted"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".mp4,.mov,.mkv,.webm,.avi,.m4v,video/*"
                  className="hidden"
                  onChange={(e) => handleFilePick(e.target.files?.[0])}
                />
                {file ? (
                  <div className="flex items-center justify-between gap-3 text-left">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">
                        {file.name}
                      </p>
                      <p className="text-xs text-muted mt-0.5">
                        {formatBytes(file.size)} · Ready to upload
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFile(null);
                      }}
                      className="text-xs text-danger hover:underline shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm font-medium text-white">
                      Drop a video file here, or <span className="text-accent">browse</span>
                    </p>
                    <p className="text-xs text-muted mt-1">
                      MP4, MOV, MKV, WebM, AVI, or M4V up to 3 GB
                    </p>
                  </div>
                )}
              </div>
            )}

            {isUploading && (
              <div className="rounded-xl bg-bg border border-line p-3">
                <div className="flex justify-between text-xs text-muted mb-1.5">
                  <span>Uploading video to ClipNova…</span>
                  <span className="text-white font-medium">{uploadProgress}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-surface overflow-hidden">
                  <div className="bar-fill" style={{ width: `${uploadProgress}%` }} />
                </div>
              </div>
            )}

            {/* Studio Options & Submit */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center sm:gap-2">
                <select
                  value={clipCount}
                  onChange={(e) => setClipCount(Number(e.target.value))}
                  aria-label="Number of clips"
                  className="studio-select"
                >
                  {[3, 5, 10, 15].map((n) => (
                    <option key={n} value={n}>
                      {n} clips
                    </option>
                  ))}
                </select>

                <select
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value)}
                  aria-label="Aspect ratio"
                  className="studio-select"
                >
                  {ASPECT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  aria-label="Speech language"
                  className="studio-select"
                >
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={
                  submitting ||
                  isUploading ||
                  (sourceMode === "upload" && !file)
                }
                className="bg-accent hover:bg-accent-dim text-black font-bold rounded-full px-7 py-3 text-sm transition-all shadow-glow disabled:opacity-50 disabled:shadow-none cursor-pointer"
              >
                {isUploading
                  ? `Uploading (${uploadProgress}%)…`
                  : submitting
                    ? "Starting…"
                    : "Generate clips"}
              </button>
            </div>
          </form>

          {error && (
            <div className="mt-4 rounded-xl bg-danger/10 border border-danger/30 px-4 py-2.5 text-sm text-danger">
              {error}
            </div>
          )}

          {envWarning && (
            <div className="mt-4 rounded-xl bg-surface border border-line-strong px-4 py-2.5 text-xs text-muted">
              {envWarning}
            </div>
          )}
        </div>

        <ul className="flex gap-2.5 justify-center flex-wrap list-none p-0 mt-7">
          {[
            "Up to 10-hour videos",
            "SRT captions included",
            "9:16, 4:5 & 1:1 formats",
            "One-click ZIP export",
          ].map((item) => (
            <li
              key={item}
              className="border border-line bg-card/60 rounded-full px-4 py-1.5 text-muted text-xs sm:text-sm"
            >
              {item}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
