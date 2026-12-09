// Hard rules. Text asks; these block. Shared by the Claude Code hook and the Pi extension.
import { FLOW_CLI } from "../run/paths.mjs";
import { BROWSER_COMMANDS } from "./browser-commands.mjs";

const BROWSER = new RegExp(`\\borca\\s+(${BROWSER_COMMANDS.join("|")}|browser)\\b|\\b(npx|pnpm|yarn|bunx)\\s+(playwright|puppeteer)\\b|\\bplaywright\\s+test\\b`);

const COORDINATOR_COMMANDS = [
  { pattern: /orchestration\s+worker-start/, effect: "deny", reason: `Use \`${FLOW_CLI} start\`.` },
  { pattern: /orchestration\s+dispatch\b|--inject\b/, effect: "ask", reason: "Unsupervised dispatch needs user approval." },
  { pattern: /\borca\b.*\bterminal\s+(create|send)\b/, effect: "ask", reason: "Manual terminals need user approval." },
  { pattern: /--user-approved/, effect: "ask", reason: "Confirm you want to retry a failed stage." },
  { pattern: /orchestration\s+approve\b/, effect: "ask", reason: "Approving a worker permission prompt is the user's call." },
  { pattern: /orchestration\s+reset\b/, effect: "ask", reason: "Reset deletes coordination state." },
];

const WORKER_COMMANDS = [
  { pattern: /\bgit\s+(commit|push|reset|clean|checkout|restore|rebase)\b/, reason: "Workers do not change git history." },
  { pattern: /\borca\b.*\b(worker-start|task-create|terminal\s+create)\b|orchestration\s+dispatch\b/, reason: "Workers do not delegate." },
  { pattern: BROWSER, reason: "Browser testing belongs to the reviewer." },
  { pattern: /(^|[;&|]\s*)(pi|opencode|claude|codex)\s/, reason: "Workers do not start other agents." },
];

const GLOBAL_CONFIG = /(^~|\/users\/[^/]+|^\/home\/[^/]+)\/(\.claude|\.pi|\.config\/opencode)\//i;

export function checkCoordinatorCommand(command) {
  const rule = COORDINATOR_COMMANDS.find(({ pattern }) => pattern.test(command));
  return rule ? { effect: rule.effect, reason: rule.reason } : null;
}

export function checkWorkerCommand(command) {
  const rule = WORKER_COMMANDS.find(({ pattern }) => pattern.test(command));
  return rule ? { effect: "deny", reason: rule.reason } : null;
}

export function checkWritePath(path) {
  const normalized = path.replaceAll("\\", "/");
  if (!GLOBAL_CONFIG.test(normalized) || /\/\.claude\/projects\//i.test(normalized)) return null;
  return { effect: "ask", reason: "Changing global agent config needs user approval." };
}
