import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  cancelJobRequest,
  deleteJobRequest,
  listJobs,
  retryJobRequest,
} from "../services/jobService";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "done", label: "Ready" },
  { key: "active", label: "Running" },
  { key: "error", label: "Failed" },
];

function StatusBadge({ job }) {
  if (job.status === "done") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent bg-accent/10 border border-accent/25 rounded-full px-2.5 py-0.5">
        Ready · {job.clips?.length || 0} clips
      </span>
    );
  }
  if (job.status === "queued" || job.status === "processing") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white bg-surface border border-line-strong rounded-full px-2.5 py-0.5">
        <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
        {job.stage || "Processing"} · {job.progress || 0}%
      </span>
    );
  }
  if (job.status === "expired") {
    return (
      <span className="inline-flex items-center text-xs font-medium text-muted bg-surface border border-line rounded-full px-2.5 py-0.5">
        Expired
      </span>
    );
  }
  if (job.status === "cancelled") {
    return (
      <span className="inline-flex items-center text-xs font-medium text-muted bg-surface border border-line rounded-full px-2.5 py-0.5">
        Cancelled
      </span>
    );
  }
  return (
    <span className="inline-flex items-center text-xs font-medium text-danger bg-danger/10 border border-danger/30 rounded-full px-2.5 py-0.5">
      Failed
    </span>
  );
}

