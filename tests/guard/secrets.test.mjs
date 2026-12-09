import assert from "node:assert/strict";
import { test } from "node:test";
import { checkCoordinatorCommand, checkSecretPath, checkWorkerCommand } from "../../src/guard/rules.mjs";
import { isSecretPath, mentionsSecretFile } from "../../src/guard/secret-files.mjs";

test("secret files are recognised, samples and look-alikes are not", () => {
  for (const path of [".env", ".env.local", "a/b/.env.production", "C:\\p\\.env", "prod.env"]) assert.ok(isSecretPath(path), path);
  for (const path of [".env.example", ".env.sample", "src/env.mjs", "environment.ts", "docs/env.md", ".envrc"]) assert.ok(!isSecretPath(path), path);
});

test("a command that touches a secret file is caught, ordinary env use is not", () => {
  for (const cmd of ["cat .env", "type .env.local", "Get-Content .\\.env", "grep KEY ./app/.env", "source .env && run", "cat 'prod.env'", "cp .env /tmp/x"]) assert.ok(mentionsSecretFile(cmd), cmd);
  for (const cmd of ["cat .env.example", "node -e process.env.HOME", "npm run env", "git status", "ls environments"]) assert.ok(!mentionsSecretFile(cmd), cmd);
});

test("workers are denied, the coordinator is asked", () => {
  assert.ok(checkWorkerCommand("cat .env"));
  assert.equal(checkSecretPath(".env").effect, "deny");
  assert.equal(checkSecretPath(".env", "ask").effect, "ask");
  assert.equal(checkSecretPath(".env.example"), null);
  assert.equal(checkCoordinatorCommand("cat .env").effect, "ask");
});
