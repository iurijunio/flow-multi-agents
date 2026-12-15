import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { artifactLines, closeRun } from "../../src/run/close.mjs";
import { readCurrentRun } from "../../src/run/current-run.mjs";
import { createRun } from "../../src/run/new-run.mjs";
import { readState, recordStage, writeState } from "../../src/run/state.mjs";
import { currentRunPath, reportPath, runTempDir } from "../../src/run/paths.mjs";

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

test("close refuses a pass without evidence until the user accepts it", () => {
  const root = mkdtempSync(join(tmpdir(), "flow-close-"));
  try {
    mkdirSync(join(root, ".flow"));
    createRun(root, "t-unverified");
    writeState(root, "t-unverified", recordStage(readState(root, "t-unverified"), { stage: "review", started: true, dispatchId: "ctx_1" }));
    writeFileSync(reportPath(root, "t-unverified", "review"), "VERDICT: pass\nBLOCKING:\n");
    assert.throws(() => closeRun(root, "t-unverified"), /no verified report for review/);
    assert.equal(readCurrentRun(root).id, "t-unverified");
    assert.match(closeRun(root, "t-unverified", { userApproved: true }), /removed/);
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(runTempDir("t-unverified"), { recursive: true, force: true });
  }
});

test("the artifact warning is cut at 15 and shows a failed check", () => {
  const files = Array.from({ length: 17 }, (_, index) => `var/${index}.log`);
  assert.equal(artifactLines({ files, error: null }).at(-1), "- and 2 more");
  assert.deepEqual(artifactLines({ files: [], error: null }), []);
  assert.match(artifactLines({ files: [], error: "no git" })[0], /not checked: no git/);
});
