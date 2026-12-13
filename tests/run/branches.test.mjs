import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { branchesReport, collectBranchFacts, formatBranches, parseWorktrees } from "../../src/run/branches.mjs";

const facts = (features, extra = {}) => ({ base: "main", unpushed: 0, features, ...extra });
const git = (cwd, ...args) => execFileSync("git", ["-c", "user.email=a@b", "-c", "user.name=a", ...args], { cwd, encoding: "utf8" });

function withRepo(body) {
  const dir = mkdtempSync(join(tmpdir(), "flow-br-"));
  const repo = join(dir, "repo");
  try {
    execFileSync("git", ["init", "-q", "-b", "main", repo]);
    commitFile(repo, "a");
    body(repo, join(dir, "wt"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function commitFile(cwd, name) {
  writeFileSync(join(cwd, name), name);
  git(cwd, "add", name);
  git(cwd, "commit", "-qm", name);
}

test("worktree paths are read per branch", () => {
  const text = "worktree C:/p\nHEAD abc\nbranch refs/heads/main\n\nworktree C:/w\nHEAD def\nbranch refs/heads/feature/a\n";
  assert.deepEqual(parseWorktrees(text), { main: "C:/p", "feature/a": "C:/w" });
});

test("each branch gets the next step: merge, remove, or commit first", () => {
  const text = formatBranches(facts([
    { name: "feature/a", path: "C:/w", merged: false, ahead: 2, dirty: false },
    { name: "feature/b", path: null, merged: true, ahead: 0, dirty: false },
    { name: "feature/c", path: "C:/c", merged: false, ahead: 1, dirty: true },
  ], { unpushed: 3 }), "a");
  assert.match(text, /base: main, 3 commit\(s\) not pushed/);
  assert.match(text, /feature\/a \(this run\): 2 commit\(s\) ahead of main/);
  assert.match(text, /git merge --no-ff feature\/a, then orca worktree rm --worktree path:C:\/w --delete-branch/);
  assert.match(text, /feature\/b: already in main; only when the feature is finished, remove with: git branch -d feature\/b/);
  assert.match(text, /feature\/c: uncommitted changes in C:\/c/);
});

test("a base with no feature branches is said plainly", () => {
  assert.match(formatBranches(facts([])), /no feature branches/);
});

test("facts come from a real repository: ahead, dirty, then merged", () => {
  withRepo((repo, worktree) => {
    git(repo, "worktree", "add", "-q", "-b", "feature/x", worktree);
    commitFile(worktree, "b");
    writeFileSync(join(worktree, "c"), "3");
    const [open] = collectBranchFacts(repo).features;
    assert.deepEqual([open.name, open.ahead, open.merged, open.dirty], ["feature/x", 1, false, true]);
    assert.ok(open.path.endsWith("wt"));
    git(repo, "merge", "--no-ff", "-qm", "merge", "feature/x");
    assert.equal(collectBranchFacts(repo).features[0].merged, true);
  });
});

test("a detached HEAD and a folder without git are reported, not thrown", () => {
  withRepo((repo) => {
    git(repo, "checkout", "-q", "--detach");
    assert.match(branchesReport(repo), /detached HEAD/);
  });
  const dir = mkdtempSync(join(tmpdir(), "flow-nogit-"));
  try {
    assert.match(branchesReport(dir), /not a git repository/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
