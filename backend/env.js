import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const BACKEND_DIR = path.dirname(fileURLToPath(import.meta.url));
const ENV_PATH = path.join(BACKEND_DIR, ".env");

/**
 * Loads key=value pairs from backend/.env into process.env without overwriting
 * variables already provided by the shell or process manager.
 */
export function loadEnv() {
  if (!fs.existsSync(ENV_PATH)) return;
  const raw = fs.readFileSync(ENV_PATH, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

loadEnv();
