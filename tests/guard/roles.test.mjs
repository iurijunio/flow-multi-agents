import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { checkReviewerWrite, checkWorkerCall, checkWorkerCommand } from "../../src/guard/rules.mjs";
import { roleOfTerminal, setWorker, writeCurrentRun } from "../../src/run/current-run.mjs";
import { findTerminal } from "../../src/run/receipt.mjs";

const HOOK = join(import.meta.dirname, "..", "..", "src", "adapters", "claude-hook.mjs");
const RUN = { id: "r1", temp: "C:\\Temp\\flow-r1" };

test("the browser is the reviewer's, file changes are not", () => {
  assert.ok(checkWorkerCommand("orca goto https://x", "implementer"));
  assert.equal(checkWorkerCommand("orca goto https://x", "reviewer"), null);
  for (const cmd of ["git add -A", "rm src/a.js", "cd x && Remove-Item a", "sed -i s/a/b/ f", "git stash", "git diff > out.txt", "echo x >> src/a.js", "npm test > log.txt"]) assert.ok(checkWorkerCommand(cmd, "reviewer"), cmd);
  for (const cmd of ["git diff", "git status", "npm test", "node --test", "node .flow/lib/cli.mjs check", "npm test 2>&1", "npm test > /dev/null 2>&1", "git diff > .flow/runs/r1/diff.txt", "node -e \"console.log(1>0)\""]) assert.equal(checkWorkerCommand(cmd, "reviewer"), null, cmd);
  assert.equal(checkWorkerCommand("rm src/a.js", "implementer"), null);
});

test("the reviewer writes only in its run folder and temp", () => {
  assert.equal(checkReviewerWrite("C:\\p\\.flow\\runs\\r1\\review-report.md", RUN), null);
  assert.equal(checkReviewerWrite("C:\\Temp\\flow-r1\\shot.png", RUN), null);
  assert.ok(checkReviewerWrite("C:\\p\\src\\a.js", RUN));
  assert.ok(checkReviewerWrite("C:\\p\\.flow\\runs\\other\\x.md", RUN));
  assert.ok(checkWorkerCall({ role: "reviewer", run: RUN, path: "C:\\p\\src\\a.js", isWrite: true }));
  assert.equal(checkWorkerCall({ role: "implementer", run: RUN, path: "C:\\p\\src\\a.js", isWrite: true }), null);
  assert.equal(checkWorkerCall({ role: "reviewer", run: RUN, path: "C:\\p\\src\\a.js", isWrite: false }), null);
});

test("the receipt's terminal and the run's worker list identify the role", () => {
  assert.equal(findTerminal('{"ok":true,"result":{"dispatchId":"d","terminal":"term_1"}}'), "term_1");
  const dir = mkdtempSync(join(tmpdir(), "roles-"));
  try {
    writeCurrentRun(dir, RUN);
    setWorker(dir, { terminal: "term_1", dispatchId: "d1", role: "implementer" });
    setWorker(dir, { terminal: null, dispatchId: "d1", role: "reviewer" }); // reused session keeps its terminal
    assert.equal(roleOfTerminal(dir, "term_1"), "reviewer");
    assert.equal(roleOfTerminal(dir, "term_other"), null);
    assert.equal(roleOfTerminal(dir, undefined), null);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the real Claude hook gives a reviewer terminal reviewer rules and the coordinator its own", () => {
  const dir = mkdtempSync(join(tmpdir(), "roles-"));
  const call = (terminal, tool_name, tool_input) => spawnSync("node", [HOOK], {
    input: JSON.stringify({ tool_name, tool_input, cwd: dir }), encoding: "utf8",
    env: { ...process.env, CLAUDE_PROJECT_DIR: dir, ORCA_TERMINAL_HANDLE: terminal },
  }).stdout;
  try {
    writeCurrentRun(dir, { id: "r1", temp: join(dir, "t") });
    setWorker(dir, { terminal: "term_rev", dispatchId: "d2", role: "reviewer" });
    assert.match(call("term_rev", "Write", { file_path: join(dir, "src", "a.js") }), /"deny"/);
    assert.equal(call("term_rev", "Write", { file_path: join(dir, ".flow", "runs", "r1", "review-report.md") }), "");
    assert.match(call("term_rev", "Bash", { command: "git add -A" }), /"deny"/);
    assert.equal(call("term_rev", "Bash", { command: "orca goto http://localhost" }), "");
    assert.equal(call("term_coord", "Write", { file_path: join(dir, "src", "a.js") }), "");
    assert.match(call("term_coord", "Bash", { command: "orca orchestration worker-start --x" }), /"deny"/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
