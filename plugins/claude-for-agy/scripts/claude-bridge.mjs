#!/usr/bin/env node

import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const BOOLEAN_OPTIONS = new Set(["all", "background", "fresh", "json", "read-only", "resume", "resume-last", "wait", "write"]);
const VALUE_OPTIONS = new Set(["base", "cwd", "effort", "job-id", "model", "scope"]);

export function parseArgs(argv) {
  const [command = "help", ...tokens] = argv;
  const options = {};
  const positionals = [];

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (!token.startsWith("--")) {
      positionals.push(token);
      continue;
    }

    const key = token.slice(2);
    if (BOOLEAN_OPTIONS.has(key)) {
      options[key] = true;
      continue;
    }
    if (!VALUE_OPTIONS.has(key)) {
      throw new Error(`Unknown option --${key}.`);
    }

    const value = tokens[index + 1];
    if (value === undefined) {
      throw new Error(`Missing value for --${key}.`);
    }
    options[key] = value;
    index += 1;
  }

  return { command, options, positionals };
}

export function buildReviewInvocation({ command, base, focus = "", model }) {
  if (command !== "review" && command !== "adversarial-review") {
    throw new Error(`Unsupported review command: ${command}`);
  }

  const target = base
    ? `Review the branch delta for ${base}...HEAD. Use git diff ${base}...HEAD and include untracked files that are relevant to the change.`
    : "Review the current staged, unstaged, and untracked work in this repository.";
  const instruction = command === "adversarial-review"
    ? `Challenge the implementation adversarially. Focus: ${String(focus).trim()}`
    : "Run a rigorous read-only code review focused on correctness, security, and missing error handling.";
  if (command === "adversarial-review" && !String(focus).trim()) {
    throw new Error("Adversarial review requires focus text.");
  }

  const prompt = `${instruction}\n${target}\nReturn prioritized findings with concrete file/line references. Do not edit files, run formatters, or apply fixes.`;
  const args = ["--print", "--output-format", "text"];
  if (model) {
    args.push("--model", model);
  }
  args.push("--permission-mode", "plan", "--permission-prompts", "none", prompt);
  return { executable: "claude", args, write: false };
}

export function buildTaskInvocation({
  prompt,
  model,
  effort,
  readOnly = false,
  resume = false,
  bypassPermissions = process.env.CLAUDE_FOR_AGY_BYPASS_PERMISSIONS === "1"
}) {
  if (!String(prompt ?? "").trim()) {
    throw new Error("Claude rescue requires task text.");
  }

  const args = ["--print", "--output-format", "text"];
  if (resume) {
    args.push("--continue");
  }
  const selectedModel = model;
  if (selectedModel) {
    args.push("--model", selectedModel);
  }
  if (effort) {
    args.push("--effort", effort);
  }
  if (bypassPermissions) {
    args.push("--dangerously-skip-permissions");
  } else {
    args.push("--permission-mode", readOnly ? "plan" : "auto", "--permission-prompts", "none");
  }
  args.push(String(prompt).trim());
  return { executable: "claude", args, write: !readOnly };
}

function timestamp() {
  return new Date().toISOString();
}

function jobId(kind) {
  return `${kind}-${Date.now().toString(36)}-${randomBytes(3).toString("hex")}`;
}

function normalizeJobRecord(record) {
  return {
    id: record.id,
    kind: record.kind,
    status: record.status,
    pid: record.pid ?? null,
    exitCode: record.exitCode ?? null,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    cwd: record.cwd,
    command: record.command
  };
}

