import { useCallback, useEffect, useRef, useState } from "react";
import {
  cancelJobRequest,
  createYoutubeJob,
  deleteClipRequest,
  getJob,
  renameJob,
  retryJobRequest,
  uploadVideoJob,
} from "../services/jobService";

export default function useClipJob(token, initialJobId = null) {
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(Boolean(initialJobId));
  const [uploadProgress, setUploadProgress] = useState(null);
  const [error, setError] = useState("");
  const startingRef = useRef(false);

  const loadJob = useCallback(
    async (jobId) => {
      if (!token || !jobId) return null;
      setLoading(true);
      setError("");
      try {
        const data = await getJob(jobId, token);
        setJob(data);
        return data;
      } catch (err) {
        setError(err.message || "Could not load project.");
        setJob(null);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    if (initialJobId && token) {
      loadJob(initialJobId);
    } else if (!initialJobId) {
      setLoading(false);
    }
  }, [initialJobId, token, loadJob]);

  const startYoutube = async ({ url, clipCount, aspectRatio, language }) => {
    if (startingRef.current) return null;
    startingRef.current = true;
    setError("");
    setUploadProgress(null);

    try {
      const created = await createYoutubeJob({ url, clipCount, aspectRatio, language }, token);
      setJob(created);
      return created;
    } catch (err) {
      setError(err.message || "Could not start clipping job.");
      return null;
    } finally {
      startingRef.current = false;
    }
  };

  const startUpload = async ({ file, clipCount, aspectRatio, language }) => {
    if (startingRef.current) return null;
    startingRef.current = true;
    setError("");
    setUploadProgress(0);

    try {
      const created = await uploadVideoJob(
        {
          file,
          clipCount,
          aspectRatio,
          language,
          onProgress: (pct) => setUploadProgress(pct),
        },
        token
      );
      setUploadProgress(null);
      setJob(created);
      return created;
    } catch (err) {
      setUploadProgress(null);
      setError(err.message || "Could not upload video.");
      return null;
    } finally {
      startingRef.current = false;
    }
  };

  // Poll active jobs until terminal state
  useEffect(() => {
    if (!job?.id || !token) return;
    if (!["queued", "processing"].includes(job.status)) return;

    const jobId = job.id;
    let cancelled = false;
    let timer = null;
    let failures = 0;

    const scheduleNext = (delay) => {
      if (!cancelled) timer = setTimeout(poll, delay);
    };

    const poll = async () => {
      if (cancelled) return;
      try {
        const nextJob = await getJob(jobId, token);
        if (cancelled) return;
        failures = 0;
        setJob(nextJob);
        if (["queued", "processing"].includes(nextJob.status)) {
          scheduleNext(2500);
        }
      } catch (err) {
        if (cancelled) return;
        if (err.status === 404) {
          setJob((prev) =>
            prev?.id === jobId
              ? { ...prev, status: "error", error: "Project not found or expired." }
              : prev
          );
          return;
        }
        failures++;
        if (failures >= 6) {
          setJob((prev) =>
            prev?.id === jobId
              ? { ...prev, status: "error", error: "Lost connection to the server." }
              : prev
          );
          return;
        }
        scheduleNext(Math.min(2000 * Math.pow(1.6, failures - 1), 15000));
      }
    };

    scheduleNext(2000);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [job?.id, job?.status, token]);

  const cancel = async () => {
    if (!job?.id || !token) return;
    try {
      const updated = await cancelJobRequest(job.id, token);
      setJob(updated);
    } catch (err) {
      setError(err.message || "Could not cancel project.");
    }
  };

  const retry = async () => {
    if (!job?.id || !token) return;
    setError("");
    try {
      const updated = await retryJobRequest(job.id, token);
      setJob(updated);
    } catch (err) {
      setError(err.message || "Could not retry project.");
    }
  };

  const rename = async (newTitle) => {
    if (!job?.id || !token) return;
    const updated = await renameJob(job.id, newTitle, token);
    setJob(updated);
    return updated;
  };

  const removeClip = async (file) => {
    if (!job?.id || !token) return;
    const updated = await deleteClipRequest(job.id, file, token);
    setJob(updated);
    return updated;
  };

  const reset = () => {
    setError("");
    setUploadProgress(null);
    setJob(null);
  };

  return {
    job,
    setJob,
    loading,
    uploadProgress,
    error,
    setError,
    loadJob,
    startYoutube,
    startUpload,
    cancel,
    retry,
    rename,
    removeClip,
    reset,
  };
}
