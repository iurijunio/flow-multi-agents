// OpenCode as a worker: an agent file with permissions (allow or deny, never ask), default agent, skills.
import { BROWSER_COMMANDS } from "../guard/browser-commands.mjs";
import { SECRET_ALLOW_GLOBS, SECRET_DENY_GLOBS } from "../guard/secret-files.mjs";
import { PROVIDER_MODEL } from "./model-format.mjs";
import { ROLE_SKILLS } from "../roles/roles.mjs";
import { FLOW_CLI } from "../run/paths.mjs";
import { opencodeUsage } from "../telemetry/opencode.mjs";

const DENIED_COMMANDS = ["git diff --no-index*", ...SECRET_DENY_GLOBS.map((glob) => `git show *:${glob}`)];
const REVIEWER_COMMANDS = [
  "orca orchestration *", "orca skills *", ...BROWSER_COMMANDS.map((command) => `orca ${command} *`),
  "git status*", "git diff*", "git log*", "git show*", "npm test*", "npm run test*", "node --test*",
  `${FLOW_CLI} check*`,
];

// The global opencode-snip plugin may prefix commands with `snip`.
// `git diff --no-index` can print any file, a secret included: denied after the allow list (last match wins).
const shellRules = () => [...REVIEWER_COMMANDS.flatMap((command) => [command, `snip ${command}`]).map((resource) => [resource, "allow"]),
  ...DENIED_COMMANDS.flatMap((command) => [command, `snip ${command}`]).map((resource) => [resource, "deny"])]
  .map(([resource, effect]) => `  - { action: shell, resource: "${resource}", effect: ${effect} }`)
  .join("\n");

// Last match wins: deny the secret files, then allow their committed samples.
const secretRules = () => [...SECRET_DENY_GLOBS.map((g) => [g, "deny"]), ...SECRET_ALLOW_GLOBS.map((g) => [g, "allow"])]
  .map(([resource, effect]) => `  - { action: read, resource: "${resource}", effect: ${effect} }`).join("\n");

// Last match wins: deny every skill, then allow the role's own and the listed global ones.
function skillRules(role, roleConfig) {
  const allowed = [...ROLE_SKILLS[role], ...(roleConfig.globalSkills ?? [])];
  return ['  - { action: skill, resource: "*", effect: deny }']
    .concat(allowed.map((name) => `  - { action: skill, resource: "${name}", effect: allow }`)).join("\n");
}

export const opencode = {
  roles: ["reviewer"],
  generatesFiles: true,
  ...PROVIDER_MODEL,
  guard: "permissions (shell and edit allow-list, no questions)",
  skillsDir: ".opencode/skills",
  marker: ".opencode/agents/reviewer.md",
  usage: opencodeUsage,
  probe: ({ model }, token, owned = true) => ["opencode", ["run", "--standalone", "--archived", ...(owned ? ["--agent", "reviewer"] : []), "--model", model, `Reply with exactly: ${token}`]],
  render({ role, roleConfig, body, template }) {
    const agent = template("adapters/opencode-reviewer.md", {
      reviewerModel: roleConfig.model, shellRules: shellRules(), secretRules: secretRules(), skillRules: skillRules(role, roleConfig), roleBody: body.trim(),
    });
    const config = { $schema: "https://opencode.ai/config.json", default_agent: "reviewer", model: roleConfig.model };
    return { files: { ".opencode/agents/reviewer.md": agent, "opencode.json": `${JSON.stringify(config, null, 2)}\n` }, merges: {} };
  },
};
