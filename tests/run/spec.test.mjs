import assert from "node:assert/strict";
import { test } from "node:test";
import { buildSpec } from "../../src/run/spec.mjs";

test("role text comes first when the tool has no role file", () => {
  assert.ok(buildSpec("/r", "x", "review", "do it", "You are the reviewer.").startsWith("You are the reviewer.\n\ndo it"));
  assert.ok(buildSpec("/r", "x", "review", "do it").startsWith("do it"));
});
