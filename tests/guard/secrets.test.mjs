import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { HOOK_MATCHER } from "../../src/adapters/claude.mjs";
import { checkCoordinatorCommand, checkSecretPath, checkWorkerCommand } from "../../src/guard/rules.mjs";
import { SECRET_ALLOW_GLOBS, SECRET_DENY_GLOBS, globToRegex, isSecretPath, mentionsSecretFile } from "../../src/guard/secret-files.mjs";

const HOOK = join(import.meta.dirname, "..", "..", "src", "adapters", "claude-hook.mjs");
const hook = (toolInput) => spawnSync("node", [HOOK], { input: JSON.stringify({ tool_input: toolInput }), encoding: "utf8" }).stdout;

test("secret files are recognised, samples and look-alikes are not", () => {
  for (const path of [".env", ".env.local", "a/b/.env.production", "C:\\p\\.env", "prod.env", "config.env.ts", ".ENV", ".env.local.example", ".env.", ".env ", ".env::$DATA", "C:\\p\\.env::$DATA"]) assert.ok(isSecretPath(path), path);
  for (const path of [".env.example", ".env.sample", "src/env.mjs", "environment.ts", "docs/env.md", ".envrc"]) assert.ok(!isSecretPath(path), path);
});

test("the globs given to OpenCode and the checks used by the guards agree", () => {
  const verdict = (name) => SECRET_ALLOW_GLOBS.some((g) => globToRegex(g).test(name)) ? false : SECRET_DENY_GLOBS.some((g) => globToRegex(g).test(name));
  for (const name of [".env", ".env.local", "prod.env", "config.env.ts", "prod.env.local", ".env.example", ".env.local.example", "env.md", "x.envrc", ".env."]) {
    assert.equal(verdict(name), isSecretPath(name), name);
  }
});

test("a command that touches a secret file is caught", () => {
  const cmds = ["cat .env", "type .env.local", "Get-Content .\\.env", "grep KEY ./app/.env", "source .env && run", "cat<.env", "Get-Content .env,x", "echo `cat .env`", "cat .e*", "cat .en?", "cat a/prod.env", "cp .env /tmp/x", "cat \\.env", "cat .??v", "cat .*v", "cat .[e]nv", "Get-Content *.env", "Get-Content *env", "type .env.", "Get-Content .env::$DATA"];
  for (const cmd of cmds) assert.ok(mentionsSecretFile(cmd, tmpdir()), cmd);
});

test("ordinary use of the word env is not caught", () => {
  const cmds = ["cat .env.example", "node -e process.env.HOME", "grep -rn process.env src", 'rg "process.env" src', 'rg "\\.env" src', "npm run env", "git status", "ls environments", "git add *", "ls src/*.mjs", "ls .*"];
  for (const cmd of cmds) assert.ok(!mentionsSecretFile(cmd, tmpdir()), cmd);
});

test("a bare <name>.env counts only when the file exists", () => {
  const dir = mkdtempSync(join(tmpdir(), "sec-"));
  try {
    assert.ok(!mentionsSecretFile("cat prod.env", dir));
    writeFileSync(join(dir, "prod.env"), "K=1");
    assert.ok(mentionsSecretFile("cat prod.env", dir));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("workers are denied, the coordinator is asked", () => {
  assert.ok(checkWorkerCommand("cat .env"));
  assert.equal(checkSecretPath(".env").effect, "deny");
  assert.equal(checkSecretPath(".env", "ask").effect, "ask");
  assert.equal(checkSecretPath(".env.example"), null);
  assert.equal(checkCoordinatorCommand("cat .env").effect, "ask");
});

test("the Claude hook asks for Read and Grep on a secret, passes the rest, and watches those tools", () => {
  assert.match(hook({ file_path: ".env" }), /"permissionDecision":"ask"/);
  assert.match(hook({ path: ".env" }), /"permissionDecision":"ask"/);
  assert.equal(hook({ file_path: ".env.example" }), "");
  assert.equal(hook({}), "");
  for (const tool of ["Read", "Grep", "Edit", "Write", "Bash", "PowerShell"]) assert.ok(HOOK_MATCHER.split("|").includes(tool), tool);
});

test("the Claude hook asks to write global agent config but lets it be read", () => {
  const path = "C:\\Users\\someone\\.claude\\standards\\code-standards.md";
  const decision = (tool_name) => spawnSync("node", [HOOK], { input: JSON.stringify({ tool_name, tool_input: { file_path: path } }), encoding: "utf8" }).stdout;
  assert.match(decision("Write"), /"ask"/);
  assert.match(decision("Edit"), /"ask"/);
  assert.equal(decision("Read"), "");
});
