import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { leftoverFiles } from "../../src/check/leftover-files.mjs";
import { run } from "../../src/proc.mjs";

function project(files) {
  const root = mkdtempSync(join(tmpdir(), "flow-leftover-"));
  run("git", ["init", "-q"], { cwd: root });
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

test("only new scripts that nothing mentions, or with a throwaway name, are listed", () => {
  const root = project({
    "scripts/probe_feed.py": "print(1)\n",
    "scripts/check_bridge.py": "print(1)\n",
    "debug_orders.py": "print(1)\n",
    "scripts/manual_tool.py": "# keep: the owner runs it by hand\n",
    "tests/test_feed.py": "def test_a(): pass\n",
    "pkg/__init__.py": "",
    "app/migrations/0002_add_x.py": "x = 1\n",
    "vite.config.ts": "export default {};\n",
    "app/debug-dump.py": "x = 1\n",
    "README.md": "Run scripts/check_bridge.py. Once I used debug_orders.\n",
    ".flow/runs/r1/implement-report.md": "I wrote probe_feed.py\n",
  });
  try {
    assert.deepEqual(leftoverFiles(root).sort(), ["app/debug-dump.py", "debug_orders.py", "scripts/probe_feed.py"]);
    assert.deepEqual(leftoverFiles(root, Date.now() + 60_000), []);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
