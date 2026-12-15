import assert from "node:assert/strict";
import { test } from "node:test";
import { nextStanding, releasesStanding, remembersStanding, retirement, reusableDispatch } from "../../src/run/sessions.mjs";

const role = { agent: "a", model: "m" };
const standing = { dispatchId: "d-9", agent: "a", model: "m", runs: ["r1"] };
const run = { id: "r2", role };

test("feature reuses its own implementer, reviewer is always new", () => {
  const state = { kind: "feature", stages: [{ stage: "implement", dispatchId: "d-1" }] };
  assert.equal(reusableDispatch(state, "fix", null, run), "d-1");
  assert.equal(reusableDispatch(state, "review", null, run), null);
});

test("bugfix uses the standing session for implementer stages only", () => {
  const state = { kind: "bugfix", stages: [] };
  assert.equal(reusableDispatch(state, "implement", standing, run), "d-9");
  assert.equal(reusableDispatch(state, "review", standing, run), null);
  assert.equal(remembersStanding(state, "implement"), true);
  assert.equal(remembersStanding({ kind: "feature" }, "implement"), false);
});

test("releasing the standing worker forgets it", () => {
  assert.equal(releasesStanding("d-9", ["d-1", "d-9"]), true);
  assert.equal(releasesStanding(null, ["d-1"]), false);
});

test("the standing session is replaced on a new model or after three runs, never mid-run", () => {
  const full = { ...standing, runs: ["r1", "r2", "r3"] };
  const changed = { agent: "a", model: "other" };
  assert.match(retirement(full, { id: "r4", role }), /3 runs/);
  assert.equal(retirement(full, { id: "r3", role: changed }), null);
  assert.match(retirement(standing, { id: "r2", role: changed }), /changed/);
  assert.match(retirement({ dispatchId: "old", runs: [] }, run), /changed/); // file from before the fields
  assert.deepEqual(nextStanding(standing, { ...run, dispatchId: "d-9" }).runs, ["r1", "r2"]);
  assert.deepEqual(nextStanding(full, { ...run, dispatchId: "d-10" }).runs, ["r2"]);
});
