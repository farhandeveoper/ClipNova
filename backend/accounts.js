import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "crypto";

const BACKEND_DIR = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(BACKEND_DIR, "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const SESSIONS_FILE = path.join(DATA_DIR, "sessions.json");
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

fs.mkdirSync(DATA_DIR, { recursive: true });

function readJson(file) {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeJsonAtomic(file, data) {
  const tempFile = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tempFile, file);
}

const users = readJson(USERS_FILE);
const sessions = new Map();

for (const item of readJson(SESSIONS_FILE)) {
  if (!item?.token || !item?.userId) continue;
  const expiresAt = Number(item.expiresAt) || Date.now() + SESSION_TTL_MS;
  if (expiresAt > Date.now()) {
    sessions.set(item.token, {
      userId: item.userId,
      createdAt: Number(item.createdAt) || Date.now(),
      expiresAt,
    });
  }
}

function saveSessions() {
  const now = Date.now();
  const active = [];
  for (const [token, session] of sessions) {
    if (session.expiresAt > now) {
      active.push({ token, ...session });
    } else {
      sessions.delete(token);
    }
  }
  writeJsonAtomic(SESSIONS_FILE, active);
}

saveSessions();

const publicUser = ({ id, name, email, createdAt }) => ({
  id,
  name,
  email,
  createdAt: createdAt || Date.now(),
});

function issueSession(user) {
  const token = randomBytes(32).toString("hex");
  const now = Date.now();
  sessions.set(token, {
    userId: user.id,
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
  });
  saveSessions();
  return { token, user: publicUser(user) };
}

export function createAccount({ name, email, password } = {}) {
  const cleanName = String(name || "").trim().slice(0, 80);
  const cleanEmail = String(email || "").trim().toLowerCase();
  const cleanPassword = String(password || "");

  if (cleanName.length < 2) {
    return { error: "Name must be at least 2 characters." };
  }
  if (!EMAIL_RE.test(cleanEmail)) {
    return { error: "Please enter a valid email address." };
  }
  if (cleanPassword.length < 8 || cleanPassword.length > 128) {
    return { error: "Password must be between 8 and 128 characters." };
  }
  if (users.some((u) => u.email === cleanEmail)) {
    return { error: "An account with this email already exists." };
  }

  const salt = randomBytes(16).toString("hex");
  const user = {
    id: randomUUID(),
    name: cleanName,
    email: cleanEmail,
    salt,
    passwordHash: scryptSync(cleanPassword, salt, 64).toString("hex"),
    createdAt: Date.now(),
  };

  users.push(user);
  writeJsonAtomic(USERS_FILE, users);
  return issueSession(user);
}

export function login({ email, password } = {}) {
  const cleanEmail = String(email || "").trim().toLowerCase();
  const cleanPassword = String(password || "");

  if (!EMAIL_RE.test(cleanEmail) || !cleanPassword) {
    return { error: "Enter your email and password." };
  }

  const user = users.find((item) => item.email === cleanEmail);
  if (!user) {
    return { error: "Email or password is incorrect." };
  }

  const actual = scryptSync(cleanPassword.slice(0, 128), user.salt, 64);
  const expected = Buffer.from(user.passwordHash, "hex");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return { error: "Email or password is incorrect." };
  }

  return issueSession(user);
}

export function logout(token) {
  if (!token) return;
  sessions.delete(token);
  saveSessions();
}

export function getUserFromToken(token) {
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    sessions.delete(token);
    saveSessions();
    return null;
  }
  const user = users.find((item) => item.id === session.userId);
  return user ? publicUser(user) : null;
}

export function auth(req, res, next) {
  const headerToken = (req.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  const queryToken = typeof req.query?.token === "string" ? req.query.token.trim() : "";
  const token = headerToken || queryToken;
  const user = getUserFromToken(token);

  if (!user) {
    return res.status(401).json({
      success: false,
      error: "Please sign in to continue.",
    });
  }

  req.user = user;
  req.token = token;
  next();
}
