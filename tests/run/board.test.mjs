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
