import assert from "node:assert/strict";
import { test } from "node:test";
import { stageRefusal } from "../../src/run/stages.mjs";

test("stages run in order, once", () => {
  const implemented = [{ stage: "implement", started: true }];
  assert.match(stageRefusal([], "review"), /requires/);
  assert.equal(stageRefusal(implemented, "review"), null);
  assert.match(stageRefusal(implemented, "implement"), /ask the user/);
});

test("a failed start is retried only with approval", () => {
  const failed = [{ stage: "implement", started: false }];
  assert.match(stageRefusal(failed, "implement"), /failed to start/);
  assert.equal(stageRefusal(failed, "implement", true), null);
});
