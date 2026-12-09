import fs from "fs";
import path from "path";
import { spawn, spawnSync } from "child_process";
import { fileURLToPath } from "url";
import { JOBS_DIR, appendJobLog, updateJob } from "./jobs.js";

const BACKEND_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(BACKEND_DIR, "../AI-Youtube-Shorts-Generator");

function pythonCommand() {
  const candidates = [
    path.join(ROOT, ".venv", "Scripts", "python.exe"),
    path.join(ROOT, ".venv", "bin", "python"),
    path.join(ROOT, "venv", "Scripts", "python.exe"),
    path.join(ROOT, "venv", "bin", "python"),
    process.env.PYTHON_EXECUTABLE,
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return [candidate, []];
    }
  }
  return process.platform === "win32" ? ["py", []] : ["python3", []];
}

function findWinGetFfmpegBin() {
  if (process.platform !== "win32" || !process.env.LOCALAPPDATA) return null;
  const packagesRoot = path.join(process.env.LOCALAPPDATA, "Microsoft", "WinGet", "Packages");
  if (!fs.existsSync(packagesRoot)) return null;

  try {
    const pkgDirs = fs.readdirSync(packagesRoot).filter((name) => name.startsWith("Gyan.FFmpeg"));
    for (const pkgDir of pkgDirs) {
      const base = path.join(packagesRoot, pkgDir);
      const subDirs = fs.readdirSync(base, { withFileTypes: true }).filter((d) => d.isDirectory());
      for (const sub of subDirs) {
        const binDir = path.join(base, sub.name, "bin");
        if (fs.existsSync(path.join(binDir, "ffmpeg.exe"))) {
          return binDir;
        }
      }
    }
  } catch {
    return null;
  }
  return null;
}

function findFfmpegOnPath() {
  const cmd = process.platform === "win32" ? "where" : "which";
  const res = spawnSync(cmd, ["ffmpeg"], { encoding: "utf8", windowsHide: true });
  if (res.status === 0 && res.stdout) {
    const first = res.stdout.split(/\r?\n/).map((s) => s.trim()).find(Boolean);
    if (first && fs.existsSync(first)) {
      return path.dirname(first);
    }
  }
  return null;
}

function resolveFfmpegDir() {
  const exeName = process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg";
  const envLoc = process.env.FFMPEG_LOCATION?.trim();
  if (envLoc) {
    if (fs.existsSync(path.join(envLoc, exeName))) return envLoc;
    if (fs.existsSync(envLoc) && path.basename(envLoc).toLowerCase() === exeName) {
      return path.dirname(envLoc);
    }
  }
  return findFfmpegOnPath() || findWinGetFfmpegBin();
}

export function checkEnvironment() {
  const [python] = pythonCommand();
  const ffmpegDir = resolveFfmpegDir();
  const pythonCheck = spawnSync(python, ["--version"], { encoding: "utf8", windowsHide: true });
  return {
    pythonReady: pythonCheck.status === 0,
    pythonPath: python,
    pythonVersion: (pythonCheck.stdout || pythonCheck.stderr || "").trim() || null,
    ffmpegReady: Boolean(ffmpegDir),
    ffmpegDir: ffmpegDir || null,
    generatorPresent: fs.existsSync(path.join(ROOT, "main.py")),
  };
}

function formatSrtTime(seconds) {
  const safe = Math.max(0, Number(seconds) || 0);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const ms = Math.round((safe - Math.floor(safe)) * 1000);
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

function writeClipSrt(transcript, startTime, endTime, outPath) {
  const segments = Array.isArray(transcript?.segments) ? transcript.segments : [];
  if (!segments.length) return false;

  const lines = [];
  let index = 1;
  for (const seg of segments) {
    const s = Number(seg.start);
    const e = Number(seg.end);
    const text = String(seg.text || "").trim();
    if (!text || e <= startTime || s >= endTime) continue;

    const relStart = Math.max(0, s - startTime);
    const relEnd = Math.max(relStart + 0.2, Math.min(endTime, e) - startTime);
    lines.push(`${index}\n${formatSrtTime(relStart)} --> ${formatSrtTime(relEnd)}\n${text}\n`);
    index++;
  }

  if (!lines.length) return false;
  fs.writeFileSync(outPath, lines.join("\n"), "utf8");
  return true;
}

function killProcessTree(child) {
  if (!child || !child.pid) return;
  if (process.platform === "win32") {
    spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], { windowsHide: true });
  } else {
    try {
      child.kill("SIGTERM");
    } catch {
      // Ignore already exited
    }
  }
}

