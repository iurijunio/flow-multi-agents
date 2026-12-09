// Which skills each role uses. One template per skill; each adapter places them where its tool looks.
export const ROLE_SKILLS = {
  implementer: ["surgical-change", "ponytail"],
  reviewer: ["architecture-review", "browser-test"],
  coordinator: ["humanize"],
};

/** Skills of a role that the tool loads from its own folder (the coordinator reads them by path). */
export const skillFiles = (role, skillsDir) =>
  (ROLE_SKILLS[role] ?? []).map((name) => ({ name, path: `${skillsDir}/${name}/SKILL.md` }));
