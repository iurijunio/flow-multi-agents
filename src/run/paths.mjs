// Single source of every path and name of the .flow layout.
import { tmpdir } from "node:os";
import { join } from "node:path";

export const FLOW_DIR = ".flow";
export const LIB_DIR = "lib";
export const RUNS_DIR = "runs";
export const CONFIG_FILE = "config.json";
export const STANDARDS_FILE = "code-standards.md";
export const HOOK_SCRIPT = "guard/claude-hook.mjs";
export const SKILL_DIR = ".claude/skills/flow";
export const RULES_FILE = ".claude/rules/flow.md";
export const DOCS_DIR = "docs";
export const FEATURES_DIR = `${DOCS_DIR}/features`;
export const TASKS_DIR = "tasks";
export const FLOW_CLI = `node ${FLOW_DIR}/${LIB_DIR}/cli.mjs`;

const STATE_FILE = "state.json";
const CURRENT_RUN_FILE = "current-run.json";
const STANDING_FILE = "bugfix-session.json";
export const GENERATED_IGNORES = [`${RUNS_DIR}/*/${STATE_FILE}`, CURRENT_RUN_FILE, STANDING_FILE];

const flowPath = (root, ...parts) => join(root, FLOW_DIR, ...parts);
export const templatePath = (root, name) => flowPath(root, "templates", name);
export const runDir = (root, id) => flowPath(root, RUNS_DIR, id);
export const statePath = (root, id) => join(runDir(root, id), STATE_FILE);
export const specPath = (root, id, stage) => join(runDir(root, id), `${stage}-spec.md`);
export const reportPath = (root, id, stage) => join(runDir(root, id), `${stage}-report.md`);
export const runTempDir = (id) => join(tmpdir(), `flow-${id}`);
export const currentRunPath = (root) => flowPath(root, CURRENT_RUN_FILE);
export const standingSessionPath = (root) => flowPath(root, STANDING_FILE);