function parseProgressLine(job, line, clipCount) {
  if (!line) return;
  appendJobLog(job, line);

  if (/\[download\/local\]/i.test(line)) {
    updateJob(job, {
      stage: job.sourceType === "upload" ? "Preparing uploaded video" : "Downloading source video",
      progress: Math.max(job.progress || 0, 12),
    });
    return;
  }

  if (/\[transcribe\/local\]\s+reusing cached/i.test(line)) {
    updateJob(job, { stage: "Loaded cached transcript", progress: Math.max(job.progress || 0, 48) });
    return;
  }

  if (/\[transcribe\/local\]\s+faster-whisper/i.test(line)) {
    updateJob(job, { stage: "Transcribing speech with AI", progress: Math.max(job.progress || 0, 26) });
    return;
  }

  if (/\[transcribe\/local\]\s+\d+\s+segments/i.test(line)) {
    updateJob(job, { stage: "Transcript complete — scoring hooks", progress: Math.max(job.progress || 0, 52) });
    return;
  }

  const chunkMatch = line.match(/\[highlights\]\s+chunk\s+(\d+)\/(\d+)/i);
  if (chunkMatch) {
    const done = Number(chunkMatch[1]);
    const total = Math.max(1, Number(chunkMatch[2]));
    const pct = Math.round(58 + (done / total) * 18);
    updateJob(job, {
      stage: `Analyzing highlights (part ${done}/${total})`,
      progress: Math.max(job.progress || 0, pct),
    });
    return;
  }

  if (/\[highlights\]/i.test(line)) {
    updateJob(job, { stage: "Finding viral moments", progress: Math.max(job.progress || 0, 58) });
    return;
  }

  const clipMatch = line.match(/\[clip\/local\]\s+(\d+)\/(\d+)/i);
  if (clipMatch) {
    const current = Number(clipMatch[1]);
    const total = Math.max(1, Number(clipMatch[2]) || clipCount);
    const pct = Math.round(78 + (current / total) * 18);
    updateJob(job, {
      stage: `Rendering clip ${current} of ${total}`,
      progress: Math.max(job.progress || 0, Math.min(96, pct)),
    });
  }
}

