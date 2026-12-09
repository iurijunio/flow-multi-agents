import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { initDocs, listFeatures, newFeature, newTask } from "./docs/scaffold.mjs";
import { runChecks } from "./check/check.mjs";
import { readConfig } from "./config.mjs";
import { formatChecks, preflight } from "./preflight/preflight.mjs";
import { readReport, summarize } from "./report/report.mjs";
import { closeRun, releaseRun } from "./run/close.mjs";
import { createRun } from "./run/new-run.mjs";
import { CONFIG_FILE, SKILL_DIR, reportPath, runTempDir } from "./run/paths.mjs";
import { startStage } from "./run/start.mjs";
import { workersOfRun } from "./run/workers.mjs";

const flowDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const root = dirname(flowDir);
const config = () => readConfig(join(flowDir, CONFIG_FILE));
const fail = (output) => {
  process.exitCode = 1;
  return output;
};

// name -> [required argument count, handler(args, flags)]
const report = ([id, stage]) => {
  const path = reportPath(root, id, stage);
  return summarize(readReport(path), path);
};

const COMMANDS = {
  preflight: [0, () => {
    const checks = preflight(root, config());
    const text = formatChecks(checks);
    return checks.some((check) => !check.ok) ? fail(text) : text;
  }],
  new: [1, ([id, kind]) => {
    const effective = createRun(root, id, kind);
    return `run ${id} (${effective}) created; temp: ${runTempDir(id)}`;
  }],
  start: [3, ([id, stage, taskFile], flags) => {
    const result = startStage({ root, id, stage, taskFile, config: config(), userApproved: flags["user-approved"] });
    return result.ok ? result.output : fail(result.output);
  }],
  "docs-init": [0, () => initDocs(root).join("\n") || "docs already exist"],
  feature: [1, ([slug]) => `created docs/features/${newFeature(root, slug)}`],
  task: [2, ([feature, slug]) => `created ${newTask(root, feature, slug)}`],
  features: [0, () => listFeatures(root)],
  report: [2, report],
  check: [0, () => {
    const problems = runChecks(root, config());
    return problems.length ? fail(problems.join("\n")) : "check ok";
  }],
  workers: [1, ([id]) => workersOfRun(root, id)],
  close: [1, ([id]) => closeRun(root, id)],
  release: [1, ([id]) => releaseRun(root, id)],
};

function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { "user-approved": { type: "boolean", default: false } },
  });
  const [name, ...args] = positionals;
  const entry = COMMANDS[name];
  if (!entry || args.length < entry[0]) return fail(`usage: ${Object.keys(COMMANDS).join(" | ")} (see ${SKILL_DIR})`);
  return entry[1](args, values);
}

try {
  console.log(main());
} catch (error) {
  console.log(fail(`error: ${error.message}`));
}
