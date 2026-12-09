import { readFileSync } from "node:fs";

const FORMAT_VERSION = 1;
const AGENTS = ["pi", "opencode"];
const ROLES = ["implementer", "reviewer"];
const DEFAULTS = { limits: { maxFileLines: 500 }, checks: [] };

export function readConfig(path) {
  const raw = JSON.parse(readFileSync(path, "utf8"));
  if (raw.version !== FORMAT_VERSION) throw new Error(`unsupported config version: ${raw.version}`);
  for (const role of ROLES) {
    const { agent, model } = raw.roles?.[role] ?? {};
    if (!AGENTS.includes(agent)) throw new Error(`roles.${role}.agent must be one of: ${AGENTS.join(", ")}`);
    if (!/^[^/]+\/.+$/.test(model ?? "")) throw new Error(`roles.${role}.model must look like provider/model`);
  }
  return { ...DEFAULTS, ...raw, limits: { ...DEFAULTS.limits, ...raw.limits } };
}
