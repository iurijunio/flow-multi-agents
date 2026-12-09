import assert from "node:assert/strict";
import { test } from "node:test";
import { ADAPTERS } from "../../src/adapters/index.mjs";
import { AGENT_IDENTITY } from "../../src/adapters/identity.mjs";
import { withFlowHook } from "../../src/adapters/claude.mjs";

test("a reinstall leaves exactly one flow hook, even over an older location", () => {
  const old = { hooks: { PreToolUse: [{ matcher: "Bash", hooks: [{ type: "command", command: 'node ".flow/lib/guard/claude-hook.mjs"' }] }, { matcher: "X", hooks: [] }] } };
  const once = withFlowHook(old);
  const twice = withFlowHook(once);
  assert.equal(JSON.stringify(twice).split("claude-hook.mjs").length, 2);
  assert.equal(twice.hooks.PreToolUse.length, 2);
  assert.match(JSON.stringify(twice), /adapters\/claude-hook\.mjs/);
});

test("every adapter that generates files has an agent identity for the guards", () => {
  for (const [name, adapter] of Object.entries(ADAPTERS)) if (adapter.generatesFiles) assert.ok(AGENT_IDENTITY[name], name);
});

test("the Claude probe runs only for a role with a model and reads the resolved model", () => {
  assert.equal(ADAPTERS.claude.probe({}, "T"), null);
  const [command, args] = ADAPTERS.claude.probe({ model: "haiku" }, "T");
  assert.equal(command, "claude");
  assert.ok(args.includes("haiku"));
  assert.equal(ADAPTERS.claude.resolvedModel('{"modelUsage":{"claude-haiku-5-5":{}}}'), "claude-haiku-5-5");
  assert.equal(ADAPTERS.claude.resolvedModel("not json"), null);
});
