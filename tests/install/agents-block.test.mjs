import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { upsertAgentsBlock } from "../../src/install/agents-block.mjs";

test("the block is created, kept once, and rewritten in place", () => {
  const target = mkdtempSync(join(tmpdir(), "block-"));
  const path = join(target, "AGENTS.md");
  upsertAgentsBlock(target, [".pi", "x.json"]);
  upsertAgentsBlock(target, [".pi", "x.json"]);
  assert.equal(readFileSync(path, "utf8").split("flow:begin").length, 2);
  writeFileSync(path, `intro\n\n<!-- flow:begin -->\nold\n<!-- flow:end -->\n\noutro\n`);
  upsertAgentsBlock(target, [".pi", "x.json"]);
  const text = readFileSync(path, "utf8");
  assert.match(text, /^intro/);
  assert.match(text, /outro\n$/);
  assert.doesNotMatch(text, /old/);
});
