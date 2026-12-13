import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { readConfig } from "../../src/config.mjs";
import { install } from "../../src/install/install.mjs";
import { ROLE_SKILLS } from "../../src/roles/roles.mjs";
import { roleText } from "../../src/run/start.mjs";

const source = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

test("every skill a spec points a worker to exists in the installed project", () => {
  const target = mkdtempSync(join(tmpdir(), "flow-skills-"));
  try {
    install(source, target);
    const config = readConfig(join(source, "harness.config.json"));
    for (const role of ["implementer", "reviewer"]) {
      const pattern = /The skills named above are files in (\S+);/.exec(roleText(target, config, role))[1];
      for (const name of ROLE_SKILLS[role]) assert.ok(existsSync(join(target, pattern.replace("<name>", name))), `${role}: ${name}`);
    }
  } finally {
    rmSync(target, { recursive: true, force: true });
  }
});
