import assert from "node:assert/strict";
import { test } from "node:test";
import { formatWarnings } from "../../src/check/check.mjs";
import { staticValueWarnings } from "../../src/check/static-values.mjs";
import { withFiles } from "./with-files.mjs";

test("fixed values warn in code, not in tests, comments or marked lines", () => {
  withFiles({
    "src/a.js": 'const a = "2026-12-10";\nconst b = "x"; // 2026-12-10\nconst c = "http://localhost:8080";\nconst d = "2020-01-01"; // static-ok: epoch of the data set\nconst e = 192.168.0.10;\n',
    "tests/a.test.js": 'const a = "2026-12-10";\n',
    "src/style.css": '#main { content: "2026-12-10" }\n',
    "src/b.js": 'const d = "C:\\\\data\\\\x";\nconst cfg = { port: 8080 };\n',
  }, (root, files) => {
    const found = staticValueWarnings(root, files);
    assert.deepEqual(found.map((line) => line.split(" - ")[0]), ["src/a.js:1", "src/a.js:3", "src/a.js:5", "src/style.css:1", "src/b.js:1", "src/b.js:2"]);
  });
});

test("warnings print the first 20 and a count", () => {
  assert.equal(formatWarnings([]), "");
  const text = formatWarnings(Array.from({ length: 22 }, (_, index) => `f:${index} - x`));
  assert.match(text, /static-ok: <reason>/);
  assert.match(text, /\.\.\. and 2 more/);
  assert.ok(!text.includes("f:21"));
});
