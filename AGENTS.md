# flow-multi-agents

A minimal harness for Orca orchestration: a coordinator, an implementer and a reviewer, each played by
the agent set in `harness.config.json`. This file is for whoever changes the harness itself (people
and agents). The files the installer writes into a project are described in `README.md`.

- Node >= 22.13, no dependencies. Test: `npm test`.
- Code standard: [`templates/code-standards.md`](templates/code-standards.md). Files <= 500 lines,
  functions <= 40 lines, <= 5 parameters, one owner module per file contract, no import aliases,
  everything in the repo in English.

## Layout

| Path | Subject |
|---|---|
| `src/adapters/` | one file per agent tool (Pi, OpenCode, Claude Code, other): the roles it supports, its guard, where its role files and skills go, its token reader, its probe. `identity.mjs` lists what the shared guards must recognise |
| `src/guard/` | hard rules shared by the hook, the extension and the permissions (commands, write paths, secret files) |
| `src/run/` | flow policy (stages, rounds) and the `.flow` file contracts: paths, state, current run, standing session, worktree, board, handoff |
| `src/report/` | the worker report contract (`VERDICT`, `EVIDENCE`, `BLOCKING`, `MINOR`, `SUGGEST`) |
| `src/check/` | mechanical standard checks |
| `src/learn/` | improvement ledger (`.flow/improvements/<agent>.json`), harvest of `SUGGEST` lines, the `learn` report |
| `src/telemetry/` | token usage per role, read from each tool's own data (Pi and Claude JSONL, OpenCode SQLite) |
| `src/docs/` | spec-driven docs scaffold: PRD, constitution, memory, features, tasks |
| `src/roles/` | the roles and the skills each one uses |
| `src/install/` | the project installer and template rendering |
| `src/preflight/` | one real call per role before a run |
| `templates/` | neutral sources (coordinator, roles, skills, rules, doc templates) and per-tool templates under `adapters/` |
| `tests/` | mirrors `src/` |
| `docs/failures.md` | every observed failure, its countermeasure and what enforces it |

## Rules for changing the harness

- **Tool-neutral first.** Instructions live once, in `templates/coordinator.md` and
  `templates/roles/*.md`. An adapter writes them where its tool reads them. Never name a tool in a
  neutral template or outside `src/adapters`.
- **Names and models** appear only in `harness.config.json`.
- **Code over prose.** What must never happen belongs in code (hook, permission, CLI), per adapter.
  Then a short rule, then a skill. A skill costs tokens only when read; an always-loaded rule costs
  them every session.
- **A new rule answers a real, observed failure.** Add it to `docs/failures.md` with what enforces it.
- **No project tooling shipped.** The harness installs no linter or CI. Agents recommend them under
  `SUGGEST:` and the user approves. Do the same here: when you see missing automation or a rule that
  should be code, recommend it.
- **Contracts have one owner.** A file or message format has one module that reads and writes it, with
  a version. Nobody parses it by hand elsewhere.
- **Reruns are safe.** Install and generators change nothing on the second run, leave no stale file
  from an older layout, and never overwrite the user's edits.
- **Optional steps do not break the main path.** A ledger, metric or notification that fails is shown,
  not thrown.
- **Verify against real data.** Read a real sample of any tool's file or output before coding against it.

## Before calling a change done

1. `npm test` passes.
2. A change that creates a file, module, contract, table or dependency goes through the
   `architecture-reviewer` agent (`.claude/agents/architecture-reviewer.md`) first. Fix every blocking
   item it reports.
3. Anything that touches a guard is checked against the real tool (the hook, the extension or the
   permissions), not only by unit tests.
4. `docs/failures.md` is updated, including what is still not covered.
