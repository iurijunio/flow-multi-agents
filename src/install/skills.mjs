// Which skill templates go to which agent (Pi, OpenCode). One template, generated copies.
const PI = ".pi/skills";
const OPENCODE = ".opencode/skills";

export const SKILLS = {
  "surgical-change": [PI],
  "finish-task": [PI, OPENCODE],
  "architecture-review": [OPENCODE],
  "browser-test": [OPENCODE],
};

export const skillTargets = () =>
  Object.entries(SKILLS).flatMap(([name, dirs]) => dirs.map((dir) => ({ name, path: `${dir}/${name}/SKILL.md` })));
