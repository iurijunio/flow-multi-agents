#!/usr/bin/env node
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { install } from "../src/install/install.mjs";

const target = process.argv[2];
if (!target) {
  console.error("usage: node bin/install.mjs <project-dir>");
  process.exit(1);
}
const source = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const skipped = install(source, resolve(target));
console.log(`installed into ${resolve(target)}`);
if (skipped.length) console.log(`kept existing (merge by hand):\n${skipped.join("\n")}`);
