import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { closeRun } from "../../src/run/close.mjs";
import { readCurrentRun } from "../../src/run/current-run.mjs";
import { createRun } from "../../src/run/new-run.mjs";
import { currentRunPath, runTempDir } from "../../src/run/paths.mjs";

test("close recovers from a corrupted current-run file", () => {
  const root = mkdtempSync(join(tmpdir(), "flow-close-"));
  try {
    mkdirSync(join(root, ".flow"));
    createRun(root, "t-bad");
    writeFileSync(currentRunPath(root), "{not json");
    assert.match(closeRun(root, "t-bad"), /corrupted and was cleared/);
    assert.equal(readCurrentRun(root), null);
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(runTempDir("t-bad"), { recursive: true, force: true });
  }
});
