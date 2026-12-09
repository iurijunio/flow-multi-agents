// Pi keeps one JSONL per session under sessions/<cwd>/; the first line holds the cwd.
import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { jsonlFiles, readLines } from "./jsonl.mjs";
import { addUsage, emptyUsage, samePath } from "./usage.mjs";

export const PI_SESSIONS = join(homedir(), ".pi", "agent", "sessions");

export function piUsage(cwd, sinceMs, sessionsDir = PI_SESSIONS) {
  if (!existsSync(sessionsDir)) return null;
  let total = emptyUsage();
  for (const folder of readdirSync(sessionsDir)) {
    for (const file of jsonlFiles(join(sessionsDir, folder))) {
      const lines = readLines(file);
      if (!samePath(lines[0]?.cwd ?? "", cwd)) continue;
      const turns = lines.filter((line) => line.message?.usage && Date.parse(line.timestamp) >= sinceMs);
      if (!turns.length) continue;
      total = turns.reduce((sum, { message: { usage: u } }) =>
        addUsage(sum, { input: u.input, output: u.output, cacheRead: u.cacheRead, cacheWrite: u.cacheWrite, cost: u.cost?.total }), total);
      total.sessions += 1;
    }
  }
  return total;
}
