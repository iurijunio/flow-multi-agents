// Hard rules. Text asks; these block. Shared by the Claude Code hook and the Pi extension.
import { posix } from "node:path";
import { AGENT_IDENTITY } from "../adapters/identity.mjs";
import { FLOW_CLI } from "../run/paths.mjs";
import { BROWSER_COMMANDS } from "./browser-commands.mjs";
import { isSecretPath, mentionsSecretFile } from "./secret-files.mjs";

const IDENTITIES = Object.values(AGENT_IDENTITY);
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\\/]/g, (char) => `\\${char}`);

const BROWSER = new RegExp(`\\borca\\s+(${BROWSER_COMMANDS.join("|")}|browser)\\b|\\b(npx|pnpm|yarn|bunx)\\s+(playwright|puppeteer)\\b|\\bplaywright\\s+test\\b`);

// `git` with any global options (`-C dir`, `-c k=v`, `--no-pager`) before the subcommand.
const GIT = String.raw`\bgit(?:\.exe)?(?:\s+-[cC]\s*(?:"[^"]*"|'[^']*'|\S+)|\s+--?[\w-]+(?:=\S+)?)*\s+`;
const gitCommand = (subcommands) => new RegExp(`${GIT}(?:${subcommands})(?![\\w-])`);
const HISTORY = gitCommand(String.raw`commit|push|reset|clean|checkout|switch|restore|rebase|merge|stash|pull|am|cherry-pick|revert|branch\s+(?:-[dDmM]|--delete|--move)|worktree\s+(?:add|remove|move)`);
const FLOW_ONLY = /cli\.mjs["']?\s+(new|start|close|release|resolve|remember|preflight)\b/;

const COORDINATOR_COMMANDS = [
  { pattern: /orchestration\s+worker-start/, effect: "deny", reason: `Use \`${FLOW_CLI} start\`.` },
  { pattern: /orchestration\s+dispatch\b|--inject\b/, effect: "ask", reason: "Unsupervised dispatch needs user approval." },
  { pattern: /\borca\b.*\bterminal\s+(create|send)\b/, effect: "ask", reason: "Manual terminals need user approval." },
  { pattern: /--user-approved/, effect: "ask", reason: "--user-approved overrides a refusal (retry a stage, or close without a verified report): confirm." },
  { pattern: /orchestration\s+approve\b/, effect: "ask", reason: "Approving a worker permission prompt is the user's call." },
  { pattern: /orchestration\s+reset\b/, effect: "ask", reason: "Reset deletes coordination state." },
  { pattern: { test: mentionsSecretFile }, effect: "ask", reason: "This reads a secret file (.env); the user decides." },
];

const WORKER_COMMANDS = [
  { pattern: HISTORY, reason: "Workers do not change git history or switch branches." },
  { pattern: FLOW_ONLY, reason: "Only the coordinator runs the flow." },
  { pattern: /\borca\b.*\b(worker-start|task-create|terminal\s+create)\b|orchestration\s+dispatch\b/, reason: "Workers do not delegate." },
  { pattern: BROWSER, reason: "Browser testing belongs to the reviewer.", roles: ["implementer"] },
  { pattern: { test: mentionsSecretFile }, reason: "Workers do not read secret files (.env); ask the coordinator." },
  { pattern: new RegExp(`(^|[;&|]\\s*)(${IDENTITIES.map(({ command }) => escapeRegex(command)).join("|")})\\s`), reason: "Workers do not start other agents." },
];

const GLOBAL_CONFIG = new RegExp(`(^~|/users/[^/]+|^/home/[^/]+)/(${IDENTITIES.map(({ globalConfigDir }) => escapeRegex(globalConfigDir)).join("|")})/`, "i");

export function checkCoordinatorCommand(command) {
  const rule = COORDINATOR_COMMANDS.find(({ pattern }) => pattern.test(command));
  return rule ? { effect: rule.effect, reason: rule.reason } : null;
}

// The reviewer only reports: nothing that changes files or the git index. A redirect to a file is denied
// unless it goes to the run folder, the null device or another stream (`2>&1`). Interpreters that write
// (`node -e`, `python -c`) are not caught: that is a known limit.
const FILE_REDIRECT = /(^|\s)\d?>{1,2}\s*(?!&|\/dev\/null|nul\b|\.?\/?\.flow\/runs\/|\$null)[\w./\\~"'$-]/i;
const REVIEWER_COMMANDS = [
  { pattern: FILE_REDIRECT, reason: "The reviewer does not write files from the shell; write only the report." },
  { pattern: gitCommand("add|apply|mv|rm"), reason: "The reviewer does not change the project." },
  { pattern: /(^|[;&|]\s*)(rm|mv|cp|del|erase|ren|rename|Remove-Item|Move-Item|Copy-Item|Set-Content|Add-Content|Out-File|New-Item|tee|sed\s+-i)\b/i, reason: "The reviewer does not change the project; write only the report." },
];

export function checkWorkerCommand(command, role = "implementer") {
  const rules = [...WORKER_COMMANDS.filter((rule) => !rule.roles || rule.roles.includes(role)), ...(role === "reviewer" ? REVIEWER_COMMANDS : [])];
  const rule = rules.find(({ pattern }) => pattern.test(command));
  return rule ? { effect: "deny", reason: rule.reason } : null;
}

// `..` resolved, so a path cannot leave the folder it starts in; a relative path gets the same leading "/".
const cleanPath = (path) => posix.normalize(`/${path.replaceAll("\\", "/")}`).toLowerCase();

/** The reviewer writes only inside its run folder and the run's temp folder. */
export function checkReviewerWrite(path, run) {
  const target = cleanPath(path);
  const inRun = run?.id && target.includes(`/.flow/runs/${run.id}/`.toLowerCase());
  const inTemp = run?.temp && target.startsWith(`${cleanPath(run.temp)}/`);
  return inRun || inTemp ? null : { effect: "deny", reason: "The reviewer writes only its report under .flow/runs/<run>/ (and the run temp folder)." };
}

/** The harness folder is not the workers' to edit: only their run folder, without the state and others' reports. */
function checkFlowWrite(path, role, run) {
  const target = cleanPath(path);
  if (!target.includes("/.flow/")) return null;
  const own = run?.id && target.includes(`/.flow/runs/${run.id}/`.toLowerCase());
  const reserved = target.endsWith("/state.json") || (role === "implementer" ? /\/review-(report|task|spec)\.md$/ : /\/(implement|fix)-(report|task|spec)\.md$/).test(target);
  return own && !reserved ? null : { effect: "deny", reason: "Workers do not edit the harness or another role's run files." };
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

/** One call of a worker: a shell command, or a file tool with its path. Shared by every adapter's guard. */
export function checkWorkerCall({ role, run, command, path, isWrite }) {
  if (command) return checkWorkerCommand(command, role);
  const secret = checkSecretPath(path);
  if (!isWrite) return secret;
  return secret ?? checkFlowWrite(path, role, run) ?? (role === "reviewer" ? checkReviewerWrite(path, run) : null) ?? checkWritePath(path);
}
