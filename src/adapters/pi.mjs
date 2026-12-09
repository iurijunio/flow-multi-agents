// Pi as a worker: instructions, guard extension (blocks and redirects TEMP), settings, skills.
import { piUsage } from "../telemetry/pi.mjs";
import { PROVIDER_MODEL } from "./model-format.mjs";

export const pi = {
  roles: ["implementer"],
  generatesFiles: true,
  ...PROVIDER_MODEL,
  guard: "extension (blocks forbidden commands, redirects TEMP)",
  skillsDir: ".pi/skills",
  marker: ".pi/extensions/flow-guard.ts",
  usage: piUsage,
  probe: ({ model }, token) => ["pi", ["-p", "--no-session", "--no-tools", "--approve", "--model", model, `Reply with exactly: ${token}`]],
  render({ role, roleConfig, body, template }) {
    const [defaultProvider, ...rest] = roleConfig.model.split("/");
    return {
      files: {
        ".pi/APPEND_SYSTEM.md": body,
        ".pi/extensions/flow-guard.ts": template("adapters/pi-guard.ts"),
        ".pi/settings.json": `${JSON.stringify({ defaultProvider, defaultModel: rest.join("/") }, null, 2)}\n`,
      },
      merges: {},
    };
  },
};
