import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { countLines, oversizedFiles } from "../../src/check/check.mjs";

test("a file of exactly the limit passes", () => {
  assert.equal(countLines("a\nb\n"), 2);
  assert.equal(countLines("a\nb"), 2);
});

test("only code files over the limit are reported", () => {
  const root = mkdtempSync(join(tmpdir(), "flow-check-"));
  try {
    writeFileSync(join(root, "big.js"), "x\n".repeat(10));
    writeFileSync(join(root, "small.js"), "x\n");
    writeFileSync(join(root, "notes.md"), "x\n".repeat(10));
    assert.deepEqual(oversizedFiles(root, ["big.js", "small.js", "notes.md"], 5), ["big.js: 10 lines (max 5)"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

