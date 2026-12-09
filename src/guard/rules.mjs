// Hard rules. Text asks; these block. Shared by the Claude Code hook and the Pi extension.
import { AGENT_IDENTITY } from "../adapters/identity.mjs";
import { FLOW_CLI } from "../run/paths.mjs";
import { BROWSER_COMMANDS } from "./browser-commands.mjs";
import { isSecretPath, mentionsSecretFile } from "./secret-files.mjs";

const IDENTITIES = Object.values(AGENT_IDENTITY);
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\\/]/g, (char) => `\\${char}`);

const BROWSER = new RegExp(`\\borca\\s+(${BROWSER_COMMANDS.join("|")}|browser)\\b|\\b(npx|pnpm|yarn|bunx)\\s+(playwright|puppeteer)\\b|\\bplaywright\\s+test\\b`);

const COORDINATOR_COMMANDS = [
  { pattern: /orchestration\s+worker-start/, effect: "deny", reason: `Use \`${FLOW_CLI} start\`.` },
  { pattern: /orchestration\s+dispatch\b|--inject\b/, effect: "ask", reason: "Unsupervised dispatch needs user approval." },
  { pattern: /\borca\b.*\bterminal\s+(create|send)\b/, effect: "ask", reason: "Manual terminals need user approval." },
  { pattern: /--user-approved/, effect: "ask", reason: "Confirm you want to retry a failed stage." },
  { pattern: /orchestration\s+approve\b/, effect: "ask", reason: "Approving a worker permission prompt is the user's call." },
  { pattern: /orchestration\s+reset\b/, effect: "ask", reason: "Reset deletes coordination state." },
  { pattern: { test: mentionsSecretFile }, effect: "ask", reason: "This reads a secret file (.env); the user decides." },
];

const WORKER_COMMANDS = [
  { pattern: /\bgit\s+(commit|push|reset|clean|checkout|restore|rebase)\b/, reason: "Workers do not change git history." },
  { pattern: /\borca\b.*\b(worker-start|task-create|terminal\s+create)\b|orchestration\s+dispatch\b/, reason: "Workers do not delegate." },
  { pattern: BROWSER, reason: "Browser testing belongs to the reviewer." },
  { pattern: { test: mentionsSecretFile }, reason: "Workers do not read secret files (.env); ask the coordinator." },
  { pattern: new RegExp(`(^|[;&|]\\s*)(${IDENTITIES.map(({ command }) => escapeRegex(command)).join("|")})\\s`), reason: "Workers do not start other agents." },
];

const GLOBAL_CONFIG = new RegExp(`(^~|/users/[^/]+|^/home/[^/]+)/(${IDENTITIES.map(({ globalConfigDir }) => escapeRegex(globalConfigDir)).join("|")})/`, "i");

export function checkCoordinatorCommand(command) {
  const rule = COORDINATOR_COMMANDS.find(({ pattern }) => pattern.test(command));
  return rule ? { effect: rule.effect, reason: rule.reason } : null;
}

export function checkWorkerCommand(command) {
  const rule = WORKER_COMMANDS.find(({ pattern }) => pattern.test(command));
  return rule ? { effect: "deny", reason: rule.reason } : null;
}

/** A file read or write on a secret file (.env). Workers are denied; the coordinator is asked. */
export function checkSecretPath(path, effect = "deny") {
  return isSecretPath(path) ? { effect, reason: "Secret files (.env) are not read by agents; the user decides." } : null;
}

export function checkWritePath(path) {
  const normalized = path.replaceAll("\\", "/");
  if (!GLOBAL_CONFIG.test(normalized) || /\/\.claude\/projects\//i.test(normalized)) return null;
  return { effect: "ask", reason: "Changing global agent config needs user approval." };
}
