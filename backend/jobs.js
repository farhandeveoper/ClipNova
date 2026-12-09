import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const BACKEND_DIR = path.dirname(fileURLToPath(import.meta.url));
export const JOBS_DIR = path.join(BACKEND_DIR, "jobs");
const INDEX_FILE = path.join(BACKEND_DIR, "data", "jobs.json");

const TTL_HOURS = Math.max(1, Number(process.env.JOB_TTL_HOURS) || 24 * 7);
const JOB_TTL_MS = TTL_HOURS * 3600 * 1000;
const MAX_CONCURRENT = Math.max(1, Number(process.env.MAX_CONCURRENT_JOBS) || 1);

export const jobs = new Map();
const controllers = new Map(); // jobId -> { cancel: () => void }
const queue = []; // { job, runner }
let runningCount = 0;
let dirty = false;
let saveTimer = null;

fs.mkdirSync(JOBS_DIR, { recursive: true });
fs.mkdirSync(path.dirname(INDEX_FILE), { recursive: true });

function writeIndexAtomic() {
  const payload = [...jobs.values()].map(serializeJob);
  const tempFile = `${INDEX_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(payload, null, 2), "utf8");
  fs.renameSync(tempFile, INDEX_FILE);
  dirty = false;
}

export function markJobsDirty() {
  dirty = true;
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    if (dirty) {
      try {
        writeIndexAtomic();
      } catch (err) {
        console.error("Failed to persist jobs index:", err);
      }
    }
  }, 400);
  saveTimer.unref();
}

export function flushJobs() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  if (dirty) {
    try {
      writeIndexAtomic();
    } catch (err) {
      console.error("Failed to flush jobs index:", err);
    }
  }
}

export function serializeJob(job) {
  return {
    id: job.id,
    userId: job.userId,
    sourceType: job.sourceType || "youtube",
    sourceUrl: job.sourceUrl || "",
    sourceLabel: job.sourceLabel || "ClipNova project",
    clipCount: Number(job.clipCount) || 5,
    aspectRatio: job.aspectRatio || "9:16",
    language: job.language || "auto",
    status: job.status,
    stage: job.stage || "Queued",
    progress: Number(job.progress) || 0,
    clips: Array.isArray(job.clips) ? job.clips : [],
    logs: Array.isArray(job.logs) ? job.logs.slice(-30) : [],
    error: job.error || null,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt || job.createdAt,
    completedAt: job.completedAt || null,
  };
}

export function updateJob(job, patch) {
  Object.assign(job, patch, { updatedAt: Date.now() });
  markJobsDirty();
}

export function appendJobLog(job, message) {
  if (!message) return;
  if (!Array.isArray(job.logs)) job.logs = [];
  const line = String(message).trim();
  if (!line) return;
  if (job.logs[job.logs.length - 1] !== line) {
    job.logs.push(line);
    if (job.logs.length > 30) {
      job.logs.splice(0, job.logs.length - 30);
    }
    job.updatedAt = Date.now();
    markJobsDirty();
  }
}

// Load saved jobs on startup
try {
  const saved = JSON.parse(fs.readFileSync(INDEX_FILE, "utf8"));
  if (Array.isArray(saved)) {
    for (const raw of saved) {
      if (!raw?.id) continue;
      if (raw.status === "queued" || raw.status === "processing") {
        raw.status = "error";
        raw.stage = "Interrupted";
        raw.error = "Server restarted before this job finished. You can retry it anytime.";
        raw.updatedAt = Date.now();
      }
      if (raw.status === "expired" || fs.existsSync(path.join(JOBS_DIR, raw.id))) {
        jobs.set(raw.id, raw);
      }
    }
  }
} catch {
  // First startup or empty index
}

function updateQueuePositions() {
  queue.forEach((entry, index) => {
    if (entry.job.status === "queued") {
      updateJob(entry.job, {
        stage: index === 0 ? "Waiting for worker" : `Queued (#${index + 1} in line)`,
      });
    }
  });
}

function pumpQueue() {
  while (runningCount < MAX_CONCURRENT && queue.length > 0) {
    const next = queue.shift();
    if (!next || next.job.status === "cancelled") {
      continue;
    }
    runningCount++;
    updateQueuePositions();

    const { job, runner } = next;
    Promise.resolve()
      .then(() => runner(job, (cancelFn) => controllers.set(job.id, { cancel: cancelFn })))
      .catch((error) => {
        console.error(`Job ${job.id} failed unexpectedly:`, error);
        if (job.status !== "cancelled") {
          updateJob(job, {
            status: "error",
            stage: "Failed",
            error: error?.message || "The job failed unexpectedly.",
          });
        }
      })
      .finally(() => {
        controllers.delete(job.id);
        runningCount = Math.max(0, runningCount - 1);
        pumpQueue();
      });
  }
}

export function enqueueJob(job, runner) {
  jobs.set(job.id, job);
  updateJob(job, {
    status: "queued",
    stage: runningCount >= MAX_CONCURRENT ? `Queued (#${queue.length + 1} in line)` : "Queued",
    progress: 0,
    error: null,
  });
  queue.push({ job, runner });
  pumpQueue();
  return job;
}

export function cancelJob(job) {
  if (!job) return false;
  if (!["queued", "processing"].includes(job.status)) return false;

  const qIdx = queue.findIndex((entry) => entry.job.id === job.id);
  if (qIdx >= 0) {
    queue.splice(qIdx, 1);
    updateQueuePositions();
  }

  updateJob(job, {
    status: "cancelled",
    stage: "Cancelled",
    error: "Cancelled by user.",
  });

  const ctrl = controllers.get(job.id);
  if (ctrl?.cancel) {
    try {
      ctrl.cancel();
    } catch (err) {
      console.error(`Error cancelling job ${job.id}:`, err);
    }
  }
  return true;
}

export function listJobsForUser(userId) {
  return [...jobs.values()]
    .filter((job) => job.userId === userId)
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    .map(serializeJob);
}

export function getJobForUser(jobId, userId) {
  const job = jobs.get(jobId);
  if (!job || job.userId !== userId) return null;
  return job;
}

export function getQueueStats() {
  return {
    running: runningCount,
    queued: queue.length,
    maxConcurrent: MAX_CONCURRENT,
    ttlHours: TTL_HOURS,
  };
}

// Expire old job media files cleanly while preserving history metadata
const cleanupInterval = setInterval(() => {
  const now = Date.now();
  for (const [id, job] of jobs) {
    if (job.status === "expired" || job.status === "queued" || job.status === "processing") {
      continue;
    }
    if (now - (job.createdAt || now) > JOB_TTL_MS) {
      fs.rmSync(path.join(JOBS_DIR, id), { recursive: true, force: true });
      updateJob(job, { status: "expired", stage: "Expired", clips: [] });
    }
  }
}, 30 * 60 * 1000);
cleanupInterval.unref();

process.on("SIGINT", () => {
  flushJobs();
  process.exit(0);
});
process.on("SIGTERM", () => {
  flushJobs();
  process.exit(0);
});
