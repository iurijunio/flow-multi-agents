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

test("a pass without evidence is flagged, with evidence it is not", () => {
  const base = "VERDICT: pass\nBLOCKING:\n- none\nMINOR:\n- none\nSUGGEST:\n- none\n";
  assert.match(summarize(parseReport(base), "r.md"), /WARNING: pass without EVIDENCE/);
  const ok = parseReport("VERDICT: pass\nEVIDENCE: npm test -> 12 pass\n");
  assert.equal(ok.evidence, "npm test -> 12 pass");
  assert.doesNotMatch(summarize(ok, "r.md"), /WARNING/);
});

test("empty or placeholder evidence does not count", () => {
  assert.equal(parseReport("VERDICT: pass\nEVIDENCE:\nBLOCKING:\n- none\n").evidence, null);
  assert.equal(parseReport("VERDICT: pass\nEVIDENCE: <the command you ran>\n").evidence, null);
});

test("evidence may start on the lines below the heading; an empty section or placeholder is none", () => {
  const parsed = (body) => parseReport(`VERDICT: pass\n${body}\nBLOCKING:\n- none\n`).evidence;
  assert.equal(parsed("EVIDENCE:\n\n```\n$ npm test\nok\n```"), "$ npm test");
  assert.equal(parsed("EVIDENCE: npm test -> ok"), "npm test -> ok");
  assert.equal(parsed("EVIDENCE:"), null);
  assert.equal(parsed("EVIDENCE:\n<the command you ran>"), null);
});

test("only the first two suggestions are kept", () => {
  assert.deepEqual(parseReport("VERDICT: pass\nSUGGEST:\n- a\n- b\n- c\n").suggest, ["a", "b"]);
});
