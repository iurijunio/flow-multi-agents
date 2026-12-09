import assert from "node:assert/strict";
import { test } from "node:test";
import { summarizeWorkers } from "../../src/run/workers.mjs";

test("only this run's workers are listed, with state and liveness", () => {
  const output = [
    "dispatchId=ctx_1 taskId=t1 state=running liveness=live agent=pi terminal=x",
    "dispatchId=ctx_9 taskId=t9 state=succeeded liveness=live agent=opencode terminal=y",
  ].join("\n");
  assert.deepEqual(summarizeWorkers(output, ["ctx_1"]), ["dispatchId=ctx_1 agent=pi state=running liveness=live"]);
});
