const rawApiUrl = import.meta.env.VITE_API_URL?.trim() || "/api";
export const API = rawApiUrl.replace(/\/+$/, "");

export function getStoredToken() {
  return localStorage.getItem("clipnova_token") || "";
}

export function buildAuthQueryUrl(endpoint, token = getStoredToken()) {
  const base = `${API}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;
  if (!token) return base;
  const separator = base.includes("?") ? "&" : "?";
  return `${base}${separator}token=${encodeURIComponent(token)}`;
}

export async function apiRequest(endpoint, options = {}) {
  const url = `${API}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;
  const token = options.token ?? getStoredToken();

  const headers = {
    ...(options.body instanceof FormData || typeof options.body === "string" && options.rawBody
      ? {}
      : options.body !== undefined
        ? { "Content-Type": "application/json" }
        : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(url, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    const text = await response.text();
    throw new Error(
      `Server returned an unexpected response (${response.status}). ${text.slice(0, 120)}`
    );
  }

  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.error || data.message || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }

  return data;
}
