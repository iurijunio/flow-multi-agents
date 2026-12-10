// Registry of agent adapters. A new agent is one file here plus one line below.
import { claude } from "./claude.mjs";
import { opencode } from "./opencode.mjs";
import { other } from "./other.mjs";
import { pi } from "./pi.mjs";

export const ADAPTERS = { claude, opencode, other, pi };
/** The file a role's guard needs in a worktree: only for a role the adapter owns. */
export function markerOf(config, role) {
  const adapter = adapterOf(config, role);
  if (!adapter.roles.includes(role)) return null;
  return typeof adapter.marker === "function" ? adapter.marker(role) : adapter.marker;
}

export const adapterOf = (config, role) => ADAPTERS[config.roles[role].agent];
