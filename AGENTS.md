# flow-multi-agents

Minimal harness for Orca orchestration. Follow `~/.claude/standards/code-standards.md`.
Node >= 22, no dependencies. Test: `npm test`.

- `src/guard` hard rules, `src/run` flow policy and the `.flow` contracts (paths, state, current run,
  standing session), `src/report` worker report contract, `src/check` mechanical standard checks,
  `src/learn` improvement ledger (`.flow/improvements/<agent>.json`, committed), harvest of report SUGGEST lines, `learn` report; `src/telemetry` token usage per role read from each tool's own data (Pi/Claude JSONL, OpenCode SQLite incl. Orca's managed data folder), `src/docs` spec-driven docs scaffold (PRD, constitution, memory, features, tasks), `src/preflight` model checks, `src/install` project installer, `templates/` generated agent files.
- `.claude/agents/architecture-reviewer.md` is this project's architecture reviewer (not global): run it
  on every change that creates a file, module, contract, table or dependency, before calling it done.
- Where an instruction lives: always-on behavior in `.claude/rules` (Claude) and `.pi/APPEND_SYSTEM.md`
  (Pi); procedures in the skill; what must never happen in code (hooks, permissions, CLI).
- `harness.config.json` is the only place that names agents and models.
- The harness ships no project tooling (linters, CI). Agents recommend it under `SUGGEST:` and the
  user approves; see `templates/code-standards.md`. Do the same for this harness: when you notice
  missing automation or a rule that should be code, recommend it.
- A new rule must answer a real observed failure (see `docs/failures.md`). Prefer code over prose.
