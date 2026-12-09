import "./env.js";
import express from "express";
import cors from "cors";
import archiver from "archiver";
import path from "path";
import fs from "fs";
import { pipeline as streamPipeline } from "stream/promises";
import { Transform } from "stream";
import { randomUUID } from "crypto";
import { auth, createAccount, login, logout } from "./accounts.js";
import {
  JOBS_DIR,
  jobs,
  enqueueJob,
  cancelJob,
  listJobsForUser,
  getJobForUser,
  getQueueStats,
  serializeJob,
  updateJob,
  markJobsDirty,
} from "./jobs.js";
import { checkEnvironment, runPipeline } from "./pipeline.js";

const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization", "X-File-Name", "X-Clip-Count", "X-Aspect-Ratio", "X-Language"],
  })
);

app.use(express.json({ limit: "1mb" }));

const YOUTUBE_URL_RE = /^https?:\/\/(www\.|m\.)?(youtube\.com\/(watch\?.*v=|shorts\/|live\/)|youtu\.be\/)[\w-]{6,}/i;
const ALLOWED_VIDEO_EXTS = new Set([".mp4", ".mov", ".mkv", ".webm", ".avi", ".m4v"]);
const MAX_UPLOAD_BYTES = 3 * 1024 * 1024 * 1024;
const SAFE_CLIP_FILE_RE = /^clip\d+\.(mp4|srt)$/i;

function extractYoutubeId(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.includes("youtu.be")) {
      return parsed.pathname.slice(1).split("/")[0] || null;
    }
    const v = parsed.searchParams.get("v");
    if (v) return v;
    const match = parsed.pathname.match(/\/(shorts|live)\/([^/?#]+)/);
    return match ? match[2] : null;
  } catch {
    return null;
  }
}

async function resolveYoutubeTitle(url) {
  const videoId = extractYoutubeId(url);
  const fallback = videoId ? `YouTube (${videoId})` : "YouTube video";
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2200);
    const resp = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (!resp.ok) return fallback;
    const data = await resp.json();
    const title = String(data?.title || "").trim();
    return title ? title.slice(0, 120) : fallback;
  } catch {
    return fallback;
  }
}

function createJobRecord({ userId, sourceType, sourceUrl, sourceLabel, clipCount, aspectRatio, language, id = randomUUID() }) {
  return {
    id,
    userId,
    sourceType,
    sourceUrl,
    sourceLabel,
    clipCount: Math.min(15, Math.max(1, Number(clipCount) || 5)),
    aspectRatio: ["9:16", "1:1", "4:5"].includes(aspectRatio) ? aspectRatio : "9:16",
    language: language && typeof language === "string" ? language.trim().slice(0, 10) : "auto",
    status: "queued",
    stage: "Queued",
    progress: 0,
    clips: [],
    logs: [],
    error: null,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    completedAt: null,
  };
}

// ── Health ───────────────────────────────────────────────────────────────────
app.get("/api/health", (req, res) => {
  const env = checkEnvironment();
  res.json({
    ok: env.pythonReady && env.ffmpegReady && env.generatorPresent,
    environment: env,
    queue: getQueueStats(),
  });
});

// ── Auth ─────────────────────────────────────────────────────────────────────
app.post("/api/auth/signup", (req, res) => {
  try {
    const result = createAccount(req.body || {});
    if (result.error) {
      return res.status(400).json({ success: false, error: result.error });
    }
    return res.status(201).json({
      success: true,
      message: "Account created successfully.",
      token: result.token,
      user: result.user,
    });
  } catch (error) {
    console.error("Signup error:", error);
    return res.status(500).json({ success: false, error: "Unable to create your account." });
  }
});

app.post("/api/auth/login", (req, res) => {
  try {
    const result = login(req.body || {});
    if (result.error) {
      return res.status(401).json({ success: false, error: result.error });
    }
    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token: result.token,
      user: result.user,
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ success: false, error: "Unable to sign in." });
  }
});

app.post("/api/auth/logout", auth, (req, res) => {
  logout(req.token);
  return res.status(200).json({ success: true, message: "Signed out." });
});

app.get("/api/auth/me", auth, (req, res) => {
  return res.status(200).json({ success: true, user: req.user });
});

// ── Jobs & Clips ─────────────────────────────────────────────────────────────
app.get("/api/jobs", auth, (req, res) => {
  res.json(listJobsForUser(req.user.id));
});

