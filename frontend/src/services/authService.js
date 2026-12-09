import { apiRequest } from "../api";

export const signupUser = (body) =>
  apiRequest("/auth/signup", {
    method: "POST",
    body: JSON.stringify(body),
  });

export const loginUser = (body) =>
  apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify(body),
  });

export const fetchCurrentUser = (token) =>
  apiRequest("/auth/me", { token });

export const logoutUser = (token) =>
  apiRequest("/auth/logout", {
    method: "POST",
    token,
  }).catch(() => {});