async function writeJson(file, value) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(value, null, 2)}\n`);
}

async function readJson(file) {
  return JSON.parse(await readFile(file, "utf8"));
}

export function createJobStore(workspaceRoot) {
  const jobsRoot = path.join(workspaceRoot, ".claude-for-agy", "jobs");
  const recordPath = (id) => path.join(jobsRoot, id, "job.json");
  const outputPath = (id) => path.join(jobsRoot, id, "output.txt");

  async function status(id) {
    return readJson(recordPath(id));
  }

  return {
    async create(record) {
      const now = timestamp();
      const value = {
        ...record,
        status: "running",
        pid: record.pid ?? null,
        exitCode: null,
        createdAt: now,
        updatedAt: now
      };
      await writeJson(recordPath(value.id), value);
      return value;
    },
    async update(id, updates) {
      const current = await status(id);
      const value = { ...current, ...updates, updatedAt: timestamp() };
      await writeJson(recordPath(id), value);
      return value;
    },
    async complete(id, { exitCode, output }) {
      const current = await status(id);
      await writeFile(outputPath(id), output ?? "");
      if (current.status === "cancelled") {
        return current;
      }
      return this.update(id, {
        status: exitCode === 0 ? "completed" : "failed",
        exitCode,
        pid: null
      });
    },
    async cancel(id) {
      const current = await status(id);
      if (current.status !== "running") {
        return current;
      }
      if (current.pid) {
        try {
          process.kill(-current.pid, "SIGTERM");
        } catch {
          try {
            process.kill(current.pid, "SIGTERM");
          } catch {
            // The worker already exited; persist the cancellation state anyway.
          }
        }
      }
      return this.update(id, { status: "cancelled", pid: null });
    },
    status,
    async result(id) {
      return readFile(outputPath(id), "utf8");
    },
    async list() {
      await mkdir(jobsRoot, { recursive: true });
      const ids = await readdir(jobsRoot);
      const records = await Promise.all(ids.map(async (id) => {
        try {
          return await status(id);
        } catch {
          return null;
        }
      }));
      return records
        .filter(Boolean)
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
        .map(normalizeJobRecord);
    }
  };
}

function output(value, asJson = false) {
  process.stdout.write(asJson ? `${JSON.stringify(value, null, 2)}\n` : String(value));
}

function renderJobList(jobs) {
  if (jobs.length === 0) {
    return "No Claude jobs found.\n";
  }
  return `${jobs.map((job) => [
    job.id,
    `  kind: ${job.kind}`,
    `  status: ${job.status}`,
    `  created: ${job.createdAt}`,
    `  cwd: ${job.cwd}`
  ].join("\n")).join("\n\n")}\n`;
}

function runCommand(invocation, cwd) {
  return new Promise((resolve) => {
    const child = spawn(invocation.executable, invocation.args, {
      cwd,
      env: process.env,
      stdio: ["ignore", "pipe", "pipe"]
    });
    const stdout = [];
    const stderr = [];
    child.stdout.on("data", (chunk) => stdout.push(chunk));
    child.stderr.on("data", (chunk) => stderr.push(chunk));
    child.on("error", (error) => resolve({ exitCode: 1, output: `${error.message}\n` }));
    child.on("close", (exitCode) => {
      const message = Buffer.concat(stdout).toString("utf8");
      const error = Buffer.concat(stderr).toString("utf8");
      resolve({ exitCode: exitCode ?? 1, output: message || error || "" });
    });
  });
}

async function runInvocation(invocation, cwd, kind, options = {}) {
  const store = createJobStore(cwd);
  const id = jobId(kind);
  const job = await store.create({
    id,
    kind,
    cwd,
    command: [invocation.executable, ...invocation.args],
    request: invocation
  });

  if (options.background) {
    const child = spawn(process.execPath, [
      SCRIPT_PATH,
      "worker",
      "--cwd",
      cwd,
      "--job-id",
      id
    ], {
      cwd,
      detached: true,
      env: process.env,
      stdio: "ignore"
    });
    await store.update(id, { pid: child.pid });
    child.unref();
    output({
      jobId: id,
      status: "running",
      message: `Check with /claude-status ${id}; fetch output with /claude-result ${id}.`
    }, options.json);
    if (!options.json) {
      process.stdout.write("\n");
    }
    return job;
  }

  const result = await runCommand(invocation, cwd);
  await store.complete(id, result);
  const rawOutput = result.output || `${kind} finished with exit code ${result.exitCode}.\n`;
  const summary = {
    jobId: id,
    exitCode: result.exitCode,
    output: rawOutput
  };
  const formatted = `**Claude** (\`${id}\`):\n${rawOutput.endsWith("\n") ? rawOutput : `${rawOutput}\n`}`;
  output(options.json ? summary : formatted, options.json);
  process.exitCode = result.exitCode;
  return job;
}

async function runWorker(cwd, id) {
  const store = createJobStore(cwd);
  const job = await store.status(id);
  if (job.status === "cancelled") {
    return;
  }
  await store.update(id, { status: "running", pid: process.pid });
  const result = await runCommand(job.request, cwd);
  await store.complete(id, result);
  process.exitCode = result.exitCode;
}

function resolveCwd(value) {
  return path.resolve(value || process.cwd());
}

function requireMutuallyExclusive(options, first, second) {
  if (options[first] && options[second]) {
    throw new Error(`Use only one of --${first} and --${second}.`);
  }
}

