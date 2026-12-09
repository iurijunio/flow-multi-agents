// Claude Code PreToolUse hook.
import { readFileSync } from "node:fs";
import { checkCoordinatorCommand, checkSecretPath, checkWritePath } from "../guard/rules.mjs";

const { tool_input: input = {} } = JSON.parse(readFileSync(0, "utf8"));
const path = input.file_path ?? input.path ?? ""; // Grep passes `path`, Read and Write `file_path`
const verdict = input.command ? checkCoordinatorCommand(input.command) : checkSecretPath(path, "ask") ?? checkWritePath(path);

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
