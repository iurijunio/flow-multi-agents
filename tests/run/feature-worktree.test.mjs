import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { beginRun } from "../../src/run/begin.mjs";
import { branchesReport } from "../../src/run/branches.mjs";
import { closeRun } from "../../src/run/close.mjs";
import { readState } from "../../src/run/state.mjs";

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

test("a run without worktree stays on the current branch, with any name, run after run", () => {
  withRepo((repo, git) => {
    git("switch", "-q", "-c", "feature/x");
    for (const id of [`first-${process.pid}`, `other-${process.pid}`]) {
      assert.match(beginRun(repo, id, "feature", {}), /project folder, on branch feature\/x/);
      assert.equal(readState(repo, id).branch, "feature/x");
      closeRun(repo, id);
    }
    assert.equal(git("branch", "--show-current").trim(), "feature/x");
  });
});

test("on a feature branch the report compares with main and ignores the run's own files", () => {
  withRepo((repo, git) => {
    git("switch", "-q", "-c", "feature/x");
    git("commit", "-qm", "two", "--allow-empty");
    mkdirSync(join(repo, ".flow", "runs", "x"), { recursive: true });
    writeFileSync(join(repo, ".flow", "runs", "x", "implement-report.md"), "report");
    const report = branchesReport(repo, "x");
    assert.match(report, /^base: main \(the project folder is on feature\/x\)/);
    assert.match(report, /feature\/x \(this run\): 1 commit\(s\) ahead of main; git switch main, git merge --no-ff feature\/x, then git branch -d feature\/x/);
    assert.doesNotMatch(report, /worktree rm/);
    writeFileSync(join(repo, "new-source.txt"), "work");
    assert.match(branchesReport(repo, "x"), /uncommitted changes in the project folder/);
  });
});

test("--worktree is refused for a bugfix before anything is created", () => {
  assert.throws(() => beginRun(tmpdir(), "x", "bugfix", {}, { worktree: true }), /for features/);
});