app.post("/api/jobs", auth, async (req, res) => {
  const { url, clipCount = 5, aspectRatio = "9:16", language = "auto" } = req.body || {};
  const cleanUrl = String(url || "").trim();

  if (!YOUTUBE_URL_RE.test(cleanUrl)) {
    return res.status(400).json({
      success: false,
      error: "Please enter a valid YouTube video, Shorts, or Live URL.",
    });
  }

  const sourceLabel = await resolveYoutubeTitle(cleanUrl);
  const job = createJobRecord({
    userId: req.user.id,
    sourceType: "youtube",
    sourceUrl: cleanUrl,
    sourceLabel,
    clipCount,
    aspectRatio,
    language,
  });

  enqueueJob(job, (j, registerCancel) => runPipeline(j, cleanUrl, registerCancel));
  return res.status(201).json(serializeJob(job));
});

app.post("/api/jobs/upload", auth, async (req, res, next) => {
  let rawName;
  try {
    rawName = decodeURIComponent(req.get("x-file-name") || "video.mp4");
  } catch {
    return res.status(400).json({ success: false, error: "Invalid video filename." });
  }

  const baseName = path.basename(rawName);
  const ext = path.extname(baseName).toLowerCase();
  if (!ALLOWED_VIDEO_EXTS.has(ext)) {
    return res.status(400).json({
      success: false,
      error: "Choose an MP4, MOV, MKV, WebM, AVI, or M4V video.",
    });
  }

  if (Number(req.get("content-length")) > MAX_UPLOAD_BYTES) {
    return res.status(413).json({
      success: false,
      error: "Video is too large. Maximum upload size is 3 GB.",
    });
  }

  const id = randomUUID();
  const dir = path.join(JOBS_DIR, id);
  const filePath = path.join(dir, `uploaded${ext}`);
  fs.mkdirSync(dir, { recursive: true });

  let bytes = 0;
  const sizeGuard = new Transform({
    transform(chunk, _encoding, callback) {
      bytes += chunk.length;
      if (bytes > MAX_UPLOAD_BYTES) {
        return callback(new Error("Video is too large. Maximum upload size is 3 GB."));
      }
      callback(null, chunk);
    },
  });

  try {
    await streamPipeline(req, sizeGuard, fs.createWriteStream(filePath, { flags: "wx" }));
    if (!bytes) {
      throw new Error("The uploaded video file is empty.");
    }

    const job = createJobRecord({
      id,
      userId: req.user.id,
      sourceType: "upload",
      sourceUrl: "",
      sourceLabel: baseName.slice(0, 120),
      clipCount: req.get("x-clip-count") || 5,
      aspectRatio: req.get("x-aspect-ratio") || "9:16",
      language: req.get("x-language") || "auto",
    });
    job._uploadedFilePath = filePath;

    enqueueJob(job, (j, registerCancel) => runPipeline(j, filePath, registerCancel));
    return res.status(201).json(serializeJob(job));
  } catch (error) {
    fs.rmSync(dir, { recursive: true, force: true });
    if (!res.headersSent) {
      if (bytes > MAX_UPLOAD_BYTES) {
        return res.status(413).json({ success: false, error: "Video is too large. Maximum upload size is 3 GB." });
      }
      if (error.message === "The uploaded video file is empty.") {
        return res.status(400).json({ success: false, error: error.message });
      }
      next(error);
    }
  }
});

app.get("/api/jobs/:id", auth, (req, res) => {
  const job = getJobForUser(req.params.id, req.user.id);
  if (!job) {
    return res.status(404).json({ success: false, error: "Project not found or expired." });
  }
  return res.json(serializeJob(job));
});

app.patch("/api/jobs/:id", auth, (req, res) => {
  const job = getJobForUser(req.params.id, req.user.id);
  if (!job) {
    return res.status(404).json({ success: false, error: "Project not found." });
  }
  const title = String(req.body?.sourceLabel || "").trim().slice(0, 120);
  if (title.length < 2) {
    return res.status(400).json({ success: false, error: "Project title must be at least 2 characters." });
  }
  updateJob(job, { sourceLabel: title });
  return res.json(serializeJob(job));
});

app.post("/api/jobs/:id/cancel", auth, (req, res) => {
  const job = getJobForUser(req.params.id, req.user.id);
  if (!job) {
    return res.status(404).json({ success: false, error: "Project not found." });
  }
  if (!cancelJob(job)) {
    return res.status(409).json({ success: false, error: "Only queued or running projects can be cancelled." });
  }
  return res.json(serializeJob(job));
});

