import assert from "node:assert/strict";
import { test } from "node:test";
import { markerOf } from "../../src/adapters/index.mjs";
import { opencode } from "../../src/adapters/opencode.mjs";

const template = (name, vars) => JSON.stringify({ name, ...vars });
const render = (role) => JSON.parse(opencode.render({ role, roleConfig: { model: "p/m" }, body: "BODY", template }).files[`.opencode/agents/${role}.md`]);

test("the implementer agent edits and runs commands but cannot commit, delegate or browse", () => {
  const agent = render("implementer");
  assert.match(agent.editRules, /edit, resource: "\*", effect: allow/);
  assert.match(agent.editRules, /"\.flow\/\*", effect: deny[\s\S]*"\.flow\/runs\/\*", effect: allow[\s\S]*state\.json", effect: deny/);
  assert.match(agent.shellRules, /shell, resource: "\*", effect: allow/);
  for (const denied of ["git commit*", "git push*", "orca orchestration worker-start*", "orca goto *", "claude *", "* git commit*", "*;git commit*", "*&git commit*", "* claude *"]) {
    assert.match(agent.shellRules, new RegExp(`resource: "${denied.replace(/[*]/g, "\\*")}", effect: deny`), denied);
  }
  assert.ok(agent.shellRules.indexOf('"*", effect: allow') < agent.shellRules.indexOf("git commit*"), "last match wins: denies come after the allow");
});

test("the reviewer agent still writes only reports and allows only listed commands", () => {
  const agent = render("reviewer");
  assert.match(agent.editRules, /"\*", effect: deny[\s\S]*\.flow\/runs\/\*", effect: allow/);
  assert.match(agent.shellRules, /shell, resource: "\*", effect: deny/);
  assert.match(agent.shellRules, /orca goto \*", effect: allow/);
});

test("the guard marker follows the role and exists only for a role the adapter owns", () => {
  const config = { roles: { coordinator: { agent: "claude" }, implementer: { agent: "opencode", model: "p/m" }, reviewer: { agent: "other", model: "m" } } };
  assert.equal(markerOf(config, "implementer"), ".opencode/agents/implementer.md");
  assert.equal(markerOf(config, "reviewer"), null); // "other" has no guard files
});
