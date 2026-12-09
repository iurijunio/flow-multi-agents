// Claude Code keeps one JSONL per session under projects/<project path with "-">/.
import { homedir } from "node:os";
import { join } from "node:path";
import { jsonlFiles, readLines } from "./jsonl.mjs";
import { addUsage, emptyUsage } from "./usage.mjs";

export const CLAUDE_PROJECTS = join(homedir(), ".claude", "projects");
export const projectFolder = (root) => root.replace(/[^A-Za-z0-9]/g, "-");

export function claudeUsage(root, sinceMs, projectsDir = CLAUDE_PROJECTS) {
  let total = emptyUsage();
  for (const file of jsonlFiles(join(projectsDir, projectFolder(root)))) {
    const turns = readLines(file).filter((line) => line.message?.usage && Date.parse(line.timestamp) >= sinceMs);
    if (!turns.length) continue;
    total = turns.reduce((sum, { message: { usage: u } }) => addUsage(sum, {
      input: u.input_tokens, output: u.output_tokens, cacheRead: u.cache_read_input_tokens, cacheWrite: u.cache_creation_input_tokens,
    }), total);
    total.sessions += 1;
  }
  return total;
}
