// Reads the JSONL session files that Pi and Claude Code keep.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export const jsonlFiles = (dir) =>
  existsSync(dir) ? readdirSync(dir).filter((name) => name.endsWith(".jsonl")).map((name) => join(dir, name)) : [];

export function readLines(file) {
  return readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line));
}
