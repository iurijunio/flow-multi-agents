// Bypasses found by the 2026-12-14 review of the guards.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { checkWorkerCall, checkWorkerCommand } from "../../src/guard/rules.mjs";
import { roleOfTerminal } from "../../src/run/current-run.mjs";
import { runDir } from "../../src/run/paths.mjs";
import { newState, recordStage, writeState } from "../../src/run/state.mjs";

const RUN = { id: "r1", temp: "C:\\Temp\\flow-r1" };
const writes = (role, path) => checkWorkerCall({ role, run: RUN, path, isWrite: true });

test("git history commands are denied with any options before the subcommand", () => {
  for (const command of ["git -C . commit -m x", "git -C. commit", "git -c user.name=x commit", "git --no-pager push", "git stash", "git switch main", "git merge feature/x", "git branch -D x", "git -C \"a b\" reset --hard"]) {
    assert.ok(checkWorkerCommand(command, "implementer"), command);
  }
  assert.ok(checkWorkerCommand("git -C . add -A", "reviewer"));
  for (const command of ["git status", "git diff --stat", "git -C . log --grep merge", "git merge-base main HEAD", "git branch --show-current"]) {
    assert.equal(checkWorkerCommand(command, "implementer"), null, command);
  }
});

test("workers cannot drive the flow, only check and note", () => {
  for (const name of ["start r1 fix t.md", "close r1 --user-approved", "release r1", "new r2"]) {
    assert.ok(checkWorkerCommand(`node .flow/lib/cli.mjs ${name}`, "reviewer"), name);
  }
  assert.equal(checkWorkerCommand("node .flow/lib/cli.mjs check", "implementer"), null);
});

test("workers write only their own run files under .flow", () => {
  assert.equal(writes("implementer", ".flow/runs/r1/implement-report.md"), null);
  assert.equal(writes("reviewer", ".flow/runs/r1/review-report.md"), null);
  assert.equal(writes("implementer", "src/a.js"), null);
  for (const path of [".flow/config.json", ".flow/lib/guard/rules.mjs", ".flow/current-run.json", ".flow/runs/r1/state.json", ".flow/runs/r1/review-report.md", ".flow/runs/r1/../../config.json"]) {
    assert.ok(writes("implementer", path), path);
  }
  assert.ok(writes("reviewer", ".flow/runs/r1/implement-report.md"));
  for (const path of ["C:\\p\\.flow\\runs\\r1\\..\\..\\..\\src\\a.js", "C:\\Temp\\flow-r1-evil\\a", ".flow/runs/r1/state.json"]) {
    assert.ok(writes("reviewer", path), path);
  }
});

test("a worker tab is still recognised after its run is closed", () => {
  const root = mkdtempSync(join(tmpdir(), "flow-past-"));
  try {
    mkdirSync(runDir(root, "r1"), { recursive: true });
    writeState(root, "r1", recordStage(newState("bugfix"), { stage: "review", started: true, dispatchId: "d1", terminal: "term_1" }));
    assert.equal(roleOfTerminal(root, "term_1"), "reviewer");
    assert.equal(roleOfTerminal(root, "term_2"), null);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
