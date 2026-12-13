# flow-multi-agents

A small, dependency-free harness for Orca orchestration. It runs
one feature at a time through three roles, each played by the AI coding agent you choose:

- **Coordinator** plans, writes the spec, dispatches work and talks to you. It never implements or reviews.
- **Implementer** builds one task.
- **Reviewer** checks the result and never edits code.

An optional **researcher** (a cheap-model subagent) answers web and docs questions so the coordinator's
expensive model does not.

Claude Code, Pi and [OpenCode](https://opencode.ai) have adapters. Any of them can implement or review
(see [Agent combinations](#agent-combinations)); any other agent can run a worker role on instructions alone.

## Why

Most of the cost and risk in multi-agent coding comes from the same few things: a coordinator that
talks too much, workers that wander (commit, delegate, read secrets, edit what they should only
read), retries that burn tokens, and lessons that are never kept. This harness answers each with code
first (hooks, permissions, a CLI), then short instructions, then skills. Every rule traces to a
failure that was observed; see [`docs/failures.md`](docs/failures.md).

## Flow

```mermaid
flowchart TD
  A[Spec: PRD, constitution, feature, plan, task files] --> B[preflight]
  B --> C[new run: current branch, worktree only on request]
  C --> D[implement]
  D --> E[review]
  E -->|blocking items| F[one fix round]
  E -->|clean| G[close]
  F --> G
  G --> H[tokens, learn, curate memory, handoff]
```

- One run at a time, on the branch the project folder is on; a feature has its own implementer session
  (`new <run> --worktree` adds a separate worktree, branch and Orca card). Bugfixes share
  one standing session.
- The board card moves with the stage (To Do, In Progress, Review, Done).
- Workers write reports to `.flow/runs/<run>/`; the coordinator reads only a short summary (`report`).
- A `pass` must carry an `EVIDENCE:` line (the command run and the end of its output).

## Requirements

- Node.js 22.13 or newer. No npm dependencies.
- Orca with its `orca` CLI on `PATH`.
- The agent CLIs named in `harness.config.json` (by default `claude`, `pi`, `opencode`), logged in, with
  credits for the configured models.
- The target project must be a git repository, and the harness files must be **committed** before the
  first feature (a worktree contains only committed files).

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

Installing again refreshes `.flow/lib`; generated files you changed are kept (delete one to regenerate it).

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
Exercised end to end on Orca: Claude in all three roles, Pi implementing with OpenCode reviewing, and
OpenCode implementing with Pi reviewing. The other combinations have code and tests but have not been run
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
| Spec files committed before a run starts | CLI |

A coordinator without an adapter guard (`other`) has instructions only. Secret-file detection works on
file names and command text, so it is partial by nature; see the limits in `docs/failures.md`.

## Commands

All through `node .flow/lib/cli.mjs <command>`:

`preflight`, `docs-init`, `feature`, `task`, `features`, `new`, `start`, `report`, `workers`, `check`,
`close`, `branches [run]` (branches and worktrees with the next step for each), `tokens`, `learn`, `resolve`, `note`, `memory`, `remember`, `release`.

The coordinator uses them; you rarely need to. `tokens <run>` shows usage per role, read from each
tool's own data, with the models seen. `check` runs on the changed files: it fails on files over the size limit, on personal data (home paths, this machine's user name, host name and git e-mail), and on hand-made config files with no `.example` model; it warns on fixed dates, IPs and hosts. Tests are exempt; `static-ok: <reason>` marks a real constant. It also runs the project's own commands from `checks` in `.flow/config.json`; while that list is empty, `check` and `close` warn (`"none: <reason>"` records that none are needed). A reinstall keeps `checks` and `limits`. `memory` shows `docs/memory.md` with line numbers (40 lines max).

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

Verified end to end on Orca with Claude Code, Pi and OpenCode on Windows: feature worktree, board
columns, guards, reports, token report, memory curation, and the automatic wake-up of a Claude
coordinator when a worker finishes. Not yet verified: the fix stage with the newer skills, agents without
an adapter, every combination of tools (see above). Token
attribution is by working folder and run window, and the OpenCode data path of Orca is mapped for
Windows only.
