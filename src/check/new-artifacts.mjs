// Files a run wrote in the project that are not its delivery: logs, data, evidence dumps.
import { statSync } from "node:fs";
import { join } from "node:path";
import { run } from "../proc.mjs";
import { newFiles } from "./changed-files.mjs";
import { isCode, isDoc, isInHiddenDir } from "./file-kinds.mjs";

// Dependencies and caches: thousands of files that no run "leaves behind".
const GENERATED_DIRS = ["node_modules", "__pycache__", "venv", "dist", "build", "target", "bin", "obj"];
const GENERATED_DIR = new RegExp(`(^|/)(${GENERATED_DIRS.join("|")})/`);

function ignoredFiles(root) {
  const excludes = [...GENERATED_DIRS, ".*"].map((dir) => `:(exclude,glob)**/${dir}/**`);
  const result = run("git", ["ls-files", "-z", "--others", "--ignored", "--exclude-standard", "--", ".", ...excludes], { cwd: root, raw: true });
  if (!result.ok) throw new Error(`git ls-files failed: ${result.stderr}`);
  return result.stdout.split("\0").filter(Boolean);
}

// An ignored file is never delivery, whatever its extension; a new tracked candidate may be.
const untrackedExtras = (root) => newFiles(root).filter((file) => !isCode(file) && !isDoc(file));

function writtenSince(root, file, since) {
  try {
    return statSync(join(root, file)).mtimeMs >= since;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return false; // swallow: a file that vanished was not left behind
  }
}

/** `{ files, error }`: relative paths, sorted. An optional step: a failure is returned to be shown. */
export function newArtifacts(root, since = 0) {
  try {
    const files = [...new Set([...untrackedExtras(root), ...ignoredFiles(root)])]
      .filter((file) => !isInHiddenDir(file) && !GENERATED_DIR.test(file) && writtenSince(root, file, since))
      .sort();
    return { files, error: null };
  } catch (error) {
    return { files: [], error: error.message };
  }
}
