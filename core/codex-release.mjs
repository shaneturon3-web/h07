import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
export const CODEX_RELEASE_CONTRACT = "h07.codex-release.v1";

function metadata(text, name) {
  const match = text.match(new RegExp("^- " + name + ": `([^`]+)`$", "m"));
  return match?.[1] || null;
}

export async function verifyIntegratedCodexRelease({ root }) {
  const releasePath = path.join(root, "codex", "RELEASE.md");
  const binaryPath = path.join(root, "codex", "bin", "codex");
  const release = await fs.readFile(releasePath, "utf8");
  const expectedVersion = metadata(release, "Version");
  const expectedHash = metadata(release, "SHA-256");
  const bytes = await fs.readFile(binaryPath);
  const actualHash = createHash("sha256").update(bytes).digest("hex");
  let actualVersion = null;
  let executionError = null;
  try {
    const { stdout } = await execFileAsync(binaryPath, ["--version"], { cwd: root, timeout: 15_000 });
    actualVersion = stdout.trim();
  } catch (error) {
    executionError = error.message;
  }
  const valid = !executionError && actualVersion === expectedVersion && actualHash === expectedHash;
  return {
    contract: CODEX_RELEASE_CONTRACT,
    status: valid ? "verified" : "failed",
    binary: "codex/bin/codex",
    expected: { version: expectedVersion, sha256: expectedHash },
    observed: { version: actualVersion, sha256: actualHash },
    ...(executionError ? { error: executionError } : {}),
  };
}
