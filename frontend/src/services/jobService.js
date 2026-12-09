import { API, apiRequest, buildAuthQueryUrl, getStoredToken } from "../api";

export const getHealth = () => apiRequest("/health");

export const listJobs = (token) => apiRequest("/jobs", { token });

export const getJob = (id, token) => apiRequest(`/jobs/${id}`, { token });

export const createYoutubeJob = ({ url, clipCount, aspectRatio, language }, token) =>
  apiRequest("/jobs", {
    method: "POST",
    token,
    body: JSON.stringify({ url, clipCount, aspectRatio, language }),
  });

export const uploadVideoJob = (
  { file, clipCount, aspectRatio, language, onProgress },
  token = getStoredToken()
) =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API}/jobs/upload`);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.setRequestHeader("X-File-Name", encodeURIComponent(file.name));
    xhr.setRequestHeader("X-Clip-Count", String(clipCount || 5));
    xhr.setRequestHeader("X-Aspect-Ratio", String(aspectRatio || "9:16"));
    xhr.setRequestHeader("X-Language", String(language || "auto"));

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === "function") {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText || "{}");
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data);
        } else {
          reject(new Error(data.error || `Upload failed (${xhr.status})`));
        }
      } catch {
        reject(new Error(`Upload failed (${xhr.status})`));
      }
    };

    xhr.onerror = () => reject(new Error("Network error while uploading video."));
    xhr.onabort = () => reject(new Error("Upload cancelled."));
    xhr.send(file);
  });

export const renameJob = (id, sourceLabel, token) =>
  apiRequest(`/jobs/${id}`, {
    method: "PATCH",
    token,
    body: JSON.stringify({ sourceLabel }),
  });

export const cancelJobRequest = (id, token) =>
  apiRequest(`/jobs/${id}/cancel`, {
    method: "POST",
    token,
  });

export const retryJobRequest = (id, token) =>
  apiRequest(`/jobs/${id}/retry`, {
    method: "POST",
    token,
  });

export const deleteJobRequest = (id, token) =>
  apiRequest(`/jobs/${id}`, {
    method: "DELETE",
    token,
  });

export const deleteClipRequest = (jobId, file, token) =>
  apiRequest(`/jobs/${jobId}/clips/${encodeURIComponent(file)}`, {
    method: "DELETE",
    token,
  });

export const clipStreamUrl = (jobId, file, token) =>
  buildAuthQueryUrl(`/jobs/${jobId}/clips/${encodeURIComponent(file)}`, token);

export const clipDownloadUrl = (jobId, file, token) =>
  buildAuthQueryUrl(`/jobs/${jobId}/clips/${encodeURIComponent(file)}?dl=1`, token);

export const jobZipDownloadUrl = (jobId, token) =>
  buildAuthQueryUrl(`/jobs/${jobId}/zip`, token);
