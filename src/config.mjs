import { readFileSync } from "node:fs";
import { ADAPTERS } from "./adapters/index.mjs";
import { ROLES } from "./roles/roles.mjs";

const FORMAT_VERSION = 2;
const DEFAULTS = { limits: { maxFileLines: 500 }, checks: [] };

function checkRole(raw, role) {
  const { agent, model } = raw.roles?.[role] ?? {};
  const adapter = ADAPTERS[agent];
  if (!adapter) throw new Error(`roles.${role}.agent must be one of: ${Object.keys(ADAPTERS).join(", ")}`);
  if (!adapter.roles.includes(role)) throw new Error(`agent "${agent}" has no adapter for the ${role} role (supports: ${adapter.roles.join(", ")})`);
  if (role !== "coordinator" && !/^[^/]+\/.+$/.test(model ?? "")) throw new Error(`roles.${role}.model must look like provider/model`);
  return agent;
}

export function readConfig(path) {
  const raw = JSON.parse(readFileSync(path, "utf8"));
  if (raw.version !== FORMAT_VERSION) throw new Error(`unsupported config version: ${raw.version}`);
  const unknown = Object.keys(raw.roles ?? {}).filter((role) => !ROLES.includes(role));
  if (unknown.length) throw new Error(`unknown role(s): ${unknown.join(", ")}; roles are ${ROLES.join(", ")}`);
  const agents = ROLES.map((role) => checkRole(raw, role)).filter((agent) => ADAPTERS[agent].generatesFiles);
  if (new Set(agents).size !== agents.length) throw new Error("each role needs a different agent (their generated files would collide)");
  return { ...DEFAULTS, ...raw, limits: { ...DEFAULTS.limits, ...raw.limits } };
}
