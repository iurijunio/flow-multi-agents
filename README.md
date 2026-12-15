# flow-multi-agents

**A small harness that makes several AI coding agents work as a team, with the rules enforced in code.**

You talk to one agent, the coordinator. It plans, then hands each task to an implementer and a reviewer
running as separate agents inside [Orca](https://github.com/stablyai/orca). You pick which tool and model
plays each role: a strong model to coordinate, cheaper ones to write and review code.

Node.js, no npm dependencies, about 2,200 lines of source and 127 tests.

## The problem

Multi-agent coding tends to fail in the same few ways. The retrospective that started this project
measured 21.4M tokens spent, with 65% of the coordinator's share wasted on fighting a worker launch.

| What goes wrong | What the harness does |
|---|---|
| Workers commit, delegate or read secrets | hooks and permissions deny it |
| "Done" is claimed without running anything | a `pass` needs evidence, or the run does not close |
| Retries and review loops burn tokens | one implementation, one review, at most one fix |
| The same mistake comes back every session | a ledger records it; a repeat becomes a candidate for a test or rule |
| Nobody knows what it cost | token use per role, read from each tool's own data |

## How it works

```mermaid
flowchart TD
  U[You] <--> C[Coordinator: plans, never writes code]
  C --> S[Spec and task files]
  S --> I[Implementer: builds one task]
  I --> R[Reviewer: checks, never edits]
  R -->|blocking items| F[One fix round]
  R -->|clean| X[Close: checks, tokens, handoff]
  F --> X
  X --> L[Lessons saved for the next session]
  L --> C
```

- An optional **researcher** (cheap model) answers web and docs questions for the coordinator.
- Workers write reports to files; the coordinator reads only a short summary.
- State lives in the project (`docs/`, `.flow/`), so a fresh session picks up where the last one stopped.

## Design decisions

- **Code over prose.** What must never happen is a hook, a permission or a CLI refusal. Instructions come
  second, skills third.
- **Tool-neutral core.** Instructions are written once; each agent tool is one adapter file.
- **Every rule answers a real failure.** [`docs/failures.md`](docs/failures.md) lists each one, its
  countermeasure, what enforces it and what is still not covered.
- **One owner per file format**, versioned, so no other code parses it by hand.

## Quick start

```
git clone https://github.com/iurijunio/flow-multi-agents.git
cd flow-multi-agents
npm test
# set the agents and models in harness.config.json, then:
node bin/install.mjs <your-project>
```

Then open a coordinator session in your project inside Orca and ask for what you want to build. You
approve the spec and the branch; the coordinator asks before merging or pushing.

## Requirements

- Node.js 22.13 or newer. No npm dependencies.
- Orca with its `orca` CLI on `PATH`.
- The agent CLIs named in `harness.config.json` (by default `claude`, `pi`, `opencode`), logged in, with
  credits for the configured models.
- The target project must be a git repository. Commit the harness files before using worktrees
  (a worktree contains only committed files).

## Install into a project

```
node bin/install.mjs <project-dir>            # keeps files you changed and lists those that differ from the new templates
node bin/install.mjs <project-dir> --update   # replaces the listed files; commit first, then review with git diff
```

This writes, into the project:

| Path | What |
|---|---|
| `.flow/` | CLI (`lib/`), config, coordinator instructions, code standard, doc templates, neutral skills |
| `AGENTS.md` | a marked block that points the coordinator to `.flow/coordinator.md` |
| `.claude/` | a short pointer to the coordinator instructions, the guard hook, the optional `researcher` subagent |
| `.pi/` | guard extension, skills (only if Pi plays a worker role) |
| `.opencode/`, `opencode.json` | the agent file with permissions for the role OpenCode plays, skills |
| `.flow/roles/` | role text for tools that receive it in the spec instead of a file of their own |

Installing again refreshes `.flow/lib`. Generated files you changed are kept and listed; your project's
`checks` and `limits` are kept in both modes.

Then open a fresh coordinator session in Orca, in the project, and ask it to run the flow. It reads
`.flow/coordinator.md` through the `AGENTS.md` block.

## Configure

`harness.config.json` is the only place that names agents and models:

```json
{
  "version": 2,
  "roles": {
    "coordinator": { "agent": "claude" },
    "implementer": { "agent": "pi", "model": "provider/model" },
    "reviewer": { "agent": "pi", "model": "provider/model" },
    "researcher": { "agent": "claude", "model": "haiku" }
  }
}
```

- `researcher` is optional and must use the coordinator's agent (it runs inside that session).
- Any agent can be the implementer or the reviewer, even the same one in both (for example Claude with
  different models). See [Agent combinations](#agent-combinations) for what each tool guards.
- The coordinator and the researcher need an adapter (Claude Code today).
- `node .flow/lib/cli.mjs preflight` makes one real call per role, shows the resolved model version
  and prints what hard guard each role really has.

## Agent combinations

Pick any agent for each worker role in `harness.config.json`. What differs is how hard the role's rules
are enforced, and each tool's limit:

| Tool | Coordinator | Implementer | Reviewer | Guard for a worker role | Limit |
|---|---|---|---|---|---|
| Claude Code | yes (+ researcher) | yes | yes | PreToolUse hook; applies the rules of the role of the terminal | any number of roles, with different models |
| Pi | no | yes | yes | one extension; applies the rules of the role of the terminal | both roles allowed |
| OpenCode | no | yes | yes | agent file with permissions for the role | one worker role per project (its default agent is a single file) |
| other agent | instructions only | instructions only | instructions only | none: the role text travels in the spec | nothing blocks a forbidden command |

Examples that work: Claude for all three roles (say `opus` coordinating, `haiku` implementing, `sonnet`
reviewing); Pi implements and OpenCode reviews; OpenCode implements and Pi reviews; Claude coordinates
and any other agent reviews, unguarded. A role without a guard of its own is listed by `preflight`.

The role text of a worker travels in the spec for Claude, Pi and any other agent, and in the agent file
for OpenCode. The guards tell a worker from the coordinator by its terminal, which `start` records.
Exercised end to end on Orca: Claude in all three roles, Pi implementing and reviewing, Pi implementing
with OpenCode reviewing, and OpenCode implementing with Pi reviewing. **Known problem:** with OpenCode
2.4.5, a worker launched by Orca can start as the default agent on another model, so its permissions do
not apply; prefer Pi or Claude for worker roles until that is fixed. The other combinations have code and tests but have not been run
live. Known holes: a reviewer on Claude or Pi can still write files with an interpreter (`node -e`),
and OpenCode permissions are glob patterns, so an unusual way to chain commands may slip past them;
see `docs/failures.md`.

## What is enforced, and where

| Rule | Enforced by |
|---|---|
| Coordinator cannot start workers by hand; risky Orca commands ask you | Claude Code PreToolUse hook |
| Implementer cannot commit, delegate, drive the browser, start other agents | Pi extension, Claude hook, OpenCode permissions |
| Reviewer writes only its report and changes nothing in the project | OpenCode permissions, Claude hook, Pi extension (the hook and the extension tell the role by the worker's terminal) |
| No agent reads secret files (`.env`, `<name>.env`; samples allowed) | hook, extension, permissions |
| Writes to global agent config ask you | hook, extension |
| One attempt per stage; one fix round; no second review | CLI |
| A pass without evidence does not close the run | CLI (`--user-approved` after you accept) |
| Spec files committed before a worktree run starts | CLI |

A coordinator without an adapter guard (`other`) has instructions only. Secret-file detection works on
file names and command text, so it is partial by nature; see the limits in `docs/failures.md`.

## Commands

All through `node .flow/lib/cli.mjs <command>`. The coordinator runs them; you rarely need to.

| Group | Commands |
|---|---|
| Spec | `docs-init`, `feature`, `task`, `features` |
| Run | `preflight`, `new [--worktree]`, `start`, `report`, `workers`, `close`, `release` |
| Quality and git | `check`, `branches` |
| Learning | `tokens`, `learn`, `resolve`, `note`, `memory`, `remember` |

- A run works on the branch your project folder is on. The harness creates a branch only with
  `new <run> --worktree`, which adds a separate worktree and Orca card.
- Only the latest run folder is kept, and none is committed.
- `check` looks at changed files: size limit, personal data, secrets, hand-made config with no
  `.example` model, and the project's own `checks` from `.flow/config.json`. It warns while that list is
  empty (`"none: <reason>"` records that none are needed).

## Learning

Agents record real problems (`SUGGEST:` lines, notes). The ledger in `.flow/improvements/<agent>.json`
groups them; the same item in two runs becomes a candidate. After you approve, the coordinator turns it
into the cheapest form that works: check or test, hook, rule, skill, script. Memory is read and written
by the coordinator only.

## Adding an agent

1. Add `src/adapters/<name>.mjs`: the roles it supports, the guard it gives, where its role files and
   skills go, its token reader, and `render`.
2. Register it in `src/adapters/index.mjs` and add its command and global config folder to
   `src/adapters/identity.mjs` so the shared guards recognise it.
3. Put the role instructions in `templates/` once; never name a tool in a neutral template.

## Develop

```
npm test
```

See [`AGENTS.md`](AGENTS.md) for the layout and the rules for changing the harness.

## Status

Early (0.1.0), used on real projects on Windows with Orca. Not yet verified: agents without an adapter,
every tool combination, and macOS or Linux. Token attribution is by working folder and run window.
