# flow-multi-agents

Minimal harness for Orca orchestration. Follow `~/.claude/standards/code-standards.md`.
Node >= 22, no dependencies. Test: `npm test`.

- `src/guard` hard rules, `src/run` flow policy and the `.flow` contracts (paths, state, current run,
  standing session), `src/report` worker report contract, `src/check` mechanical standard checks,
  `src/preflight` model checks, `src/install` project installer, `templates/` generated agent files.
- `harness.config.json` is the only place that names agents and models.
- The harness ships no project tooling (linters, CI). Agents recommend it under `SUGGEST:` and the
  user approves; see `templates/code-standards.md`. Do the same for this harness: when you notice
  missing automation or a rule that should be code, recommend it.
- A new rule must answer a real observed failure (see `docs/failures.md`). Prefer code over prose.
