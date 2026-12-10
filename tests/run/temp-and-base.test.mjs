import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { test } from "node:test";
import { baseArgs } from "../../src/run/feature-worktree.mjs";
import { GENERATED_IGNORES, runTempDir } from "../../src/run/paths.mjs";
import { leftovers } from "../../src/run/tempwatch.mjs";

test("new worktrees start from the local HEAD, not the remote main", () => {
  const repo = mkdtempSync(join(tmpdir(), "flow-base-"));
  try {
    const git = (...args) => execFileSync("git", ["-c", "user.email=a@b", "-c", "user.name=a", ...args], { cwd: repo, encoding: "utf8" });
    git("init", "-q");
    writeFileSync(join(repo, "a"), "1");
    git("add", "a");
    git("commit", "-qm", "one");
    assert.deepEqual(baseArgs(repo), ["--base-branch", git("rev-parse", "HEAD").trim()]);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test("outside a git repository no base is passed", () => {
  const dir = mkdtempSync(join(tmpdir(), "flow-nogit-"));
  try {
    assert.deepEqual(baseArgs(dir), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("leftovers are the temp entries created after the run began, not the run's own folder", () => {
  const id = `leftover-${process.pid}`;
  const fresh = join(tmpdir(), `flow-fresh-${process.pid}`);
  const own = runTempDir(id);
  try {
    const startedAt = Date.now();
    mkdirSync(fresh);
    mkdirSync(own, { recursive: true });
    const found = leftovers({ startedAt }, id);
    assert.ok(found.includes(`flow-fresh-${process.pid}`));
    assert.ok(!found.includes(basename(own)));
  } finally {
    for (const path of [fresh, own]) rmSync(path, { recursive: true, force: true });
  }
});

test("the generated ignore list keeps the derived spec files out of git", () => {
  assert.ok(GENERATED_IGNORES.includes("runs/*/*-spec.md"));
});
