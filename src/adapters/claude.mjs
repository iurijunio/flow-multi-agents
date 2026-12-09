// Claude Code as coordinator: always-on rules file and a PreToolUse hook that blocks forbidden commands.
import { FLOW_DIR, LIB_DIR } from "../run/paths.mjs";
import { claudeUsage } from "../telemetry/claude.mjs";

const HOOK_SCRIPT = "adapters/claude-hook.mjs";
const HOOK_MATCHER = "Bash|PowerShell|Edit|Write";

export function withFlowHook(settings) {
  const command = `node "$CLAUDE_PROJECT_DIR/${FLOW_DIR}/${LIB_DIR}/${HOOK_SCRIPT}"`;
  // Drop any earlier flow hook (this script or an older location) so a reinstall leaves exactly one.
  const existing = (settings.hooks?.PreToolUse ?? []).filter((item) => !JSON.stringify(item).includes("claude-hook.mjs"));
  const entry = { matcher: HOOK_MATCHER, hooks: [{ type: "command", command }] };
  return { ...settings, hooks: { ...settings.hooks, PreToolUse: [...existing, entry] } };
}

export const claude = {
  roles: ["coordinator"],
  generatesFiles: true,
  guard: "PreToolUse hook (denies worker-start and other forbidden commands, asks on risky ones)",
  skillsDir: null,
  marker: null,
  usage: claudeUsage,
  probe: null,
  render: ({ body }) => ({ files: { ".claude/rules/flow.md": body }, merges: { ".claude/settings.json": withFlowHook } }),
};
