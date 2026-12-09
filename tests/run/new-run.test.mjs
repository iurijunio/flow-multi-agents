import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { closeRun } from "../../src/run/close.mjs";
import { readCurrentRun } from "../../src/run/current-run.mjs";
import { createRun } from "../../src/run/new-run.mjs";
import { runTempDir } from "../../src/run/paths.mjs";
import { readState } from "../../src/run/state.mjs";

test("one active run; close clears it and removes the run temp folder", () => {
  const root = mkdtempSync(join(tmpdir(), "flow-run-"));
  try {
    mkdirSync(join(root, ".flow"));
    assert.equal(createRun(root, "t-one"), "feature");
    assert.equal(readCurrentRun(root).id, "t-one");
    assert.throws(() => createRun(root, "t-two"), /still active/);
    assert.equal(readState(root, "t-one").stages.length, 0);
    closeRun(root, "t-one");
    assert.equal(readCurrentRun(root), null);
    assert.equal(existsSync(runTempDir("t-one")), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(runTempDir("t-one"), { recursive: true, force: true });
  }
});
