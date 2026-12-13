import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { beginRun } from "../../src/run/begin.mjs";
import { branchesReport } from "../../src/run/branches.mjs";
import { startFeatureBranch } from "../../src/run/feature-worktree.mjs";

function withRepo(body) {
  const repo = mkdtempSync(join(tmpdir(), "flow-inplace-"));
  const git = (...args) => execFileSync("git", ["-c", "user.email=a@b", "-c", "user.name=a", ...args], { cwd: repo, encoding: "utf8" });
  try {
    git("init", "-q", "-b", "main");
    git("commit", "-qm", "one", "--allow-empty");
    body(repo, git);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
}

test("a feature branch is made in the project folder and reported against main", () => {
  withRepo((repo, git) => {
    assert.deepEqual(startFeatureBranch(repo, "x"), { branch: "feature/x", from: "main" });
    assert.deepEqual(startFeatureBranch(repo, "x-r2"), { branch: "feature/x", from: "feature/x" });
    assert.throws(() => startFeatureBranch(repo, "x-cleanup"), /is on feature\/x/);
    assert.throws(() => startFeatureBranch(repo, "y"), /is on feature\/x/);
    git("commit", "-qm", "two", "--allow-empty");
    mkdirSync(join(repo, ".flow", "runs", "x"), { recursive: true });
    writeFileSync(join(repo, ".flow", "runs", "x", "implement-report.md"), "report");
    const report = branchesReport(repo, "x");
    assert.match(report, /^base: main \(the project folder is on feature\/x\)/);
    assert.match(report, /feature\/x \(this run\): 1 commit\(s\) ahead of main; git switch main, git merge --no-ff feature\/x, then git branch -d feature\/x/);
    assert.doesNotMatch(report, /worktree rm/);
    git("switch", "-q", "main");
    assert.deepEqual(startFeatureBranch(repo, "x-r3"), { branch: "feature/x", from: "main" });
    writeFileSync(join(repo, "new-source.txt"), "work");
    assert.match(branchesReport(repo, "x"), /uncommitted changes in the project folder/);
  });
});

test("--worktree is refused for a bugfix before anything is created", () => {
  assert.throws(() => beginRun(tmpdir(), "x", "bugfix", {}, { worktree: true }), /for features/);
});
