import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { runDir } from "../../src/run/paths.mjs";
import { pruneRuns } from "../../src/run/prune.mjs";
import { newState, writeState } from "../../src/run/state.mjs";

test("only the latest run stays; the current one and folders without state are never touched", () => {
  const root = mkdtempSync(join(tmpdir(), "flow-prune-"));
  try {
    for (const [id, closedAt] of [["old", 1], ["latest", 2], ["now", undefined]]) {
      mkdirSync(runDir(root, id), { recursive: true });
      const stages = [{ stage: "implement", started: true, dispatchId: `ctx_${id}` }];
      writeState(root, id, { ...newState("feature"), stages, closedAt });
    }
    mkdirSync(runDir(root, "undated"), { recursive: true });
    writeState(root, "undated", { kind: "feature", stages: [] });
    mkdirSync(runDir(root, "notes"), { recursive: true });
    mkdirSync(runDir(root, "broken"), { recursive: true });
    writeFileSync(join(runDir(root, "broken"), "state.json"), "{");
    const warning = pruneRuns(root, "now");
    assert.match(warning, /unreadable state\): broken/);
    assert.match(warning, /worker-release --dispatch ctx_old$/);
    assert.equal(existsSync(runDir(root, "undated")), false);
    assert.deepEqual(["old", "latest", "now", "notes", "broken"].map((id) => existsSync(runDir(root, id))), [false, true, true, true, true]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
