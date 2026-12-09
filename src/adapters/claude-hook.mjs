// Claude Code PreToolUse hook.
import { readFileSync } from "node:fs";
import { checkCoordinatorCommand, checkSecretPath, checkWritePath } from "../guard/rules.mjs";

const { tool_input: input = {} } = JSON.parse(readFileSync(0, "utf8"));
const verdict = input.command ? checkCoordinatorCommand(input.command) : checkSecretPath(input.file_path ?? "", "ask") ?? checkWritePath(input.file_path ?? "");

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
