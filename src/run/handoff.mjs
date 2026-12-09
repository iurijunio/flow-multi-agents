// .flow/handoff.md: where the last run stopped, for the next session. Rewritten at every close.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { FLOW_DIR, reportPath } from "./paths.mjs";
import { readState } from "./state.mjs";

export const HANDOFF_FILE = `${FLOW_DIR}/handoff.md`;

function verdictOf(root, id, stage) {
  const path = reportPath(root, id, stage);
  return existsSync(path) ? /^VERDICT:\s*(\w+)/im.exec(readFileSync(path, "utf8"))?.[1] ?? "unreadable" : "not run";
}

export function writeHandoff(root, id) {
  const state = readState(root, id);
  const stages = ["implement", "review", "fix"].map((stage) => `- ${stage}: ${verdictOf(root, id, stage)}`);
  const lines = [
    `# Handoff: run ${id} (${state.kind})`,
    state.worktree ? `Worktree: ${state.worktree.path} (branch feature/${id})` : "No worktree (bugfix).",
    ...stages,
    "Next: read docs/memory.md, ask the user whether to merge and remove the worktree, then `learn`.",
  ];
  writeFileSync(join(root, HANDOFF_FILE), `${lines.join("\n")}\n`);
  return `handoff written: ${HANDOFF_FILE}`;
}
