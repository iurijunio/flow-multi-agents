import assert from "node:assert/strict";
import { test } from "node:test";
import { runFileExposure } from "../../src/check/check.mjs";
import { personalDataProblems } from "../../src/check/personal-data.mjs";
import { ME, withFiles } from "./with-files.mjs";

test("home paths, user, host and e-mail are found, never echoed", () => {
  withFiles({
    "src/a.js": 'const p = "C:\\\\Users\\\\janedoe\\\\data";\n// ok: C:/Users/you/data and /home/<user>/x\n',
    "docs/n.md": "owner jane@example.org on JANE-PC\n",
    "tests/a.test.js": 'const p = "/home/janedoe/x";\n',
  }, (root, files) => {
    const found = personalDataProblems(root, files, ME);
    assert.equal(found.length, 4);
    assert.ok(found.every((line) => !/janedoe|jane@|JANE/.test(line.split(" - ")[1])));
    assert.ok(found.some((line) => line.startsWith("src/a.js:1")));
    assert.ok(!found.some((line) => line.includes("tests/")));
    assert.ok(!found.some((line) => line.startsWith("src/a.js:2")));
  });
});

test("routes and patterns that only look like home paths are left alone", () => {
  withFiles({
    "src/a.js": 'app.get("/home/dashboard");\nGET /api/Users/list\nx = "/home/bob/x"; // static-ok: documentation sample\nconst re = /^\\/home\\/[^/]+/;\nx = "^/home/[^/]+"\n',
  }, (root, files) => assert.deepEqual(personalDataProblems(root, files, { user: "", host: "", email: "" }), []));
});

test("a drive path is found whatever its case, and a git-bash style path too", () => {
  withFiles({ "src/a.js": 'a("c:\\\\users\\\\bob\\\\x");\nb("/c/Users/bob/x");\nc("/home/bob/x");\n' },
    (root, files) => assert.equal(personalDataProblems(root, files, { user: "", host: "", email: "" }).length, 3));
});

test("run files are scanned, specs excepted", () => {
  withFiles({
    ".flow/runs/r1/review-report.md": "see /home/janedoe/x\n",
    ".flow/runs/r1/review-spec.md": "see /home/janedoe/x\n",
  }, (root) => {
    const found = personalDataProblems(root, [".flow/runs/r1/review-report.md"], ME);
    assert.equal(found.length, 2); // the home path and the user name
    assert.ok(runFileExposure(root, "r1").every((line) => line.startsWith(".flow/runs/r1/review-report.md")));
  });
});
