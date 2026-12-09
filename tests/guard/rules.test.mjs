import assert from "node:assert/strict";
import { test } from "node:test";
import { checkCoordinatorCommand, checkWorkerCommand, checkWritePath } from "../../src/guard/rules.mjs";

test("coordinator cannot bypass the flow CLI", () => {
  assert.equal(checkCoordinatorCommand("orca orchestration worker-start --agent pi").effect, "deny");
  assert.equal(checkCoordinatorCommand("orca terminal create --command opencode").effect, "ask");
  assert.equal(checkCoordinatorCommand("node .flow/lib/cli.mjs preflight"), null);
  assert.equal(checkCoordinatorCommand("orca orchestration send --to dispatch:d-1"), null);
});

test("coordinator cannot approve worker prompts", () => {
  assert.equal(checkCoordinatorCommand("orca orchestration approve --dispatch d --prompt p").effect, "ask");
  assert.equal(checkCoordinatorCommand("orca orchestration deny --dispatch d --prompt p --reason r"), null);
});

test("keeping workers open is allowed", () => {
  assert.equal(checkCoordinatorCommand("orca orchestration worker-keep-open --dispatch d-1"), null);
});

test("workers cannot commit or delegate", () => {
  assert.ok(checkWorkerCommand("git commit -m x"));
  assert.ok(checkWorkerCommand("cd a && opencode run hi"));
  assert.equal(checkWorkerCommand("orca orchestration send --type worker_done --task-id t --dispatch-id d"), null);
  assert.equal(checkWorkerCommand("orca orchestration brief --dispatch ctx_1"), null);
  assert.ok(checkWorkerCommand("orca orchestration dispatch --task t"));
});

test("workers cannot drive the browser, but may read its config", () => {
  assert.ok(checkWorkerCommand("orca screenshot --url http://localhost"));
  assert.ok(checkWorkerCommand("npx playwright test"));
  assert.ok(checkWorkerCommand("orca eval --page p --expression 1"));
  assert.equal(checkWorkerCommand("orca orchestration check --run r"), null);
  assert.equal(checkWorkerCommand("cat playwright.config.ts"), null);
});

test("global config writes ask, project writes pass", () => {
  assert.ok(checkWritePath("C:\\Users\\x\\.config\\opencode\\opencode.json"));
  assert.equal(checkWritePath("C:\\Users\\x\\proj\\.claude\\settings.json"), null);
});
