import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { readConfig } from "../../src/config.mjs";

function config(body) {
  const dir = mkdtempSync(join(tmpdir(), "flow-cfg-"));
  const path = join(dir, "c.json");
  writeFileSync(path, JSON.stringify(body));
  return { path, done: () => rmSync(dir, { recursive: true, force: true }) };
}

const roles = (agent, model) => ({ implementer: { agent, model }, reviewer: { agent: "opencode", model: "p/m" } });

test("defaults are filled and bad roles rejected", () => {
  const ok = config({ version: 1, roles: roles("pi", "p/m") });
  const bad = config({ version: 1, roles: roles("vim", "p/m") });
  const noSlash = config({ version: 1, roles: roles("pi", "model") });
  try {
    assert.equal(readConfig(ok.path).limits.maxFileLines, 500);
    assert.throws(() => readConfig(bad.path), /agent must be/);
    assert.throws(() => readConfig(noSlash.path), /provider\/model/);
  } finally {
    [ok, bad, noSlash].forEach((c) => c.done());
  }
});
