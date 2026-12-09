// Registry of agent adapters. A new agent is one file here plus one line below.
import { claude } from "./claude.mjs";
import { opencode } from "./opencode.mjs";
import { other } from "./other.mjs";
import { pi } from "./pi.mjs";

export const ADAPTERS = { claude, opencode, other, pi };
export const ROLES = ["coordinator", "implementer", "reviewer"];
export const adapterOf = (config, role) => ADAPTERS[config.roles[role].agent];
