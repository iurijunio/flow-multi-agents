import assert from "node:assert/strict";
import { test } from "node:test";
import { manualFileProblems } from "../../src/check/manual-files.mjs";
import { withFiles } from "./with-files.mjs";

test("a hand-made file the code reads needs a model beside it", () => {
  withFiles({
    ".gitignore": "settings.local.json\n.env\n",
    "src/a.js": 'read(".env");\nread("settings.local.json");\nread("data/out.json");\n',
  }, (root, files) => {
    const found = manualFileProblems(root, files);
    assert.equal(found.length, 2);
    assert.match(found[0], /\.env is created by hand.*\.env\.example/);
    assert.match(found[1], /settings\.local\.json.*settings\.local\.json\.example/);
  });
});

test("a model beside the file, a comment or a marked line satisfy the check", () => {
  withFiles({
    ".gitignore": ".env\nsettings.local.json\n",
    ".env.example": "KEY=\n",
    "settings.local.example.json": "{}\n",
    "src/a.js": 'read(".env");\nread("settings.local.json");\n// read(".secrets.json");\nread("other.local.json"); // static-ok: written by the app\n',
  }, (root, files) => assert.deepEqual(manualFileProblems(root, files), []));
});

test("an argument the command line cannot carry does not break the check", () => {
  withFiles({ "src/a.js": 'read("%APPDATA%/app/settings.local.json");\n' },
    (root, files) => assert.deepEqual(manualFileProblems(root, files), []));
});
