import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmod, mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  buildReviewInvocation,
  buildTaskInvocation,
  createJobStore,
  parseArgs
} from "../scripts/claude-bridge.mjs";

const bridgePath = fileURLToPath(new URL("../scripts/claude-bridge.mjs", import.meta.url));
const temporaryDirectories = [];

async function temporaryDirectory() {
  const directory = await mkdtemp(path.join(os.tmpdir(), "claude-for-agy-"));
  temporaryDirectories.push(directory);
  return directory;
}

test.afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((directory) =>
    rm(directory, { recursive: true, force: true })
  ));
});

test("parseArgs preserves rescue task text and routing options", () => {
  assert.deepEqual(parseArgs([
    "rescue",
    "--background",
    "--model",
    "opus",
    "Fix the retry logic and add tests"
  ]), {
    command: "rescue",
    options: { background: true, model: "opus" },
    positionals: ["Fix the retry logic and add tests"]
  });
});

test("review uses Claude plan mode and the configured model", () => {
  const invocation = buildReviewInvocation({ command: "review", base: "main" });
  const explicit = buildReviewInvocation({ command: "review", base: "main", model: "sonnet" });

  assert.equal(invocation.executable, "claude");
  assert.equal(invocation.write, false);
  assert.equal(invocation.args.includes("--model"), false);
  assert.deepEqual(invocation.args.slice(0, 7), [
    "--print",
    "--output-format",
    "text",
    "--permission-mode",
    "plan",
    "--permission-prompts",
    "none"
  ]);
  assert.deepEqual(explicit.args.slice(3, 5), ["--model", "sonnet"]);
  assert.match(invocation.args.at(-1), /main\.\.\.HEAD/);
});

test("adversarial review includes the user's focus unchanged", () => {
  const invocation = buildReviewInvocation({
    command: "adversarial-review",
    focus: "Challenge the retry and concurrency assumptions"
  });

  assert.match(invocation.args.at(-1), /Challenge the retry and concurrency assumptions/);
  assert.equal(invocation.write, false);
});

test("rescue defaults to safe Claude permissions", () => {
  const invocation = buildTaskInvocation({ prompt: "Fix the bug", bypassPermissions: false });

  assert.equal(invocation.args.includes("--model"), false);
  assert.equal(invocation.args.includes("--permission-mode"), true);
  assert.equal(invocation.args.includes("auto"), true);
  assert.equal(invocation.args.includes("--dangerously-skip-permissions"), false);
  assert.equal(invocation.write, true);
});

test("read-only rescue uses plan mode and can continue the current session", () => {
  const invocation = buildTaskInvocation({
    prompt: "Continue diagnosis",
    readOnly: true,
    resume: true,
    bypassPermissions: false
  });

  assert.equal(invocation.args.includes("--continue"), true);
  assert.equal(invocation.args.includes("plan"), true);
  assert.equal(invocation.args.includes("--dangerously-skip-permissions"), false);
  assert.equal(invocation.write, false);
});

test("rescue supports an explicit permissions bypass", () => {
  const invocation = buildTaskInvocation({ prompt: "Fix the bug", bypassPermissions: true });

  assert.equal(invocation.args.includes("--permission-mode"), false);
  assert.equal(invocation.args.includes("--dangerously-skip-permissions"), true);
});

test("job store persists output and isolates cancellation", async () => {
  const root = await temporaryDirectory();
  const store = createJobStore(root);
  await store.create({ id: "job-1", kind: "review", command: ["claude", "-p"], cwd: root });
  await store.create({ id: "job-2", kind: "rescue", command: ["claude", "-p"], cwd: root });

  await store.complete("job-1", { exitCode: 0, output: "No findings.\n" });
  await store.cancel("job-2");

  assert.equal((await store.status("job-1")).status, "completed");
  assert.equal((await store.status("job-2")).status, "cancelled");
  assert.equal(await store.result("job-1"), "No findings.\n");
  assert.equal(await readFile(path.join(root, ".claude-for-agy", "jobs", "job-1", "output.txt"), "utf8"), "No findings.\n");
});

test("foreground json mode returns a structured result", async () => {
  const root = await temporaryDirectory();
  const bin = path.join(root, "bin");
  const fakeClaude = path.join(bin, "claude");
  await mkdir(bin, { recursive: true });
  await writeFile(fakeClaude, "#!/bin/sh\nprintf 'Claude says hello\\n'\n");
  await chmod(fakeClaude, 0o755);

  const execution = spawnSync(process.execPath, [bridgePath, "review", "--cwd", root, "--json"], {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}` }
  });

  assert.equal(execution.status, 0, execution.stderr);
  const payload = JSON.parse(execution.stdout);
  assert.equal(payload.exitCode, 0);
  assert.equal(payload.output, "Claude says hello\n");
  assert.match(payload.jobId, /^review-/);
});
