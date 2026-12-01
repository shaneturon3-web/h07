import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const JOBS_CONTRACT = "umh.jobs.v1";

function directory(root) { return path.join(root, ".umh-jobs"); }
function file(root) { return path.join(directory(root), "jobs.json"); }
function read(root) { try { return JSON.parse(fs.readFileSync(file(root), "utf8")); } catch { return { contract: JOBS_CONTRACT, jobs: [] }; } }
function write(root, data) { fs.mkdirSync(directory(root), { recursive: true }); fs.writeFileSync(file(root), `${JSON.stringify(data, null, 2)}\n`, { mode: 0o600 }); }
function nextRun(intervalMinutes, now = new Date()) { return new Date(now.getTime() + intervalMinutes * 60_000).toISOString(); }

export function listJobs(root) { return read(root); }

export function createJob(root, { title, prompt, sessionId = null, owner = null, model = null, intervalMinutes = 60, execute = false } = {}) {
  if (!title || !prompt) throw new TypeError("title and prompt are required");
  if (!Number.isInteger(Number(intervalMinutes)) || Number(intervalMinutes) < 1 || Number(intervalMinutes) > 10080) throw new TypeError("intervalMinutes must be between 1 and 10080");
  const data = read(root); const now = new Date().toISOString();
  const job = { id: crypto.randomUUID(), title: String(title).trim(), prompt: String(prompt).trim(), sessionId, owner, model, intervalMinutes: Number(intervalMinutes), execute: execute === true, status: "scheduled", createdAt: now, updatedAt: now, nextRunAt: nextRun(Number(intervalMinutes)), lastRunAt: null, lastResult: null };
  data.jobs.push(job); write(root, data); return job;
}

export function removeJob(root, id) { const data = read(root); const before = data.jobs.length; data.jobs = data.jobs.filter((job) => job.id !== id); if (data.jobs.length === before) throw new Error("job not found"); write(root, data); return { id, status: "removed" }; }

export function updateJob(root, id, { status } = {}) {
  if (!['scheduled', 'paused'].includes(status)) throw new TypeError("status must be scheduled or paused");
  const data = read(root); const job = data.jobs.find((item) => item.id === id); if (!job) throw new Error("job not found");
  job.status = status; job.updatedAt = new Date().toISOString(); if (status === 'scheduled' && new Date(job.nextRunAt) < new Date()) job.nextRunAt = nextRun(job.intervalMinutes);
  write(root, data); return job;
}

export async function runJob(root, id, runner, { now = new Date() } = {}) {
  const data = read(root); const job = data.jobs.find((item) => item.id === id); if (!job) throw new Error("job not found");
  job.status = "running"; job.updatedAt = now.toISOString(); write(root, data);
  try { const result = await runner(job); job.status = result.status === "completed" || result.status === "planned" ? "scheduled" : "attention"; job.lastResult = { status: result.status, owner: result.owner || null, error: result.error || null }; return result; }
  finally { job.lastRunAt = now.toISOString(); job.nextRunAt = nextRun(job.intervalMinutes, now); job.updatedAt = new Date().toISOString(); write(root, data); }
}

export async function runDueJobs(root, runner, { now = new Date() } = {}) {
  const due = listJobs(root).jobs.filter((job) => job.status === 'scheduled' && new Date(job.nextRunAt) <= now);
  const results = [];
  for (const job of due) results.push({ id: job.id, result: await runJob(root, job.id, runner, { now }) });
  return { contract: JOBS_CONTRACT, status: 'checked', due: due.length, results };
}

export function createJobScheduler(root, runner, { intervalMs = 30_000 } = {}) {
  let running = false;
  const tick = async () => { if (running) return; running = true; try { await runDueJobs(root, runner); } finally { running = false; } };
  const timer = setInterval(tick, intervalMs); timer.unref?.();
  return { tick, stop: () => clearInterval(timer) };
}
