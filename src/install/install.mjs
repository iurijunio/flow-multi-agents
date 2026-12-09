// Copies the harness into a project. Never overwrites a file the project already changed.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { readConfig } from "../config.mjs";
import { skillTargets } from "./skills.mjs";
import { CONFIG_FILE, FLOW_DIR, GENERATED_IGNORES, LIB_DIR, RULES_FILE, SKILL_DIR, STANDARDS_FILE, TEMPLATES_DIR } from "../run/paths.mjs";
import { opencodeConfig, piSettings, renderReviewer, renderTemplate, withFlowHook } from "./render.mjs";

const json = (value) => `${JSON.stringify(value, null, 2)}\n`;

function plannedFiles(source, config) {
  const template = (name) => renderTemplate(readFileSync(join(source, "templates", name), "utf8"));
  const skills = Object.fromEntries(skillTargets().map(({ name, path }) => [path, template(`skills/${name}.md`)]));
  const docTemplates = Object.fromEntries(
    readdirSync(join(source, "templates", "docs")).map((name) => [`${FLOW_DIR}/${TEMPLATES_DIR}/${name}`, template(`docs/${name}`)]),
  );
  return {
    ...skills,
    ...docTemplates,
    [`${FLOW_DIR}/${CONFIG_FILE}`]: json(config),
    [`${FLOW_DIR}/.gitignore`]: `${GENERATED_IGNORES.join("\n")}\n`,
    [`${FLOW_DIR}/${STANDARDS_FILE}`]: template("code-standards.md"),
    [`${SKILL_DIR}/SKILL.md`]: template("skill.md"),
    [RULES_FILE]: template("claude-rules.md"),
    ".pi/APPEND_SYSTEM.md": template("implementer.md"),
    ".pi/extensions/flow-guard.ts": template("pi-guard.ts"),
    ".pi/settings.json": json(piSettings(config)),
    ".opencode/agents/reviewer.md": renderReviewer(readFileSync(join(source, "templates", "reviewer.md"), "utf8"), config),
    "opencode.json": json(opencodeConfig(config)),
  };
}

function writeNew(path, content, skipped) {
  if (existsSync(path)) {
    if (readFileSync(path, "utf8") !== content) skipped.push(path);
    return;
  }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}


function mergeClaudeSettings(target) {
  const path = join(target, ".claude", "settings.json");
  const current = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {};
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, json(withFlowHook(current)));
}

export function install(source, target) {
  if (!existsSync(target)) throw new Error(`target does not exist: ${target}`);
  const config = readConfig(join(source, "harness.config.json"));
  const skipped = [];
  cpSync(join(source, "src"), join(target, FLOW_DIR, LIB_DIR), { recursive: true });
  for (const [file, content] of Object.entries(plannedFiles(source, config))) {
    writeNew(join(target, file), content, skipped);
  }
  mergeClaudeSettings(target);
  return skipped;
}
