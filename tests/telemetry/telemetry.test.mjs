import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { claudeUsage, projectFolder } from "../../src/telemetry/claude.mjs";
import { piUsage } from "../../src/telemetry/pi.mjs";
import { billable, formatUsage } from "../../src/telemetry/usage.mjs";

const dir = () => mkdtempSync(join(tmpdir(), "tele-"));
const jsonl = (file, rows) => writeFileSync(file, `${rows.map((row) => JSON.stringify(row)).join("\n")}\n`);

test("Pi usage is summed for the cwd and the time window only", () => {
  const sessions = dir();
  mkdirSync(join(sessions, "a"));
  const usage = { input: 100, output: 10, cacheRead: 5, cacheWrite: 1, cost: { total: 0.5 } };
  jsonl(join(sessions, "a", "s1.jsonl"), [
    { type: "session", cwd: "C:\\w\\Feat" },
    { type: "message", timestamp: "2026-01-01T00:00:10Z", message: { usage } },
    { type: "message", timestamp: "2025-01-01T00:00:00Z", message: { usage } },
  ]);
  jsonl(join(sessions, "a", "s2.jsonl"), [{ type: "session", cwd: "C:/other" }, { type: "message", timestamp: "2026-01-01T00:00:10Z", message: { usage } }]);
  const total = piUsage("c:/w/feat", { since: Date.parse("2026-01-01T00:00:00Z"), until: Infinity }, sessions);
  assert.equal(total.input, 100);
  assert.equal(total.sessions, 1);
  assert.equal(total.cost, 0.5);
});

test("Claude usage reads the project folder of the root", () => {
  const projects = dir();
  const root = "C:\\Users\\me\\proj";
  mkdirSync(join(projects, projectFolder(root)));
  const u = { input_tokens: 3, output_tokens: 4, cache_read_input_tokens: 5, cache_creation_input_tokens: 6 };
  jsonl(join(projects, projectFolder(root), "s.jsonl"), [{ timestamp: "2026-01-01T00:00:10Z", message: { usage: u } }]);
  const total = claudeUsage(root, { since: 0, until: Infinity }, projects);
  assert.deepEqual([total.input, total.output, total.cacheRead, total.cacheWrite], [3, 4, 5, 6]);
});

test("missing Pi data is null, and formatting is short", () => {
  assert.equal(piUsage("/x", { since: 0, until: Infinity }, join(dir(), "none")), null);
  assert.match(formatUsage({ input: 1500, output: 20, cacheRead: 0, cacheWrite: 0, cost: 0 }), /in 1\.5k out 20/);
  assert.equal(billable({ input: 1, output: 2, cacheRead: 100, cacheWrite: 3 }), 6);
});

import { utimesSync } from "node:fs";
import { tokensReport } from "../../src/telemetry/report.mjs";

test("Claude blocks repeating one message count once; broken lines are skipped; subagents are included", () => {
  const projects = dir();
  const root = "C:\\p";
  const folder = join(projects, projectFolder(root));
  mkdirSync(join(folder, "sess", "subagents"), { recursive: true });
  const u = { input_tokens: 10, output_tokens: 1 };
  const row = { timestamp: "2026-01-01T00:00:10Z", requestId: "r1", message: { id: "m1", usage: u } };
  writeFileSync(join(folder, "s.jsonl"), `${JSON.stringify(row)}\n${JSON.stringify(row)}\n{"cut`);
  jsonl(join(folder, "sess", "subagents", "a.jsonl"), [{ ...row, requestId: "r2", message: { id: "m2", usage: u } }]);
  const total = claudeUsage(root, { since: 0, until: Infinity }, projects);
  assert.equal(total.input, 20);
  assert.equal(total.sessions, 2);
});

test("the report says so when a run has no start time, and a failing reader does not stop it", () => {
  assert.match(tokensReport("/r", {}, { roles: {} }), /no start time/);
  const text = tokensReport("/definitely/not/a/project", { startedAt: 1 }, { roles: { coordinator: { agent: "claude" }, implementer: { agent: "pi" }, reviewer: { agent: "opencode" } } });
  assert.match(text, /coordinator/);
});

test("roles of the same tool in the same folder are one row, not three copies", () => {
  const config = { roles: { coordinator: { agent: "claude" }, implementer: { agent: "claude", model: "haiku" }, reviewer: { agent: "claude", model: "sonnet" } } };
  const lines = tokensReport("C:/nowhere/p", { startedAt: 1, kind: "bugfix", stages: [] }, config).split("\n");
  assert.equal(lines.length, 1);
  assert.match(lines[0], /coordinator \+ implementer \+ reviewer \(claude, same tool and folder: counted once\)/);
});
