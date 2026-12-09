import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { opencodeUsage } from "../../src/telemetry/opencode.mjs";

test("OpenCode usage sums sessions of the directory since the start, across databases", () => {
  const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite");
  const make = (name, rows) => {
    const path = join(mkdtempSync(join(tmpdir(), "oc-")), name);
    const db = new DatabaseSync(path);
    db.exec("CREATE TABLE session_v2 (directory text, tokens_input int, tokens_output int, tokens_cache_read int, tokens_cache_write int, cost real, time_created int)");
    for (const row of rows) db.prepare("INSERT INTO session_v2 VALUES (?,?,?,?,?,?,?)").run(...row);
    db.close();
    return path;
  };
  const a = make("a.db", [["C:/wt", 10, 1, 5, 0, 0, 2000], ["C:/wt", 99, 9, 9, 9, 0, 500], ["C:/other", 7, 7, 7, 7, 0, 2000]]);
  const b = make("b.db", [["c:\\wt", 20, 2, 0, 0, 0.1, 3000]]);
  const total = opencodeUsage("C:/wt", { since: 1000, until: 2500 }, [a, b]);
  assert.deepEqual([total.input, total.output, total.sessions], [10, 1, 1]);
  assert.equal(opencodeUsage("C:/wt", { since: 0, until: Infinity }, []), null);
});
