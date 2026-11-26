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
} from "../scripts/codex-bridge.mjs";

const bridgePath = fileURLToPath(new URL("../scripts/codex-bridge.mjs", import.meta.url));

const temporaryDirectories = [];

async function temporaryDirectory() {
  const directory = await mkdtemp(path.join(os.tmpdir(), "codex-for-agy-"));
  temporaryDirectories.push(directory);
  return directory;
}

test.afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((directory) =>
    rm(directory, { recursive: true, force: true })
  ));
});

test("parseArgs preserves quoted task text", () => {
  assert.deepEqual(parseArgs([
    "rescue",
    "--background",
    "--model",
    "gpt-5.4",
    "Fix the retry logic and add tests"
  ]), {
    command: "rescue",
    options: {
      background: true,
      model: "gpt-5.4"
    },
    positionals: ["Fix the retry logic and add tests"]
  });
});

test("review defaults to the configured Codex model", () => {
  assert.deepEqual(buildReviewInvocation({ command: "review" }).args, [
    "review",
    "--uncommitted"
  ]);
  assert.deepEqual(buildReviewInvocation({ command: "review", base: "main", model: "gpt-5.3-codex" }).args, [
    "review",
    "-c",
    'model="gpt-5.3-codex"',
    "--base",
    "main"
  ]);
});

test("adversarial review appends focused instructions without enabling writes", () => {
  const invocation = buildReviewInvocation({
    command: "adversarial-review",
    base: "origin/main",
    focus: "Challenge the retry and concurrency assumptions"
  });

  assert.deepEqual(invocation.args, [
    "review",
    "--base",
    "origin/main",
    "Challenge the retry and concurrency assumptions"
  ]);
  assert.equal(invocation.write, false);
});

test("job store records completion and returns the latest result", async () => {
  const root = await temporaryDirectory();
  const store = createJobStore(root);

  const job = await store.create({
    id: "job-1",
    kind: "review",
    command: ["codex", "review", "--uncommitted"],
    cwd: root
  });
  await store.complete(job.id, { exitCode: 0, output: "No findings.\n" });

  assert.equal((await store.status(job.id)).status, "completed");
  assert.equal(await store.result(job.id), "No findings.\n");
  assert.equal((await store.list())[0].id, "job-1");
});

test("job store cancel updates only the requested job", async () => {
  const root = await temporaryDirectory();
  const store = createJobStore(root);

  await store.create({ id: "job-1", kind: "review", command: ["codex", "review"], cwd: root });
  await store.create({ id: "job-2", kind: "rescue", command: ["codex", "exec"], cwd: root });
  await store.cancel("job-1");

  assert.equal((await store.status("job-1")).status, "cancelled");
  assert.equal((await store.status("job-2")).status, "running");
});

test("completed job output is persisted as a readable file", async () => {
  const root = await temporaryDirectory();
  const store = createJobStore(root);
  const job = await store.create({ id: "job-1", kind: "rescue", command: ["codex", "exec"], cwd: root });

  await store.complete(job.id, { exitCode: 2, output: "failed\n" });

  const persisted = await readFile(path.join(root, ".codex-for-agy", "jobs", "job-1", "output.txt"), "utf8");
  assert.equal(persisted, "failed\n");
});

test("fresh rescue can run outside a git repository", () => {
  const invocation = buildTaskInvocation({ prompt: "Answer with OK", readOnly: true });
  assert.equal(invocation.args.includes("--skip-git-repo-check"), true);
});

test("rescue defaults to safe Codex permissions", () => {
  const readOnly = buildTaskInvocation({ prompt: "Inspect", readOnly: true, bypassPermissions: false });
  const writing = buildTaskInvocation({ prompt: "Fix", bypassPermissions: false });

  assert.equal(readOnly.args.includes("--sandbox"), true);
  assert.equal(readOnly.args.includes("--dangerously-bypass-approvals-and-sandbox"), false);
  assert.equal(writing.args.includes("--sandbox"), false);
  assert.equal(writing.args.includes("--approve-for-me"), true);
  assert.equal(writing.args.includes("--dangerously-bypass-approvals-and-sandbox"), false);
});

test("rescue supports an explicit permissions bypass", () => {
  const invocation = buildTaskInvocation({ prompt: "Fix", bypassPermissions: true });

  assert.equal(invocation.args.includes("--approve-for-me"), false);
  assert.equal(invocation.args.includes("--dangerously-bypass-approvals-and-sandbox"), true);
});

test("foreground json mode returns a structured result", async () => {
  const root = await temporaryDirectory();
  const bin = path.join(root, "bin");
  const fakeCodex = path.join(bin, "codex");
  await mkdir(bin, { recursive: true });
  await writeFile(fakeCodex, "#!/bin/sh\nprintf 'Codex says hello\\n'\n");
  await chmod(fakeCodex, 0o755);

  const execution = spawnSync(process.execPath, [
    bridgePath,
    "review",
    "--cwd",
    root,
    "--json"
  ], {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}` }
  });

  assert.equal(execution.status, 0, execution.stderr);
  assert.deepEqual(JSON.parse(execution.stdout), {
    jobId: JSON.parse(execution.stdout).jobId,
    exitCode: 0,
    output: "Codex says hello\n"
  });
});

