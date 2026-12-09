import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { HANDOFF_FILE, writeHandoff } from "../../src/run/handoff.mjs";
import { reportPath } from "../../src/run/paths.mjs";
import { newState, withClosed, writeState } from "../../src/run/state.mjs";

test("the handoff lists each stage as read, unreadable or not run", () => {
  const root = mkdtempSync(join(tmpdir(), "handoff-"));
  mkdirSync(join(root, ".flow", "runs", "r1"), { recursive: true });
  writeState(root, "r1", newState("bugfix", []));
  writeFileSync(reportPath(root, "r1", "implement"), "VERDICT: pass\nBLOCKING:\n- none\n");
  writeFileSync(reportPath(root, "r1", "review"), "no verdict here");
  writeHandoff(root, "r1");
  const text = readFileSync(join(root, HANDOFF_FILE), "utf8");
  assert.match(text, /- implement: pass/);
  assert.match(text, /- review: unreadable/);
  assert.match(text, /- fix: not run/);
});

test("closing twice keeps the first end time", () => {
  const first = withClosed({ startedAt: 1 });
  assert.equal(withClosed(first).closedAt, first.closedAt);
});
