import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { SKILLS } from "../../src/install/skills.mjs";

const mentioned = (file) => [...readFileSync(file, "utf8").matchAll(/`([a-z]+(?:-[a-z]+)+)` skill/g)].map((m) => m[1]);
const has = (skill, dir) => SKILLS[skill]?.includes(dir);

test("every skill a role prompt names is installed for that agent", () => {
  for (const skill of mentioned("templates/implementer.md")) assert.ok(has(skill, ".pi/skills"), skill);
  for (const skill of mentioned("templates/reviewer.md")) assert.ok(has(skill, ".opencode/skills"), skill);
});

test("the implementer never receives the browser skill", () => {
  assert.equal(has("browser-test", ".pi/skills"), false);
});
