// The pointer every coordinator finds: a marked block in the project's AGENTS.md. Rewritten on install.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { COORDINATOR_FILE } from "../run/paths.mjs";

const BEGIN = "<!-- flow:begin -->";
const END = "<!-- flow:end -->";
const BLOCK = `${BEGIN}
## Flow harness
The coordinator reads \`${COORDINATOR_FILE}\` before orchestrating. Generated files (\`.flow/\`, \`.pi/\`,
\`.opencode/\`, \`.claude/rules/flow.md\`) are rewritten by the installer; change \`harness.config.json\` and templates instead.
${END}`;

export function upsertAgentsBlock(target) {
  const path = join(target, "AGENTS.md");
  const current = existsSync(path) ? readFileSync(path, "utf8") : "";
  const start = current.indexOf(BEGIN);
  const end = current.indexOf(END);
  const next = start >= 0 && end > start
    ? `${current.slice(0, start)}${BLOCK}${current.slice(end + END.length)}`
    : `${current}${current && !current.endsWith("\n") ? "\n" : ""}${current ? "\n" : ""}${BLOCK}\n`;
  if (next !== current) writeFileSync(path, next);
}
