import { run } from "../proc.mjs";

// `-z` output: "XY path\0" entries; a rename or copy is followed by its old path as its own entry.
export const parseStatus = (text) => statusEntries(text).filter(({ status }) => !status.includes("D")).map(({ path }) => path);

function statusEntries(text) {
  const entries = text.split("\0").filter(Boolean);
  const files = [];
  for (let index = 0; index < entries.length; index += 1) {
    const status = entries[index].slice(0, 2);
    const path = entries[index].slice(3);
    if (/[RC]/.test(status)) index += 1; // skip the old path
    files.push({ status, path });
  }
  return files;
}

// `git status` also works in a repository without commits and lists untracked files.
export const changedFiles = (root) => parseStatus(gitStatus(root));

/** Files git did not have before: untracked, or added and not committed. */
export const newFiles = (root) => statusEntries(gitStatus(root)).filter(({ status }) => status === "??" || status.startsWith("A")).map(({ path }) => path);

function gitStatus(root) {
  const result = run("git", ["status", "--porcelain=v1", "-z", "--untracked-files=all"], { cwd: root, raw: true });
  if (!result.ok) throw new Error(`git status failed: ${result.stderr}`);
  return result.stdout;
}
