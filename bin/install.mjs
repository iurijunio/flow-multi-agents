#!/usr/bin/env node
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { install } from "../src/install/install.mjs";

const args = process.argv.slice(2);
const update = args.includes("--update");
const target = args.find((arg) => !arg.startsWith("--"));
if (!target) {
  console.error("usage: node bin/install.mjs <project-dir> [--update]");
  process.exit(1);
}
const source = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const differing = install(source, resolve(target), { update });
console.log(`installed into ${resolve(target)}`);
if (differing.length && update) console.log(`replaced with the new templates (review with git diff, restore your edits):\n${differing.join("\n")}`);
else if (differing.length) console.log(`kept existing, differ from the new templates (run again with --update to replace, then git diff):\n${differing.join("\n")}`);
