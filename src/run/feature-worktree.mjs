// A feature runs in its own Orca worktree and branch. Created once, when the run begins.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { run, tail } from "../proc.mjs";
import { FLOW_CLI, FLOW_DIR, LIB_DIR } from "./paths.mjs";

const REQUIRED = [join(FLOW_DIR, LIB_DIR, "cli.mjs"), join(".pi", "extensions", "flow-guard.ts")];

/** Returns { path, selector } of the new worktree. */
export function createFeatureWorktree(root, id) {
  const result = run("orca", ["worktree", "create", "--name", id, "--branch", `feature/${id}`, "--no-parent", "--json"], { cwd: root, timeoutMs: 300_000 });
  if (!result.ok) throw new Error(`worktree create failed: ${tail(result.output, 3)}`);
  const path = JSON.parse(result.stdout).result?.worktree?.path;
  if (!path) throw new Error("worktree create returned no path");
  return { path, selector: `path:${path}` };
}

/** Removes a worktree this harness just created and that holds no work. */
export function removeFeatureWorktree(root, worktree) {
  const result = run("orca", ["worktree", "rm", "--worktree", worktree.selector, "--force", "--delete-branch"], { cwd: root });
  return result.ok ? "" : `could not remove worktree ${worktree.path}: ${tail(result.output, 1)}`;
}

/** The harness files are untracked until committed, so a fresh worktree may lack them. */
export function missingHarness(worktreePath) {
  return REQUIRED.filter((file) => !existsSync(join(worktreePath, file)));
}

export const harnessAdvice = (missing) =>
  `the feature worktree lacks ${missing.join(", ")}; commit the harness files (git add .flow .pi .opencode .claude opencode.json) and start again. Check with: ${FLOW_CLI} preflight`;
