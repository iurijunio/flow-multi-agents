import assert from "node:assert/strict";
import { test } from "node:test";
import { parseReport, summarize } from "../../src/report/report.mjs";

test("summary carries blocking items and suggestions, not minor ones", () => {
  const report = parseReport("VERDICT: fail\nBLOCKING:\n- a.js:1 broken\nMINOR:\n- naming\nSUGGEST:\n- add a linter\n");
  const summary = summarize(report, "r.md");
  assert.match(summary, /blocking=1 minor=1/);
  assert.match(summary, /suggest: add a linter/);
  assert.doesNotMatch(summary, /naming/);
});

test("report without verdict is rejected", () => {
  assert.throws(() => parseReport("all good"));
});

test("empty items written in any common way are not suggestions", async () => {
  const { parseReport } = await import("../../src/report/report.mjs");
  const text = 'VERDICT: pass\nBLOCKING:\n- none\nMINOR:\n- None.\nSUGGEST:\n- "none"\n';
  assert.deepEqual(parseReport(text).suggest, []);
  assert.deepEqual(parseReport(text).minor, []);
});
