// New scripts of a run that nothing in the project mentions: the usual shape of throwaway scaffolding.
import { statSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { run } from "../proc.mjs";
import { FLOW_DIR } from "../run/paths.mjs";
import { newFiles } from "./changed-files.mjs";
import { isTestFile } from "./file-kinds.mjs";
import { readLines } from "./read-lines.mjs";

const SCRIPT_EXTENSIONS = new Set([".py", ".js", ".mjs", ".cjs", ".ts", ".sh", ".ps1", ".bat", ".cmd", ".rb"]);
// Found by name, not by a mention: entry points and tool configs.
const BY_CONVENTION = /^(__init__|__main__|conftest|index|main|setup|manage|noxfile)$|\.(config|d)$/;
const THROWAWAY_NAME = /^(tmp|temp|debug|repro|scratch)[_.-]/i;
const KEEP_MARKER = /(#|\/\/|::|\bREM\b)\s*keep:\s*\S/i;
const HIDDEN_DIR = /(^|\/)\.[^/]+\//; // the harness and tool folders, CI and git hooks
// Where loose scripts pile up. Elsewhere frameworks load files by folder (migrations, routes).
const LOOSE_PLACE = /^(?:[^/]+$|(?:.*\/)?(?:scripts|tools)\/)/;

/** Mentioned by another file, tracked or new. Run files are not evidence: reports name what they made. */
function isMentioned(root, file, stem) {
  const result = run("git", ["grep", "--untracked", "-l", "-w", "-F", "-e", stem, "--", ".", `:(exclude)${FLOW_DIR}`, `:(exclude)${file}`], { cwd: root });
  return result.ok || result.stderr !== ""; // no match is silent; an error must not mark the file
}

function isScaffolding(root, file, since) {
  const extension = extname(file);
  const stem = basename(file, extension);
  if (!SCRIPT_EXTENSIONS.has(extension) || HIDDEN_DIR.test(file) || BY_CONVENTION.test(stem) || isTestFile(file)) return false;
  try {
    if (statSync(join(root, file)).mtimeMs < since) return false; // not touched since before the run
    if (readLines(root, file).some((line) => KEEP_MARKER.test(line))) return false;
    return THROWAWAY_NAME.test(stem) || (LOOSE_PLACE.test(file) && !isMentioned(root, file, stem));
  } catch {
    return false; // swallow: one odd file name must not hide the others
  }
}

/** Relative paths of the suspect files. An optional step: without git, nothing is listed. */
export function leftoverFiles(root, since = 0) {
  try {
    return newFiles(root).filter((file) => isScaffolding(root, file, since));
  } catch {
    return []; // swallow: the close gate must not block on a folder git cannot read
  }
}