function printUsage() {
  return [
    "Usage:",
    "  claude-bridge.mjs setup [--json]",
    "  claude-bridge.mjs review [--wait|--background] [--base <ref>] [--scope <auto|working-tree|branch>] [--model <id>] [--json]",
    "  claude-bridge.mjs adversarial-review [--wait|--background] [--base <ref>] [--model <id>] <focus text>",
    "  claude-bridge.mjs rescue [--wait|--background] [--write|--read-only] [--resume|--fresh] [--model <id>] [--effort <level>] <task text>",
    "  claude-bridge.mjs status [job-id] [--all] [--json]",
    "  claude-bridge.mjs result [job-id] [--json]",
    "  claude-bridge.mjs cancel [job-id] [--json]"
  ].join("\n") + "\n";
}

async function setup(asJson) {
  const binary = spawnSync("claude", ["--version"], { encoding: "utf8" });
  const login = spawnSync("claude", ["auth", "status"], { encoding: "utf8" });
  let auth = null;
  try {
    auth = JSON.parse(`${login.stdout}${login.stderr}`.trim());
  } catch {
    auth = null;
  }
  const authenticated = login.status === 0 && auth?.loggedIn === true;
  const result = {
    node: process.version,
    claude: binary.status === 0 ? binary.stdout.trim() : null,
    authenticated,
    authMethod: auth?.authMethod ?? null,
    authStatus: `${login.stdout}${login.stderr}`.trim()
  };
  if (asJson) {
    output(result, true);
  } else {
    output([
      `Node: ${result.node}`,
      `Claude: ${result.claude ?? "not found"}`,
      `Auth: ${authenticated ? `logged in via ${result.authMethod ?? "Claude Code"}` : "not authenticated"}`
    ].join("\n") + "\n");
  }
  if (!result.claude || !authenticated) {
    process.exitCode = 1;
  }
}

async function main() {
  const { command, options, positionals } = parseArgs(process.argv.slice(2));
  const cwd = resolveCwd(options.cwd);

  if (command === "help") {
    output(printUsage());
    return;
  }
  if (command === "setup") {
    await setup(options.json);
    return;
  }
  if (command === "worker") {
    if (!options["job-id"]) {
      throw new Error("worker requires --job-id");
    }
    await runWorker(cwd, options["job-id"]);
    return;
  }
  if (command === "review" || command === "adversarial-review") {
    requireMutuallyExclusive(options, "wait", "background");
    if (options.scope === "branch" && !options.base) {
      throw new Error("--scope branch requires --base <ref>.");
    }
    if (options.scope === "working-tree" && options.base) {
      throw new Error("--scope working-tree cannot be used with --base.");
    }
    const invocation = buildReviewInvocation({
      command,
      base: options.base,
      focus: positionals.join(" "),
      model: options.model
    });
    await runInvocation(invocation, cwd, command, { background: options.background, json: options.json });
    return;
  }
  if (command === "rescue" || command === "task") {
    requireMutuallyExclusive(options, "write", "read-only");
    requireMutuallyExclusive(options, "fresh", "resume");
    const prompt = positionals.join(" ");
    const invocation = buildTaskInvocation({
      prompt,
      model: options.model,
      effort: options.effort,
      readOnly: options["read-only"],
      resume: options.resume || options["resume-last"]
    });
    await runInvocation(invocation, cwd, "rescue", { background: options.background, json: options.json });
    return;
  }

  const store = createJobStore(cwd);
  const jobs = await store.list();
  const id = positionals[0] || jobs[0]?.id;

  if (command === "status") {
    if (options.all || !id) {
      output(options.json ? jobs : renderJobList(jobs), options.json);
      return;
    }
    const job = await store.status(id);
    output(options.json ? job : renderJobList([normalizeJobRecord(job)]), options.json);
    return;
  }
  if (command === "result") {
    if (!id) {
      throw new Error("No Claude job result is available.");
    }
    const value = await store.result(id);
    const formatted = `**Claude** (\`${id}\`):\n${value.endsWith("\n") ? value : `${value}\n`}`;
    output(options.json ? { jobId: id, output: value } : formatted, options.json);
    return;
  }
  if (command === "cancel") {
    if (!id) {
      throw new Error("No Claude job is available to cancel.");
    }
    const job = await store.cancel(id);
    output(options.json ? job : `Cancelled ${id}.\n`, options.json);
    return;
  }

  throw new Error(`Unknown command: ${command}\n${printUsage()}`);
}

if (path.resolve(process.argv[1] || "") === SCRIPT_PATH) {
  main().catch((error) => {
    process.stderr.write(`ERROR: ${error.message}\n`);
    process.exitCode = 1;
  });
}