export default function Dashboard({ token, onJobsCountChange }) {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const navigate = useNavigate();

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const data = await listJobs(token);
        setJobs(data);
        setError("");
        const running = data.filter((j) =>
          ["queued", "processing"].includes(j.status)
        ).length;
        onJobsCountChange?.(running);
      } catch (err) {
        setError(err.message || "Could not load your projects.");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [token, onJobsCountChange]
  );

  useEffect(() => {
    load(false);
  }, [load]);

  const hasActive = useMemo(
    () => jobs.some((j) => ["queued", "processing"].includes(j.status)),
    [jobs]
  );

  useEffect(() => {
    if (!hasActive) return;
    const timer = setInterval(() => load(true), 3500);
    return () => clearInterval(timer);
  }, [hasActive, load]);

  const stats = useMemo(() => {
    const active = jobs.filter((j) =>
      ["queued", "processing"].includes(j.status)
    ).length;
    const totalClips = jobs.reduce(
      (sum, j) => sum + (Array.isArray(j.clips) ? j.clips.length : 0),
      0
    );
    return { total: jobs.length, active, totalClips };
  }, [jobs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return jobs.filter((job) => {
      if (filter === "done" && job.status !== "done") return false;
      if (
        filter === "active" &&
        !["queued", "processing"].includes(job.status)
      )
        return false;
      if (
        filter === "error" &&
        !["error", "cancelled"].includes(job.status)
      )
        return false;
      if (!q) return true;
      return (
        (job.sourceLabel || "").toLowerCase().includes(q) ||
        (job.sourceUrl || "").toLowerCase().includes(q)
      );
    });
  }, [jobs, query, filter]);

  const handleCancel = async (id) => {
    setBusyId(id);
    try {
      await cancelJobRequest(id, token);
      await load(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleRetry = async (id) => {
    setBusyId(id);
    try {
      const updated = await retryJobRequest(id, token);
      navigate(`/projects/${updated.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id) => {
    setBusyId(id);
    try {
      await deleteJobRequest(id, token);
      setConfirmDeleteId(null);
      await load(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="max-w-[1140px] mx-auto px-6 py-12 min-h-[70vh]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-accent font-bold text-xs tracking-[0.14em] uppercase mb-2">
            Workspace
          </p>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-white">
            My projects
          </h1>
        </div>
        <Link
          to="/"
          className="inline-flex items-center justify-center bg-accent hover:bg-accent-dim text-black font-bold rounded-full px-6 py-2.5 text-sm transition-all shadow-glow"
        >
          + Create new clips
        </Link>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4 mb-7">
        <div className="bg-card border border-line rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-muted">Total projects</p>
          <p className="font-display font-bold text-2xl sm:text-3xl text-white mt-1">
            {stats.total}
          </p>
        </div>
        <div className="bg-card border border-line rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-muted">In progress</p>
          <p className="font-display font-bold text-2xl sm:text-3xl text-accent mt-1">
            {stats.active}
          </p>
        </div>
        <div className="bg-card border border-line rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-muted">Ready clips</p>
          <p className="font-display font-bold text-2xl sm:text-3xl text-white mt-1">
            {stats.totalClips}
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-1.5 flex-wrap">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium border transition-colors ${
                filter === f.key
                  ? "bg-surface text-white border-line-strong"
                  : "bg-transparent text-muted border-line hover:text-white"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search projects…"
          className="bg-card border border-line focus:border-accent rounded-full px-4 py-2 text-sm text-white placeholder:text-muted/60 outline-none sm:w-64 transition-colors"
        />
      </div>

      {error && (
        <div className="mb-5 rounded-xl bg-danger/10 border border-danger/30 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-card border border-line rounded-[24px] p-14 text-center">
          <div className="spinner mx-auto mb-4" />
          <p className="text-sm text-muted">Loading your projects…</p>
        </div>
      ) : !filtered.length ? (
        <div className="bg-card border border-line rounded-[24px] p-12 text-center">
          <p className="font-display font-semibold text-lg text-white mb-2">
            {jobs.length ? "No matching projects" : "No projects yet"}
          </p>
          <p className="text-muted text-sm mb-6">
            {jobs.length
              ? "Try clearing your search or switching status filters."
              : "Paste a YouTube link or upload a video to generate your first batch of shorts."}
          </p>
          {!jobs.length && (
            <Link
              to="/"
              className="inline-block bg-accent hover:bg-accent-dim text-black font-bold rounded-full px-6 py-2.5 text-sm"
            >
              Start first project
            </Link>
          )}
        </div>
      ) : (
        <div className="grid gap-3.5">
          {filtered.map((job) => {
            const isRunning = ["queued", "processing"].includes(job.status);
            const isFailed = ["error", "cancelled"].includes(job.status);
            const isConfirming = confirmDeleteId === job.id;
            const isBusy = busyId === job.id;

            return (
              <article
                key={job.id}
                className="bg-card border border-line hover:border-line-strong rounded-[20px] p-5 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5 flex-wrap mb-1.5">
                      <StatusBadge job={job} />
                      <span className="text-xs text-muted border border-line rounded-full px-2.5 py-0.5">
                        {job.sourceType === "upload" ? "Upload" : "YouTube"} ·{" "}
                        {job.aspectRatio || "9:16"}
                      </span>
                    </div>

                    <Link
                      to={`/projects/${job.id}`}
                      className="block font-display font-semibold text-base sm:text-lg text-white hover:text-accent truncate transition-colors"
                    >
                      {job.sourceLabel || "ClipNova project"}
                    </Link>

                    <p className="text-xs text-muted mt-1">
                      Created {new Date(job.createdAt).toLocaleString()}
                      {job.error && isFailed ? ` · ${job.error.slice(0, 90)}` : ""}
                    </p>

                    {isRunning && (
                      <div className="mt-3 h-1.5 rounded-full bg-surface max-w-md overflow-hidden">
                        <div
                          className="bar-fill"
                          style={{ width: `${Math.max(4, job.progress || 0)}%` }}
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                    {job.status !== "expired" && (
                      <Link
                        to={`/projects/${job.id}`}
                        className="bg-surface hover:bg-line text-white border border-line-strong rounded-full px-4 py-1.5 text-xs sm:text-sm font-medium transition-colors"
                      >
                        {job.status === "done" ? "View clips" : "Open"}
                      </Link>
                    )}

                    {isRunning && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleCancel(job.id)}
                        className="text-xs sm:text-sm text-danger hover:bg-danger/10 border border-danger/30 rounded-full px-4 py-1.5 transition-colors disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    )}

                    {isFailed && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleRetry(job.id)}
                        className="text-xs sm:text-sm text-accent hover:bg-accent/10 border border-accent/30 rounded-full px-4 py-1.5 transition-colors disabled:opacity-50"
                      >
                        Retry
                      </button>
                    )}

                    {!isRunning &&
                      (isConfirming ? (
                        <div className="flex items-center gap-2 text-xs">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(job.id)}
                            className="text-danger font-bold hover:underline"
                          >
                            {isBusy ? "Deleting…" : "Confirm delete"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-muted hover:text-white"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(job.id)}
                          className="text-xs sm:text-sm text-muted hover:text-danger px-2 py-1.5 transition-colors"
                        >
                          Delete
                        </button>
                      ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
