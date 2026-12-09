// The roles of the flow and the skills each one uses. One template per skill; an adapter places the
// copies where its tool looks, and the coordinator's skills are read by path.
import { NEUTRAL_SKILLS_DIR } from "../run/paths.mjs";

export const ROLES = ["coordinator", "implementer", "reviewer"];

export const ROLE_SKILLS = {
  implementer: ["ground-truth", "surgical-change", "fix-from-review", "ponytail"],
  reviewer: ["architecture-review", "browser-test"],
  coordinator: ["humanize", "promote-improvement", "curate-memory"],
};

/** Skills a tool loads from its own folder. */
export const skillFiles = (role, skillsDir) =>
  (ROLE_SKILLS[role] ?? []).map((name) => ({ name, path: `${skillsDir}/${name}/SKILL.md` }));

/** Skills kept in the neutral folder, for a role whose tool has none of its own. */
export const neutralSkillFiles = (role) =>
  (ROLE_SKILLS[role] ?? []).map((name) => ({ name, path: `${NEUTRAL_SKILLS_DIR}/${name}.md` }));
