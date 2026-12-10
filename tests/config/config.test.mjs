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

const roles = (agent, model) => ({ coordinator: { agent: "claude" }, implementer: { agent, model }, reviewer: { agent: "opencode", model: "p/m" } });

test("defaults are filled and bad roles rejected", () => {
  const ok = config({ version: 2, roles: roles("pi", "p/m") });
  const bad = config({ version: 2, roles: roles("vim", "p/m") });
  const noSlash = config({ version: 2, roles: roles("pi", "model") });
  try {
    assert.equal(readConfig(ok.path).limits.maxFileLines, 500);
    assert.throws(() => readConfig(bad.path), /agent must be/);
    assert.throws(() => readConfig(noSlash.path), /provider\/model/);
  } finally {
    [ok, bad, noSlash].forEach((c) => c.done());
  }
});

test("an agent must support the role, and roles need different agents", () => {
  const base = { coordinator: { agent: "claude" }, implementer: { agent: "pi", model: "p/m" }, reviewer: { agent: "opencode", model: "p/m" } };
  const write = (roles) => config({ version: 2, roles });
  const cases = [
    [{ ...base, coordinator: { agent: "pi" } }, /no adapter for the coordinator role/],
  ];
  for (const [roles, expected] of cases) {
    const c = write(roles);
    try {
      assert.throws(() => readConfig(c.path), expected);
    } finally {
      c.done();
    }
  }
  const other = write({ ...base, coordinator: { agent: "other" } });
  try {
    assert.equal(readConfig(other.path).roles.coordinator.agent, "other");
  } finally {
    other.done();
  }
});

test("the researcher is optional, takes a model alias on Claude and is refused elsewhere", () => {
  const base = { coordinator: { agent: "claude" }, implementer: { agent: "pi", model: "p/m" }, reviewer: { agent: "opencode", model: "p/m" } };
  const cases = [
    [{ ...base }, null],
    [{ ...base, researcher: { agent: "claude", model: "haiku" } }, null],
    [{ ...base, researcher: { agent: "claude", model: "p/m" } }, /model alias/],
    [{ ...base, researcher: { agent: "claude" } }, /model alias/],
    [{ ...base, researcher: { agent: "pi", model: "p/m" } }, /no adapter for the researcher role/],
  ];
  for (const [roles, expected] of cases) {
    const c = config({ version: 2, roles });
    try {
      if (expected) assert.throws(() => readConfig(c.path), expected);
      else assert.ok(readConfig(c.path));
    } finally {
      c.done();
    }
  }
});

test("the researcher must use the coordinator's agent", () => {
  const roles = { coordinator: { agent: "other" }, implementer: { agent: "pi", model: "p/m" }, reviewer: { agent: "opencode", model: "p/m" }, researcher: { agent: "claude", model: "haiku" } };
  const c = config({ version: 2, roles });
  try {
    assert.throws(() => readConfig(c.path), /must equal roles.coordinator.agent/);
  } finally {
    c.done();
  }
});

test("any agent may be a worker, even without its own role file", () => {
  const c = config({ version: 2, roles: { coordinator: { agent: "claude" }, implementer: { agent: "claude", model: "sonnet" }, reviewer: { agent: "other", model: "any" } } });
  try {
    assert.equal(readConfig(c.path).roles.implementer.agent, "claude");
  } finally {
    c.done();
  }
});

test("OpenCode can implement and Pi can review, but OpenCode cannot play both roles", () => {
  const base = { coordinator: { agent: "claude" } };
  const ok = config({ version: 2, roles: { ...base, implementer: { agent: "opencode", model: "p/m" }, reviewer: { agent: "pi", model: "p/m" } } });
  const both = config({ version: 2, roles: { ...base, implementer: { agent: "opencode", model: "p/m" }, reviewer: { agent: "opencode", model: "p/m" } } });
  try {
    assert.equal(readConfig(ok.path).roles.implementer.agent, "opencode");
    assert.throws(() => readConfig(both.path), /different agent/);
  } finally {
    ok.done();
    both.done();
  }
});
