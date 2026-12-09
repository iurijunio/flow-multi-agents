import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { initDocs, listFeatures, newFeature, newTask } from "../../src/docs/scaffold.mjs";

function project() {
  const root = mkdtempSync(join(tmpdir(), "scaffold-"));
  cpSync("templates/docs", join(root, ".flow", "templates"), { recursive: true });
  return root;
}

test("initDocs creates the PRD and constitution once", () => {
  const root = project();
  assert.equal(initDocs(root).length, 3);
  assert.equal(initDocs(root).length, 0);
});

test("features and tasks are numbered folders and files", () => {
  const root = project();
  assert.equal(newFeature(root, "login"), "docs/features/001-login");
  assert.equal(newFeature(root, "export"), "docs/features/002-export");
  assert.ok(newTask(root, "001-login", "form").endsWith("001-form.md"));
  assert.ok(newTask(root, "001-login", "api").endsWith("002-api.md"));
  assert.ok(existsSync(join(root, "docs", "features", "001-login", "plan.md")));
  assert.match(listFeatures(root), /001-login: spec yes, plan yes, 2 task/);
});

test("rejects bad names, duplicates and unknown features", () => {
  const root = project();
  assert.throws(() => newFeature(root, "Bad Name"), /invalid name/);
  newFeature(root, "login");
  assert.throws(() => newFeature(root, "login"), /exists/);
  assert.throws(() => newTask(root, "009-nope", "x"), /unknown feature/);
  assert.throws(() => newTask(root, "../x", "x"), /invalid feature id/);
});

import { readFileSync } from "node:fs";
import { remember } from "../../src/docs/memory.mjs";

test("remember adds a line under its heading and refuses past the cap", () => {
  const root = project();
  initDocs(root);
  remember(root, "decision", "Use  SQLite.");
  remember(root, "lesson", "Run check before review.");
  const text = readFileSync(join(root, "docs", "memory.md"), "utf8");
  assert.ok(text.indexOf("- Use SQLite.") < text.indexOf("## Lessons"));
  assert.ok(text.trimEnd().endsWith("- Run check before review."));
  assert.throws(() => remember(root, "other", "x"), /kind must be/);
  for (let i = 0; i < 40; i += 1) try { remember(root, "lesson", `l${i}`); } catch { break; } // swallow: filling up to the cap
  assert.throws(() => remember(root, "lesson", "one more"), /is full/);
});

import { memoryStatus } from "../../src/docs/memory.mjs";

test("memory status numbers the lines and shows the space used", () => {
  const root = project();
  assert.match(memoryStatus(root), /does not exist/);
  initDocs(root);
  assert.match(memoryStatus(root), /^\d+\/40 lines\n {1}1\| # Project memory/);
});
