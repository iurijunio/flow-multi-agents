import assert from "node:assert/strict";
import { test } from "node:test";
import { sendArgs, workerStartArgs } from "../../src/run/start.mjs";

test("every worker is started kept open", () => {
  assert.ok(workerStartArgs({ agent: "pi", model: "p/m" }, "spec.md").includes("--keep-open"));
});


test("follow-ups go to the existing dispatch", () => {
  assert.deepEqual(sendArgs("d-1", "fix", "s.md").slice(0, 4), ["orchestration", "send", "--to", "dispatch:d-1"]);
});
