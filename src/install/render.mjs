// Generates the per-agent files from the single config.
import { BROWSER_COMMANDS } from "../guard/browser-commands.mjs";
import { REPORT_SHAPE } from "../report/report.mjs";
import { FLOW_CLI, FLOW_DIR, HOOK_SCRIPT, LIB_DIR, RULES_FILE } from "../run/paths.mjs";

const REVIEWER_COMMANDS = [
  "orca orchestration *", "orca skills *", ...BROWSER_COMMANDS.map((command) => `orca ${command} *`),
  "git status*", "git diff*", "git log*", "git show*", "npm test*", "npm run test*", "node --test*",
  `${FLOW_CLI} check*`,
];

// The global opencode-snip plugin may prefix commands with `snip`.
function shellRules() {
  return REVIEWER_COMMANDS.flatMap((command) => [command, `snip ${command}`])
    .map((resource) => `  - { action: shell, resource: "${resource}", effect: allow }`)
    .join("\n");
}

export function renderTemplate(template, variables = {}) {
  const all = { flowCli: FLOW_CLI, rulesFile: RULES_FILE, reportShape: REPORT_SHAPE, ...variables };
  return template.replace(/\{\{(\w+)\}\}/g, (_, name) => {
    if (!(name in all)) throw new Error(`unknown template variable: ${name}`);
    return all[name];
  });
}

export const renderReviewer = (template, config) =>
  renderTemplate(template, { reviewerModel: config.roles.reviewer.model, shellRules: shellRules() });

export function opencodeConfig(config) {
  return { $schema: "https://opencode.ai/config.json", default_agent: "reviewer", model: config.roles.reviewer.model };
}

export function piSettings(config) {
  const [defaultProvider, ...rest] = config.roles.implementer.model.split("/");
  return { defaultProvider, defaultModel: rest.join("/") };
}

export function withFlowHook(settings) {
  const command = `node "$CLAUDE_PROJECT_DIR/${FLOW_DIR}/${LIB_DIR}/${HOOK_SCRIPT}"`;
  const existing = settings.hooks?.PreToolUse ?? [];
  if (JSON.stringify(existing).includes(HOOK_SCRIPT)) return settings;
  const entry = { matcher: "Bash|PowerShell|Edit|Write", hooks: [{ type: "command", command }] };
  return { ...settings, hooks: { ...settings.hooks, PreToolUse: [...existing, entry] } };
}
