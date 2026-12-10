import assert from "node:assert/strict";
import { test } from "node:test";
import { missingChecksNotice, projectCommands, validateChecks } from "../../src/check/project-checks.mjs";

test("only an empty list is an undecided project", () => {
  assert.match(missingChecksNotice([]), /no project checks/);
  assert.equal(missingChecksNotice(["npm test"]), "");
  assert.equal(missingChecksNotice("none: documents only"), "");
});

test("none needs a reason and runs no command", () => {
  assert.deepEqual(projectCommands("none: documents only"), []);
  for (const bad of ["none", "none: ", "npm test", [""], [1], null]) assert.throws(() => validateChecks(bad), /checks must be/);
});
