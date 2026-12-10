import assert from "node:assert/strict";
import { test } from "node:test";
import { secretProblems } from "../../src/check/secrets-in-text.mjs";
import { withFiles } from "./with-files.mjs";

const fake = (...parts) => parts.join(""); // built at run time so no real-looking secret sits in this file

test("token shapes, named secrets and account numbers are found, never echoed", () => {
  const key = fake("AKIA", "ABCDEFGHIJKLMNOP");
  withFiles({
    "src/a.js": `const k = "${key}";\nconst password = "hunter2hunter2";\nconst account = "123456789";\nconst t = "${fake("gh", "p_", "a".repeat(36))}";\n`,
    "docs/n.md": `-----BEGIN ${"RSA"} PRIVATE KEY-----\n`,
  }, (root, files) => {
    const found = secretProblems(root, files);
    assert.equal(found.length, 5);
    assert.ok(found.every((line) => !line.includes(key) && !line.includes("hunter2")));
  });
});

test("placeholders, environment reads, marked lines and tests are left alone", () => {
  withFiles({
    "src/a.js": 'const password = process.env.PASSWORD;\nconst token = "your-token-here";\nconst secret = "abcdefghijk"; // static-ok: public test vector\nconst apiKey = "<API_KEY>";\n',
    "tests/a.test.js": 'const password = "hunter2hunter2";\n',
  }, (root, files) => assert.deepEqual(secretProblems(root, files), []));
});