function runGenerator(job, source, dir, registerCancel) {
  const [python, prefix] = pythonCommand();
  const ffmpegDir = resolveFfmpegDir();
  if (!ffmpegDir) {
    throw new Error(
      "FFmpeg executable not found. Install FFmpeg (winget install Gyan.FFmpeg) or set FFMPEG_LOCATION in backend/.env."
    );
  }

  const resultPath = path.join(dir, "result.json");
  const outputDir = path.join(dir, "generated");
  fs.mkdirSync(outputDir, { recursive: true });

  const env = {
    ...process.env,
    LOCAL_OUTPUT_DIR: outputDir,
    FFMPEG_LOCATION: ffmpegDir,
    PATH: `${ffmpegDir}${path.delimiter}${process.env.PATH || ""}`,
  };

  const count = Math.min(15, Math.max(1, Number(job.clipCount) || 5));
  const aspectRatio = ["9:16", "1:1", "4:5"].includes(job.aspectRatio) ? job.aspectRatio : "9:16";
  const args = [
    ...prefix,
    "main.py",
    source,
    "--mode",
    "local",
    "--num-clips",
    String(count),
    "--aspect-ratio",
    aspectRatio,
    "--output-json",
    resultPath,
  ];
  if (job.language && job.language !== "auto") {
    args.push("--language", String(job.language));
  }

  return new Promise((resolve, reject) => {
    const child = spawn(python, args, {
      cwd: ROOT,
      env,
      windowsHide: true,
    });

    let cancelled = false;
    registerCancel(() => {
      cancelled = true;
      killProcessTree(child);
    });

    let stderr = "";
    let stdoutBuffer = "";

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.stdout.on("data", (chunk) => {
      stdoutBuffer += chunk.toString();
      const parts = stdoutBuffer.split(/\r?\n/);
      stdoutBuffer = parts.pop() || "";
      for (const part of parts) {
        parseProgressLine(job, part.trim(), count);
      }
    });

    child.on("error", (error) => {
      reject(new Error(`Could not start the shorts generator (${python}): ${error.message}`));
    });

    child.on("close", (code) => {
      if (stdoutBuffer.trim()) {
        parseProgressLine(job, stdoutBuffer.trim(), count);
      }
      if (cancelled || job.status === "cancelled") {
        return reject(new Error("Cancelled by user."));
      }
      if (code !== 0) {
        const errMsg = stderr.trim().slice(-1200) || "Shorts generator failed. Check the server logs.";
        return reject(new Error(errMsg));
      }

      try {
        const result = JSON.parse(fs.readFileSync(resultPath, "utf8"));
        const transcript = result.transcript || null;
        const rawShorts = Array.isArray(result.shorts) ? result.shorts : [];

        const clips = [];
        rawShorts.forEach((clip) => {
          if (!clip?.clip_url || !fs.existsSync(clip.clip_url)) return;
          const idx = clips.length + 1;
          const file = `clip${idx}.mp4`;
          const destPath = path.join(dir, file);
          fs.copyFileSync(clip.clip_url, destPath);
          const stat = fs.statSync(destPath);

          const startTime = Number(clip.start_time) || 0;
          const endTime = Number(clip.end_time) || startTime;
          const srtName = `clip${idx}.srt`;
          const hasSrt = writeClipSrt(transcript, startTime, endTime, path.join(dir, srtName));

          clips.push({
            file,
            srtFile: hasSrt ? srtName : null,
            title: String(clip.title || clip.hook_sentence || `Short ${idx}`).trim(),
            hook: clip.hook_sentence ? String(clip.hook_sentence).trim() : null,
            reason: clip.virality_reason
              ? String(clip.virality_reason).trim()
              : clip.reason
                ? String(clip.reason).trim()
                : null,
            startTime: Math.round(startTime * 10) / 10,
            endTime: Math.round(endTime * 10) / 10,
            duration: Math.max(1, Math.round(endTime - startTime)),
            score: clip.score !== undefined ? Number(clip.score) : null,
            sizeBytes: stat.size,
          });
        });

        if (!clips.length) {
          const failures = rawShorts.map((c) => c?.error).filter(Boolean);
          return reject(
            new Error(
              failures.length
                ? `No clips rendered: ${failures.join("; ").slice(0, 900)}`
                : "The generator returned no usable clip files."
            )
          );
        }
        resolve(clips);
      } catch (error) {
        reject(new Error(`Could not read generated clips: ${error.message}`));
      }
    });
  });
}

export async function runPipeline(job, source, registerCancel = () => {}) {
  const dir = path.join(JOBS_DIR, job.id);
  try {
    fs.mkdirSync(dir, { recursive: true });
    updateJob(job, {
      status: "processing",
      stage: "Starting AI clipping engine",
      progress: 4,
      error: null,
    });
    appendJobLog(job, `Started processing ${job.sourceLabel || source}`);

    const clips = await runGenerator(job, source, dir, registerCancel);

    if (job.status === "cancelled") return;

    updateJob(job, {
      clips,
      status: "done",
      stage: "Completed",
      progress: 100,
      completedAt: Date.now(),
    });
    appendJobLog(job, `Completed: ${clips.length} clips ready`);

    fs.rmSync(path.join(dir, "generated"), { recursive: true, force: true });
    fs.rmSync(path.join(dir, "result.json"), { force: true });
    // Remove large uploaded source video after clips are safely generated
    if (job.sourceType === "upload" && source && fs.existsSync(source)) {
      fs.rmSync(source, { force: true });
    }
  } catch (error) {
    if (job.status !== "cancelled") {
      updateJob(job, {
        status: "error",
        stage: "Failed",
        error: error.message || "Unexpected pipeline error.",
      });
      appendJobLog(job, `Error: ${error.message}`);
    }
  }
}
