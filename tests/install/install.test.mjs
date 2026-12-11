import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { execFileSync } from "node:child_process";
import { install } from "../../src/install/install.mjs";
import { reportPath } from "../../src/run/paths.mjs";

const source = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
/** A copy of the harness whose reviewer is OpenCode: the default reviewer is Pi, and the OpenCode files still need their test. */
function opencodeSource() {
  const copy = mkdtempSync(join(tmpdir(), "flow-src-"));
  for (const folder of ["src", "templates"]) cpSync(join(source, folder), join(copy, folder), { recursive: true });
  const config = JSON.parse(readFileSync(join(source, "harness.config.json"), "utf8"));
  config.roles.reviewer = { agent: "opencode", model: "opencode-go/deepseek-v4.1-flash", globalSkills: ["caveman"] };
  writeFileSync(join(copy, "harness.config.json"), JSON.stringify(config));
  return copy;
}
const read = (target, file) => readFileSync(join(target, file), "utf8");

test("install generates files, keeps existing ones, hooks once, one AGENTS.md block", () => {
  const target = mkdtempSync(join(tmpdir(), "flow-test-"));
  const source = opencodeSource();
  try {
    writeFileSync(join(target, "opencode.json"), "{}\n");
    writeFileSync(join(target, "AGENTS.md"), "# My project\n");
    assert.equal(install(source, target).length, 1);
    install(source, target);
    assert.equal(JSON.parse(read(target, ".claude/settings.json")).hooks.PreToolUse.length, 1);
    const files = [".opencode/agents/reviewer.md", ".flow/coordinator.md", ".claude/rules/flow.md", ".pi/APPEND_SYSTEM.md",
      ".pi/skills/surgical-change/SKILL.md", ".opencode/skills/architecture-review/SKILL.md", ".flow/skills/humanize.md"];
    for (const file of files) assert.doesNotMatch(read(target, file), /\{\{/, file);
    assert.doesNotMatch(read(target, ".flow/code-standards.md"), /ruff|pyproject/);
    assert.match(read(target, ".claude/rules/flow.md"), /\.flow\/coordinator\.md/);
    assert.ok(read(target, ".claude/rules/flow.md").length < 400);
    const agents = read(target, "AGENTS.md");
    assert.match(agents, /^# My project/);
    assert.equal(agents.split("flow:begin").length, 2);
    const researcher = read(target, ".claude/agents/researcher.md");
    assert.match(researcher, /^model: haiku$/m);
    assert.match(researcher, /tools: WebSearch, WebFetch, Read, Write/);
    assert.match(read(target, ".flow/coordinator.md"), /goes to your `researcher` agent/);
    assert.match(read(target, ".flow/skills/research.md"), /# Research/);
    const reviewer = read(target, ".opencode/agents/reviewer.md");
    assert.ok(reportPath(target, "x", "review").replaceAll("\\", "/").includes("/.flow/runs/"));
    assert.match(reviewer, /read, resource: "\*\.env", effect: deny/);
    assert.match(reviewer, /read, resource: "\*\.env\.example", effect: allow/);
    assert.match(reviewer, /skill, resource: "\*", effect: deny/);
    assert.match(reviewer, /skill, resource: "caveman", effect: allow/);
    assert.match(reviewer, /resource: "\.flow\/runs\/\*", effect: allow/); // reviewer may write reports
    assert.match(reviewer, /You are the reviewer/);
  } finally {
    rmSync(target, { recursive: true, force: true });
    rmSync(source, { recursive: true, force: true });
  }
});

test("update replaces a file that differs from the template; the default keeps it", () => {
  const target = mkdtempSync(join(tmpdir(), "flow-test-"));
  try {
    install(source, target);
    const file = join(target, ".flow", "coordinator.md");
    const original = readFileSync(file, "utf8");
    writeFileSync(file, "edited\n");
    assert.deepEqual(install(source, target), [file]);
    assert.equal(readFileSync(file, "utf8"), "edited\n");
    assert.deepEqual(install(source, target, { update: true }), [file]);
    assert.equal(readFileSync(file, "utf8"), original);
    assert.deepEqual(install(source, target, { update: true }), []);
  } finally {
    rmSync(target, { recursive: true, force: true });
  }
});

test("a reinstall, even with update, keeps the checks and limits the project decided", () => {
  const target = mkdtempSync(join(tmpdir(), "flow-test-"));
  try {
    install(source, target);
    const file = join(target, ".flow", "config.json");
    const config = { ...JSON.parse(readFileSync(file, "utf8")), checks: ["npm test"], limits: { maxFileLines: 300 } };
    writeFileSync(file, `${JSON.stringify(config, null, 2)}\n`);
    assert.deepEqual(install(source, target, { update: true }), []);
    assert.deepEqual(JSON.parse(readFileSync(file, "utf8")), config);
  } finally {
    rmSync(target, { recursive: true, force: true });
  }
});

test("reinstall keeps a \"none\" decision and rejects an invalid one before writing it", () => {
  const target = mkdtempSync(join(tmpdir(), "flow-test-"));
  try {
    install(source, target);
    const file = join(target, ".flow", "config.json");
    const save = (checks) => writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, "utf8")), checks }));
    save("none: documents only");
    install(source, target, { update: true });
    assert.equal(JSON.parse(readFileSync(file, "utf8")).checks, "none: documents only");
    save("npm test");
    assert.throws(() => install(source, target, { update: true }), /checks must be/);
  } finally {
    rmSync(target, { recursive: true, force: true });
  }
});

test("the installed check passes and warns while the project has no checks", () => {
  const target = mkdtempSync(join(tmpdir(), "flow-test-"));
  try {
    execFileSync("git", ["init", "-q"], { cwd: target });
    install(source, target);
    const output = execFileSync(process.execPath, [join(target, ".flow", "lib", "cli.mjs"), "check"], { cwd: target, encoding: "utf8" });
    assert.match(output, /^check ok/);
    assert.match(output, /warning: no project checks/);
  } finally {
    rmSync(target, { recursive: true, force: true });
  }
});
