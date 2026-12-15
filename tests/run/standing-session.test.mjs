import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { standingSessionPath } from "../../src/run/paths.mjs";
import { clearStandingSession, readStandingDispatch, readStandingSession, writeStandingSession } from "../../src/run/standing-session.mjs";

test("standing session round trip, absence and corruption", () => {
  const root = mkdtempSync(join(tmpdir(), "flow-stand-"));
  try {
    mkdirSync(join(root, ".flow"));
    assert.equal(readStandingDispatch(root), null);
    writeStandingSession(root, { dispatchId: "d-3", agent: "a", model: "m", runs: ["r1"] });
    assert.equal(readStandingDispatch(root), "d-3");
    assert.deepEqual(readStandingSession(root).runs, ["r1"]);
    clearStandingSession(root);
    assert.equal(readStandingDispatch(root), null);
    writeFileSync(standingSessionPath(root), JSON.stringify({ version: 99 }));
    assert.throws(() => readStandingDispatch(root), /unsupported format version/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
