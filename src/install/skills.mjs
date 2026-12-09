// Which skill templates go to which agent (Pi, OpenCode, Claude Code). One template, generated copies.
const PI = ".pi/skills";
const OPENCODE = ".opencode/skills";
const CLAUDE = ".claude/skills";

export const SKILLS = {
  "surgical-change": [PI],
  ponytail: [PI],
  humanize: [CLAUDE],
  "architecture-review": [OPENCODE],
  "browser-test": [OPENCODE],
};

export const skillTargets = () =>
  Object.entries(SKILLS).flatMap(([name, dirs]) => dirs.map((dir) => ({ name, path: `${dir}/${name}/SKILL.md` })));
