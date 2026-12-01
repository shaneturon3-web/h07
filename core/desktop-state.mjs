import fs from "node:fs";
import path from "node:path";

export const DESKTOP_STATE_CONTRACT = "harness.desktop-state.v1";
const defaults = { project: null, sessionId: null, theme: "spartan", layout: "chat-focus", openSessions: [], updatedAt: null };

function file(root) { return path.join(root, ".harness-desktop", "state.json"); }

export function readDesktopState(root) {
  try {
    const value = JSON.parse(fs.readFileSync(file(root), "utf8"));
    return { contract: DESKTOP_STATE_CONTRACT, ...defaults, ...value };
  } catch {
    return { contract: DESKTOP_STATE_CONTRACT, ...defaults };
  }
}

export function writeDesktopState(root, input = {}) {
  const state = { ...readDesktopState(root), ...Object.fromEntries(
    ["project", "sessionId", "theme", "layout", "openSessions"].filter((key) => input[key] !== undefined).map((key) => [key, input[key]])
  ), updatedAt: new Date().toISOString() };
  const directory = path.dirname(file(root));
  fs.mkdirSync(directory, { recursive: true });
  const temporary = `${file(root)}.${process.pid}.tmp`;
  fs.writeFileSync(temporary, `${JSON.stringify({ ...state, contract: DESKTOP_STATE_CONTRACT }, null, 2)}\n`, { mode: 0o600 });
  fs.renameSync(temporary, file(root));
  return { ...state, contract: DESKTOP_STATE_CONTRACT };
}
