// Copies the harness into a project. Never overwrites a file the project already changed.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { adapterOf } from "../adapters/index.mjs";
import { readConfig } from "../config.mjs";
import { COORDINATOR_FILE, CONFIG_FILE, FLOW_DIR, GENERATED_IGNORES, LIB_DIR, STANDARDS_FILE, TEMPLATES_DIR } from "../run/paths.mjs";
import { upsertAgentsBlock } from "./agents-block.mjs";
import { activeRoles, neutralSkillFiles, skillFiles } from "../roles/roles.mjs";
import { renderTemplate } from "./template.mjs";

const json = (value) => `${JSON.stringify(value, null, 2)}\n`;

/** Every generated file, and the JSON merges, for the roles the config assigns. */
const researchRule = (config) => (config.roles.researcher
  ? "- Research (web, docs, comparisons, library choices) goes to your `researcher` agent, not to you: it runs on a cheaper model. It writes `docs/research/<slug>.md`; read only the summary it returns."
  : "- No researcher is configured: keep research short and note sources and dates in `docs/research/<slug>.md`.");

function plan(source, config) {
  const template = (name, variables) => renderTemplate(readFileSync(join(source, "templates", name), "utf8"), { researchRule: researchRule(config), ...variables });
  const files = {
    [`${FLOW_DIR}/${CONFIG_FILE}`]: json(config),
    [`${FLOW_DIR}/.gitignore`]: `${GENERATED_IGNORES.join("\n")}\n`,
    [`${FLOW_DIR}/${STANDARDS_FILE}`]: template("code-standards.md"),
    [COORDINATOR_FILE]: template("coordinator.md"),
  };
  for (const name of readdirSync(join(source, "templates", "docs"))) files[`${FLOW_DIR}/${TEMPLATES_DIR}/${name}`] = template(`docs/${name}`);
  const merges = {};
  for (const role of activeRoles(config)) {
    const adapter = adapterOf(config, role);
    const body = template(role === "coordinator" ? "coordinator.md" : `roles/${role}.md`);
    const out = adapter.render({ role, roleConfig: config.roles[role], body, template });
    Object.assign(files, out.files);
    Object.assign(merges, out.merges);
    for (const { name, path } of adapter.skillsDir ? skillFiles(role, adapter.skillsDir) : neutralSkillFiles(role)) {
      files[path] = template(`skills/${name}.md`);
    }
  }
  return { files, merges };
}

/** The first path segment of each generated file ("opencode.json" stays as is). */
const topFolders = (paths) => [...new Set(paths.map((path) => path.split("/")[0]))].sort();

function writeNew(path, content, skipped) {
  if (existsSync(path)) {
    if (readFileSync(path, "utf8") !== content) skipped.push(path);
    return;
  }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

function merge(target, file, change) {
  const path = join(target, file);
  const current = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {};
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, json(change(current)));
}

export function install(source, target) {
  if (!existsSync(target)) throw new Error(`target does not exist: ${target}`);
  const config = readConfig(join(source, "harness.config.json"));
  const skipped = [];
  rmSync(join(target, FLOW_DIR, LIB_DIR), { recursive: true, force: true }); // no stale modules
  cpSync(join(source, "src"), join(target, FLOW_DIR, LIB_DIR), { recursive: true });
  const { files, merges } = plan(source, config);
  for (const [file, content] of Object.entries(files)) writeNew(join(target, file), content, skipped);
  for (const [file, change] of Object.entries(merges)) merge(target, file, change);
  upsertAgentsBlock(target, topFolders(Object.keys(files)));
  return skipped;
}