app.post("/api/jobs/:id/retry", auth, (req, res) => {
  const job = getJobForUser(req.params.id, req.user.id);
  if (!job) {
    return res.status(404).json({ success: false, error: "Project not found." });
  }
  if (!["error", "cancelled"].includes(job.status)) {
    return res.status(409).json({ success: false, error: "Only failed or cancelled projects can be retried." });
  }

  let source = job.sourceUrl;
  if (job.sourceType === "upload") {
    const dir = path.join(JOBS_DIR, job.id);
    const uploaded = fs.existsSync(dir)
      ? fs.readdirSync(dir).find((name) => name.startsWith("uploaded"))
      : null;
    if (!uploaded) {
      return res.status(400).json({
        success: false,
        error: "Original uploaded file is no longer available. Please upload the video again.",
      });
    }
    source = path.join(dir, uploaded);
  }

  if (!source) {
    return res.status(400).json({ success: false, error: "Missing video source for retry." });
  }

  updateJob(job, { clips: [], logs: [], error: null, progress: 0, completedAt: null });
  enqueueJob(job, (j, registerCancel) => runPipeline(j, source, registerCancel));
  return res.json(serializeJob(job));
});

app.delete("/api/jobs/:id", auth, (req, res) => {
  const job = getJobForUser(req.params.id, req.user.id);
  if (!job) {
    return res.status(404).json({ success: false, error: "Project not found." });
  }
  if (["queued", "processing"].includes(job.status)) {
    return res.status(409).json({
      success: false,
      error: "Cancel or wait for processing to finish before deleting this project.",
    });
  }

  fs.rmSync(path.join(JOBS_DIR, job.id), { recursive: true, force: true });
  jobs.delete(job.id);
  markJobsDirty();
  return res.sendStatus(204);
});

app.get("/api/jobs/:id/clips/:file", auth, (req, res) => {
  const job = getJobForUser(req.params.id, req.user.id);
  if (!job) return res.sendStatus(404);

  const fileName = path.basename(req.params.file);
  if (!SAFE_CLIP_FILE_RE.test(fileName)) return res.sendStatus(400);

  const filePath = path.join(JOBS_DIR, job.id, fileName);
  if (!fs.existsSync(filePath)) return res.sendStatus(404);

  if (req.query.dl === "1") {
    return res.download(filePath, fileName);
  }
  return res.sendFile(filePath);
});

app.delete("/api/jobs/:id/clips/:file", auth, (req, res) => {
  const job = getJobForUser(req.params.id, req.user.id);
  if (!job) {
    return res.status(404).json({ success: false, error: "Project not found." });
  }

  const fileName = path.basename(req.params.file);
  if (!/^clip\d+\.mp4$/i.test(fileName)) {
    return res.status(400).json({ success: false, error: "Invalid clip filename." });
  }

  const clipObj = (job.clips || []).find((c) => c.file === fileName);
  if (!clipObj) {
    return res.status(404).json({ success: false, error: "Clip not found." });
  }

  const dir = path.join(JOBS_DIR, job.id);
  fs.rmSync(path.join(dir, fileName), { force: true });
  if (clipObj.srtFile) {
    fs.rmSync(path.join(dir, path.basename(clipObj.srtFile)), { force: true });
  }

  updateJob(job, {
    clips: job.clips.filter((c) => c.file !== fileName),
  });

  return res.json(serializeJob(job));
});

app.get("/api/jobs/:id/zip", auth, (req, res) => {
  const job = getJobForUser(req.params.id, req.user.id);
  if (!job || job.status !== "done" || !job.clips?.length) {
    return res.sendStatus(404);
  }

  const safeTitle = (job.sourceLabel || "ClipNova-clips")
    .replace(/[^a-z0-9-_ ]/gi, "")
    .trim()
    .slice(0, 40) || "ClipNova-clips";

  res.attachment(`${safeTitle}.zip`);
  const zip = archiver("zip", { zlib: { level: 0 } });
  zip.on("error", (err) => {
    console.error("ZIP archive error:", err);
    if (!res.headersSent) res.sendStatus(500);
  });
  zip.pipe(res);

  const dir = path.join(JOBS_DIR, job.id);
  for (const clip of job.clips) {
    const mp4 = path.join(dir, path.basename(clip.file));
    if (fs.existsSync(mp4)) {
      zip.file(mp4, { name: clip.file });
    }
    if (clip.srtFile) {
      const srt = path.join(dir, path.basename(clip.srtFile));
      if (fs.existsSync(srt)) {
        zip.file(srt, { name: clip.srtFile });
      }
    }
  }
  zip.finalize();
});

// Unknown API routes
app.use("/api", (req, res) => {
  res.status(404).json({
    success: false,
    error: `API route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Error handler
app.use((err, _req, res, next) => {
  console.error("Backend error:", err);
  if (res.headersSent) return next(err);
  return res.status(err.status || 500).json({
    success: false,
    error: err.status === 400 ? "Invalid request body." : "Internal server error.",
  });
});

const PORT = Number(process.env.PORT) || 5000;
app.listen(PORT, () => {
  console.log(`ClipNova backend running on http://localhost:${PORT}`);
});
