import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { ROLE_SKILLS } from "../../src/roles/roles.mjs";

const TEMPLATES = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "templates", "skills");
const mentioned = (file) => [...readFileSync(file, "utf8").matchAll(/`([a-z]+(?:-[a-z]+)+)` skill/g)].map((m) => m[1]);

test("every skill a role prompt names is a skill of that role", () => {
  for (const role of ["implementer", "reviewer"]) {
    for (const skill of mentioned(`templates/roles/${role}.md`)) assert.ok(ROLE_SKILLS[role].includes(skill), `${role}: ${skill}`);
  }
});

test("the browser skill belongs to the reviewer only", () => {
  assert.ok(!ROLE_SKILLS.implementer.includes("browser-test"));
  assert.ok(ROLE_SKILLS.reviewer.includes("browser-test"));
});

test("every skill a role lists has a template", () => {
  for (const names of Object.values(ROLE_SKILLS)) for (const name of names) assert.ok(existsSync(join(TEMPLATES, `${name}.md`)), name);
});
