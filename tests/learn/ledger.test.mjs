import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { harvestSuggestions } from "../../src/learn/harvest.mjs";
import { learnReport } from "../../src/learn/learn.mjs";
import { openItems, readLedger, record, resolveItem } from "../../src/learn/ledger.mjs";

const project = () => {
  const root = mkdtempSync(join(tmpdir(), "ledger-"));
  mkdirSync(join(root, ".flow"));
  return root;
};
const note = (root, run, text = "Add a lint step.") => record(root, { agent: "implementer", kind: "suggest", text, run });

test("the same note in another run counts; in the same run it does not", () => {
  const root = project();
  assert.equal(note(root, "r1"), "new");
  assert.equal(note(root, "r1"), "same-run");
  assert.equal(note(root, "r2", "add a LINT step"), "repeat");
  assert.equal(readLedger(root, "implementer")[0].count, 2);
  assert.match(learnReport(root), /^CANDIDATE implementer \w{6} x2/);
});

test("resolving hides the note; a repeat reopens it", () => {
  const root = project();
  note(root, "r1");
  const { id } = openItems(root)[0];
  assert.throws(() => resolveItem(root, { agent: "implementer", id, status: "promoted", form: "magic" }), /form must be/);
  resolveItem(root, { agent: "implementer", id, status: "promoted", form: "check" });
  assert.equal(openItems(root).length, 0);
  note(root, "r2");
  assert.equal(openItems(root).length, 1);
});

test("report suggestions go to the agent of the stage", () => {
  const root = project();
  const report = { suggest: ["Add tests."] };
  assert.equal(harvestSuggestions(root, { run: "r1", stage: "review", report }), 1);
  assert.equal(readLedger(root, "reviewer").length, 1);
  assert.equal(harvestSuggestions(root, { run: "r1", stage: "nope", report }), 0);
});

test("unknown agent or kind is refused", () => {
  const root = project();
  assert.throws(() => record(root, { agent: "x", kind: "suggest", text: "t", run: "r" }), /agent must be/);
  assert.throws(() => record(root, { agent: "reviewer", kind: "x", text: "t", run: "r" }), /kind must be/);
});

test("a rejected note stays rejected when it repeats", () => {
  const root = project();
  note(root, "r1");
  const { id } = openItems(root)[0];
  resolveItem(root, { agent: "implementer", id, status: "rejected" });
  note(root, "r2");
  assert.equal(openItems(root).length, 0);
});
