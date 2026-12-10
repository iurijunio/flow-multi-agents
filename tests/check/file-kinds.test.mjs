import assert from "node:assert/strict";
import { test } from "node:test";
import { isCommentLine, isHarnessFile, isMarkedLine, isTestFile } from "../../src/check/file-kinds.mjs";

test("test files are recognised by folder and by name", () => {
  for (const file of ["tests/a.js", "src/__tests__/a.ts", "a.test.mjs", "test_a.py", "x/conftest.py"]) assert.ok(isTestFile(file), file);
  for (const file of ["src/a.js", "src/latest.js", "docs/specs/a.md", "fixtures/a.json"]) assert.ok(!isTestFile(file), file);
});

test("the harness's installed files are skipped, the run's own files are not", () => {
  assert.ok(isHarnessFile(".flow/lib/check/a.mjs"));
  assert.ok(!isHarnessFile(".flow/runs/r1/review-report.md"));
  assert.ok(!isHarnessFile("src/.flow.js"));
});

test("a hash starts a comment in Python, not in a stylesheet", () => {
  assert.ok(isCommentLine("a.py", "  # note"));
  assert.ok(!isCommentLine("a.css", "#main { color: red }"));
  assert.ok(isCommentLine("a.css", "/* note */"));
  assert.ok(isCommentLine("a.mjs", "// note"));
});

test("a line is marked as a deliberate constant by its comment", () => {
  assert.ok(isMarkedLine('x = "2020-01-01" // static-ok: epoch'));
  assert.ok(!isMarkedLine('x = "2020-01-01"'));
});
