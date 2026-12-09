import assert from "node:assert/strict";
import { test } from "node:test";
import { findDispatchId, summarizeReceipt } from "../../src/run/receipt.mjs";

const receipt = JSON.stringify({ ok: true, result: { dispatchId: "ctx_1", state: "starting", agent: "pi", model: "p/m", screen: "x".repeat(5000) } });

test("receipt is reduced to a short summary and the dispatch id", () => {
  const output = `${receipt}\nwarning: agent_not_ready: wait`;
  assert.equal(findDispatchId(output), "ctx_1");
  assert.equal(summarizeReceipt(output), "dispatch=ctx_1 state=starting agent=pi model=p/m\nwarning: agent_not_ready: wait");
});

test("plain text falls back to a pattern and a tail", () => {
  assert.equal(findDispatchId("dispatchId: d-7"), "d-7");
  assert.equal(findDispatchId("nothing"), null);
  assert.equal(summarizeReceipt("a\nb"), "a\nb");
});
