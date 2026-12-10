// Claude Code PreToolUse hook.
import { readFileSync } from "node:fs";
import { checkCoordinatorCommand, checkSecretPath, checkWritePath } from "../guard/rules.mjs";

const { tool_name: tool = "", tool_input: input = {} } = JSON.parse(readFileSync(0, "utf8"));
const WRITES = ["Write", "Edit", "MultiEdit", "NotebookEdit"]; // reading global config (e.g. the user's own standards) is free
const path = input.file_path ?? input.path ?? ""; // Grep passes `path`, Read and Write `file_path`
const verdict = input.command ? checkCoordinatorCommand(input.command) : checkSecretPath(path, "ask") ?? (WRITES.includes(tool) ? checkWritePath(path) : null);

if (verdict) {
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: verdict.effect,
        permissionDecisionReason: verdict.reason,
      },
    }),
  );
}
