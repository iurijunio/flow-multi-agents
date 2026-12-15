import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { newArtifacts } from "../../src/check/new-artifacts.mjs";

test("lists new logs and ignored files, not the delivery, caches or older files", () => {
  const root = mkdtempSync(join(tmpdir(), "flow-art-"));
  const put = (file, text = "x") => writeFileSync(join(root, file), text);
  try {
    execFileSync("git", ["init", "-q"], { cwd: root });
    for (const dir of ["var", "node_modules", ".venv", "src"]) mkdirSync(join(root, dir));
    put(".gitignore", "var/\nnode_modules/\n.venv/\n*.log\n");
    for (const file of ["var/ac18.json", "var/probe.py", "run.log", "data.csv", "src/app.py", "notes.md", "node_modules/a.txt", ".venv/b.txt", "old.csv"]) put(file);
    for (const file of ["old.csv", ".gitignore"]) utimesSync(join(root, file), new Date(0), new Date(0));
    assert.deepEqual(newArtifacts(root, Date.now() - 60_000).files, ["data.csv", "run.log", "var/ac18.json", "var/probe.py"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
