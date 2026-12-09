import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { install } from "../../src/install/install.mjs";
import { reportPath } from "../../src/run/paths.mjs";

const source = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

test("install generates files, keeps existing ones, hooks once", () => {
  const target = mkdtempSync(join(tmpdir(), "flow-test-"));
  try {
    writeFileSync(join(target, "opencode.json"), "{}\n");
    assert.equal(install(source, target).length, 1);
    install(source, target);
    const settings = JSON.parse(readFileSync(join(target, ".claude/settings.json"), "utf8"));
    assert.equal(settings.hooks.PreToolUse.length, 1);
    for (const file of [".opencode/agents/reviewer.md", ".claude/skills/flow/SKILL.md", ".claude/rules/flow.md", ".pi/APPEND_SYSTEM.md", ".pi/skills/surgical-change/SKILL.md", ".opencode/skills/architecture-review/SKILL.md"]) {
      assert.doesNotMatch(readFileSync(join(target, file), "utf8"), /\{\{/);
    }
    assert.doesNotMatch(readFileSync(join(target, ".flow/code-standards.md"), "utf8"), /ruff|pyproject/);
    const reviewer = readFileSync(join(target, ".opencode/agents/reviewer.md"), "utf8");
    const relative = reportPath(target, "x", "review").slice(target.length + 1).replaceAll("\\", "/");
    assert.ok(relative.startsWith(".flow/runs/"));
    assert.match(reviewer, /skill, resource: "\*", effect: deny/);
    assert.match(reviewer, /skill, resource: "caveman", effect: allow/);
    assert.match(reviewer, /resource: "\.flow\/runs\/\*", effect: allow/); // reviewer may write reports
  } finally {
    rmSync(target, { recursive: true, force: true });
  }
});
