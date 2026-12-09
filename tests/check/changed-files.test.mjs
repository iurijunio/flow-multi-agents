import assert from "node:assert/strict";
import { test } from "node:test";
import { parseStatus } from "../../src/check/changed-files.mjs";

test("status parsing keeps odd names, skips deleted files, follows renames", () => {
  const text = [" M a b.js", "?? café.js", " D gone.js", "R  new.js", "old.js", "A  last.js", ""].join("\0");
  assert.deepEqual(parseStatus(text), ["a b.js", "café.js", "new.js", "last.js"]);
});
