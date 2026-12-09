import assert from "node:assert/strict";
import { test } from "node:test";
import { columnForStage } from "../../src/run/board.mjs";
import { workerStartArgs } from "../../src/run/start.mjs";

test("each stage moves the card to its column", () => {
  assert.equal(columnForStage("implement"), "in-progress");
  assert.equal(columnForStage("review"), "in-review");
  assert.equal(columnForStage("fix"), "in-progress");
  assert.equal(columnForStage("other"), null);
});

test("workers start in the feature worktree, or the current one", () => {
  const args = (selector) => workerStartArgs({ agent: "pi", model: "p/m" }, "s.md", selector);
  assert.equal(args("path:/wt")[args("path:/wt").indexOf("--worktree") + 1], "path:/wt");
  assert.equal(args()[args().indexOf("--worktree") + 1], "current");
});

import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readConfig } from "../../src/config.mjs";
import { missingHarness, parseWorktreePath } from "../../src/run/feature-worktree.mjs";
import { newState, withWorktree } from "../../src/run/state.mjs";

test("the worktree path is read from the create output, or null", () => {
  assert.equal(parseWorktreePath('{"result":{"worktree":{"path":"C:/w"}}}'), "C:/w");
  assert.equal(parseWorktreePath("not json"), null);
  assert.equal(parseWorktreePath("{}"), null);
});

test("a worktree without the harness files is reported", () => {
  const dir = mkdtempSync(join(tmpdir(), "wt-"));
  assert.ok(missingHarness(dir, CONFIG).length >= 5);
  mkdirSync(join(dir, ".flow"), { recursive: true });
  writeFileSync(join(dir, ".flow", "config.json"), "{}");
  assert.ok(!missingHarness(dir, CONFIG).some((file) => file.endsWith("config.json")));
});

test("withWorktree keeps only path and selector", () => {
  const state = withWorktree(newState("feature", []), { path: "/w", selector: "path:/w", extra: 1 });
  assert.deepEqual(state.worktree, { path: "/w", selector: "path:/w" });
});

const CONFIG = readConfig("harness.config.json");
