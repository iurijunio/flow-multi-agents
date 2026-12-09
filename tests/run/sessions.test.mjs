import assert from "node:assert/strict";
import { test } from "node:test";
import { releasesStanding, remembersStanding, reusableDispatch } from "../../src/run/sessions.mjs";

test("feature reuses its own implementer, reviewer is always new", () => {
  const state = { kind: "feature", stages: [{ stage: "implement", dispatchId: "d-1" }] };
  assert.equal(reusableDispatch(state, "fix", null), "d-1");
  assert.equal(reusableDispatch(state, "review", null), null);
});

test("bugfix uses the standing session for implementer stages only", () => {
  const state = { kind: "bugfix", stages: [] };
  assert.equal(reusableDispatch(state, "implement", "d-9"), "d-9");
  assert.equal(reusableDispatch(state, "review", "d-9"), null);
  assert.equal(remembersStanding(state, "implement"), true);
  assert.equal(remembersStanding({ kind: "feature" }, "implement"), false);
});

test("releasing the standing worker forgets it", () => {
  assert.equal(releasesStanding("d-9", ["d-1", "d-9"]), true);
  assert.equal(releasesStanding(null, ["d-1"]), false);
});
