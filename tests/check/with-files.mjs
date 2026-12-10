// Shared by the check tests: a temporary git repository holding the given files.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export function withFiles(files, body) {
  const root = mkdtempSync(join(tmpdir(), "flow-static-"));
  try {
    execFileSync("git", ["init", "-q"], { cwd: root });
    for (const [name, text] of Object.entries(files)) {
      mkdirSync(dirname(join(root, name)), { recursive: true });
      writeFileSync(join(root, name), text);
    }
    body(root, Object.keys(files));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

export const ME = { user: "janedoe", host: "JANE-PC", email: "jane@example.org" };
