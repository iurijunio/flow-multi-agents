# Flow map

A plain-English map of the harness: how a feature goes from install to close, which file does what,
what each guard really stops, and where it can be got around. Paths are relative to the repository or
to the installed project (`.flow/` is the installed folder). Every claim below comes from reading the
code. Where a claim was also run, it says "verified (guard run)". Where it was only read, it says
"verified (read)". Anything not checked says "suspected" or "not verified".

## 1. Flow map

Each box names who acts and the command that drives the step. `cli` means `node .flow/lib/cli.mjs`.

```mermaid
flowchart TD
  A["User: node bin/install.mjs project"] --> B["Installer writes .flow, the AGENTS.md block and the adapter files"]
  B --> C["User opens a coordinator session in the project"]
  C --> D["Coordinator: cli docs-init, cli feature, cli task. User approves the spec"]
  D --> E["Coordinator: cli preflight, one real call per role"]
  E -->|FAIL| X1["Coordinator stops and asks the user"]
  E -->|all ok| F["Coordinator: cli new RUN feature"]
  F --> G["Coordinator: cli start RUN implement TASK, which runs orca worker-start"]
  G --> H["Implementer worker codes, runs cli check, writes implement-report.md"]
  H --> H2["Worker sends worker_done; Orca wakes the coordinator"]
  H2 --> I["Coordinator: cli report RUN implement"]
  I --> J["Coordinator: cli start RUN review TASK"]
  J --> K["Reviewer worker runs checks and tests, writes review-report.md"]
  K --> L["Coordinator: cli report RUN review"]
  L -->|blocking items| M["Coordinator: cli start RUN fix TASK"]
  M --> N["Implementer fixes the blocking items, writes fix-report.md"]
  N --> O["Coordinator: cli report RUN fix, then cli check"]
  L -->|no blocking items| P["Coordinator: cli close RUN"]
  O --> P
  P -->|pass without EVIDENCE| Q["Coordinator asks the user, who may accept it"]
  Q -->|user accepts| P2["Coordinator: cli close RUN --user-approved"]
  P -->|closed| R["close removes temp, writes handoff.md, prints branches"]
  P2 --> R
  R --> S["Coordinator: cli tokens, cli learn, cli remember, cli memory"]
  S --> T["Coordinator: cli release RUN only when the user says so"]
  T --> U["User decides on merge, removal or push. The harness does none of them"]
```

## 2. Worked example

Invented feature: a dark-mode toggle in a small web project. Run id `dark-mode-1`. The user has
already committed the harness files (a worktree would need them; this run does not use one).

| Step | Who | Command | Reads or writes | Can refuse, with the real text |
|---|---|---|---|---|
| 0. Install | user | `node bin/install.mjs <project>` | writes `.flow/` (copy of `src/` in `.flow/lib`), `.flow/config.json`, `.flow/coordinator.md`, `.flow/templates/`, adapter files, `AGENTS.md` block (`src/install/install.mjs:69-80`, `src/install/agents-block.mjs:15-25`) | Throws `target does not exist` (`install.mjs:70`). Files the user changed are kept and listed as "kept existing, differ from the new templates". |
| 1. Spec | coordinator | `cli docs-init`, then `cli feature dark-mode` | writes `docs/prd.md`, `docs/constitution.md`, `docs/memory.md` if missing; then `docs/features/001-dark-mode/spec.md`, `plan.md`, `tasks/` (`src/docs/scaffold.mjs:24-42`) | `feature exists: dark-mode` (`scaffold.mjs:35`); `invalid name "Dark Mode": use lowercase words joined by "-"` (`scaffold.mjs:18`) |
| 2. Task | coordinator | `cli task 001-dark-mode toggle-button` | writes `docs/features/001-dark-mode/tasks/001-toggle-button.md` (`scaffold.mjs:44-52`) | `unknown feature: <id>` (`scaffold.mjs:48`) |
| 3. Check the setup | coordinator | `cli preflight` | runs `orca status`, then one probe per worker role (`src/preflight/preflight.mjs:9-24`); writes nothing | Prints `FAIL <role>` with the tail of the output, and exits 1 (`cli.mjs:53-57`). Coordinator stops and asks. |
| 4. New run | coordinator | `cli new dark-mode-1 feature` | writes `.flow/runs/dark-mode-1/state.json`, `.flow/current-run.json`, the temp folder `<system temp>/flow-dark-mode-1`; prunes older run folders (`src/run/begin.mjs:68-74`, `new-run.mjs:9-20`, `prune.mjs:17-33`) | `run id: lowercase letters, digits and dashes only` (`new-run.mjs:10`); `run "<id>" is still active; close it first` (`new-run.mjs:13`). Warns (does not refuse) when the folder is on main or master (`begin.mjs:42`). |
| 5. Start implementer | coordinator | `cli start dark-mode-1 implement <task file>` | reads the task file; writes `.flow/runs/dark-mode-1/implement-spec.md` (`src/run/spec.mjs:5-25`); runs `orca orchestration worker-start --json --keep-open ... --spec-file ...` (`src/run/start.mjs:17-23`); records the stage in `state.json`; records the worker terminal and role in `.flow/current-run.json` (`start.mjs:57`) | `stage "implement" already ran; stop and ask the user` (`stages.mjs:13`) on a repeat; `unknown stage: <x>`. If the worker started without a dispatch id: `worker started but its dispatch id was not found; ask the user.` (`start.mjs:55`). On any failed start: `Do not retry or work around. Ask the user.` (`start.mjs:69`). |
| 5b. Hook refusal (coordinator tries by hand) | coordinator | `orca orchestration worker-start ...` typed directly | nothing written (the Claude hook decides) | `Use \`node .flow/lib/cli.mjs start\`.` (`src/guard/rules.mjs:13`), only in a Claude Code coordinator |
| 6. Implementer works | implementer (Pi or other) | `node .flow/lib/cli.mjs check`, edits, tests | edits project files; writes `.flow/runs/dark-mode-1/implement-report.md` in the shape from `src/report/report.mjs:6-13`; sends `worker_done` (`spec.mjs:21-23`) | Pi guard: `Workers do not change git history.` for `git commit` (`rules.mjs:23`). `Workers do not delegate.` for `orca ... worker-start` (`rules.mjs:24`). |
| 7. Read the report | coordinator | `cli report dark-mode-1 implement` | reads the report (`src/report/report.mjs:41`, called from `cli.mjs:34-38`); also appends SUGGEST lines to `.flow/improvements/implementer.json` (`src/learn/harvest.mjs:6-11`) | Prints `verdict=pass blocking=0 minor=0 file=...`. A pass with no evidence adds `WARNING: pass without EVIDENCE; not verified` (`report.mjs:46`). A missing report throws (ENOENT). |
| 8. Start reviewer | coordinator | `cli start dark-mode-1 review <review task>` | same as step 5, role reviewer; `stageRefusal` needs `implement` to have started (`stages.mjs:16`) | `stage "review" requires "implement" first` (`stages.mjs:17`) |
| 9. Reviewer works | reviewer (Pi or other) | `cli check`, tests, reads the diff | writes only `.flow/runs/dark-mode-1/review-report.md` and its temp folder | Pi guard (reviewer): `The reviewer writes only its report under .flow/runs/<run>/ (and the run temp folder).` (`rules.mjs:57`). Shell write: `The reviewer does not write files from the shell; write only the report.` (`rules.mjs:42`). |
| 10. Fix (only if blocking items) | coordinator | `cli start dark-mode-1 fix <task>`, then `cli report dark-mode-1 fix` | writes the fix spec and sends it to the implementer's existing session: `orca orchestration send --to dispatch:<id> --subject fix --body-file <spec>` | `stage "fix" requires "review" first` (`stages.mjs:17`). Nothing in code checks that the review had blocking items; that is a coordinator rule (`templates/coordinator.md`, step 6). |
| 11. Close | coordinator | `cli close dark-mode-1` | reads `state.json` and the reports; deletes the run temp folder; sets `closedAt`; clears `current-run.json` (only when this run is the active one); writes `.flow/handoff.md`; prints the branch report (`src/run/close.mjs:28-42`, `handoff.mjs:28-39`, `cli.mjs:83`) | `not closed: pass without EVIDENCE in review; tell the user and ask. Only after they accept it: close dark-mode-1 --user-approved` (`close.mjs:31`). Lists new files in the system temp folder as "not deleted, ask the user". |
| 12. Learning | coordinator | `cli tokens dark-mode-1`, `cli learn`, `cli remember decision <line>` | reads each tool's own usage data (`src/telemetry/*`); reads `.flow/improvements/*.json`; writes `docs/memory.md` | `docs/memory.md is full (40 lines); prune it with the user first` (`memory.mjs:17`) |
| 13. Release | coordinator | `cli release dark-mode-1` | calls `orca orchestration worker-release` for each worker of the run (`close.mjs:55-67`) | Nothing in code checks that the user asked. That is a coordinator rule (`templates/coordinator.md`, step 9). |
| 14. Merge | user | `git merge --no-ff feature/...` or a removal command, typed by the user | nothing from the harness; `cli branches` only prints the commands (`src/run/branches.mjs:1-3`) | none |

## 3. Folder and file reference

Every tracked file under `bin/`, `src/` and `templates/` is listed once (checked against `git ls-files`).
"Used by" names the modules that import it; `tests/` is covered by one line per folder at the end.
`.flow/lib/` in an installed project is a copy of `src/`.

### bin/

| File | What it does | Used by |
|---|---|---|
| `install.mjs` | Entry point of the installer: reads the arguments, calls `install`, prints what differs | the user (`node bin/install.mjs <dir> [--update]`) |

### src/ (top level)

| File | What it does | Used by |
|---|---|---|
| `cli.mjs` | The one command entry for the coordinator: maps each command name to its handler, prints the result, sets exit code 1 on refusal | run as `node .flow/lib/cli.mjs` (`run/paths.mjs:14`) |
| `config.mjs` | Reads and checks `.flow/config.json` (version, roles, agents, models, checks) | `cli.mjs`, `install/install.mjs` |
| `proc.mjs` | Runs external commands safely (Windows quoting, timeouts); `runLine` runs a full shell line | `check/*`, `preflight`, `run/*` (most run modules) |

### src/adapters/

| File | What it does | Used by |
|---|---|---|
| `index.mjs` | Registry of the adapters; `markerOf`, `roleInSpec`, `adapterOf` | `config.mjs`, `install/install.mjs`, `preflight`, `run/feature-worktree.mjs`, `run/start.mjs`, `telemetry/report.mjs` |
| `identity.mjs` | Command name and global config folder of each agent tool, for the shared guards | `guard/rules.mjs`, `opencode-permissions.mjs` |
| `model-format.mjs` | The `provider/model` pattern shared by Pi and OpenCode | `pi.mjs`, `opencode.mjs` |
| `claude.mjs` | Claude Code adapter: pointer file, PreToolUse hook entry, researcher agent, probe | `index.mjs` |
| `claude-hook.mjs` | The Claude Code hook script: decides allow, ask or deny for each tool call | run by Claude Code from `.claude/settings.json` (not imported) |
| `pi.mjs` | Pi adapter: extension file, system prompt file, settings, skills folder | `index.mjs` |
| `opencode.mjs` | OpenCode adapter: agent file with permissions, `opencode.json` | `index.mjs` |
| `opencode-permissions.mjs` | Builds the permission lines of an OpenCode agent file, per role | `opencode.mjs` |
| `other.mjs` | Adapter for any other coordinator: instructions only, no guard | `index.mjs` |

### src/check/

| File | What it does | Used by |
|---|---|---|
| `check.mjs` | Runs the blocking checks (size, personal data, secrets, hand-made files, project commands) and the warnings | `cli.mjs` |
| `changed-files.mjs` | Lists the changed files from `git status` | `check.mjs` |
| `file-kinds.mjs` | Which files are code or text, what a test file is, what a comment line is | `check.mjs`, `manual-files.mjs`, `personal-data.mjs`, `secrets-in-text.mjs`, `static-values.mjs` |
| `leftover-files.mjs` | New scripts of a run that nothing mentions; `close` refuses them | `close.mjs` |
| `new-artifacts.mjs` | Files a run wrote that are not code or docs; `close` lists them | `close.mjs` |
| `manual-files.mjs` | Finds config files a person must create by hand and that have no `.example` model | `check.mjs` |
| `personal-data.mjs` | Finds home paths, the machine user name, host name and git e-mail in text files | `check.mjs` |
| `project-checks.mjs` | Validates the `checks` field and writes the "no project checks" notice | `check.mjs`, `cli.mjs`, `config.mjs`, `install/install.mjs` |
| `read-lines.mjs` | Reads the lines of a file, or none when the file is big or unreadable | `manual-files.mjs`, `personal-data.mjs`, `secrets-in-text.mjs`, `static-values.mjs` |
| `secrets-in-text.mjs` | Finds known token shapes and secret assignments in text files | `check.mjs` |
| `static-values.mjs` | Warns about fixed dates, years, IPs, hosts, ports and absolute paths in code | `check.mjs` |

### src/docs/

| File | What it does | Used by |
|---|---|---|
| `layout.mjs` | Names of the project's spec folders (`docs`, `docs/features`, `tasks`) | `memory.mjs`, `scaffold.mjs`, `run/begin.mjs` |
| `memory.mjs` | `remember` and `memory`: adds a line to `docs/memory.md`, refuses above 40 lines | `cli.mjs` |
| `scaffold.mjs` | `docs-init`, `feature`, `task`, `features`: creates spec files from the templates | `cli.mjs` |

### src/guard/

| File | What it does | Used by |
|---|---|---|
| `rules.mjs` | The hard rules: coordinator commands, worker commands, reviewer shell and write rules, secret and global-config checks | `adapters/claude-hook.mjs`, `templates/adapters/pi-guard.ts` (imported by the Pi extension) |
| `secret-files.mjs` | What counts as a secret file (`.env`, `<name>.env`, samples allowed) and the glob lists | `opencode-permissions.mjs`, `rules.mjs` |
| `browser-commands.mjs` | The list of Orca browser commands; reviewer may use them, implementer may not | `opencode-permissions.mjs`, `rules.mjs` |

### src/install/

| File | What it does | Used by |
|---|---|---|
| `install.mjs` | Copies `src/` to `.flow/lib`, builds every generated file, keeps changed files unless `--update`, merges JSON files | `bin/install.mjs` |
| `template.mjs` | Fills `{{name}}` variables in templates; an unknown name is an error | `install.mjs` |
| `agents-block.mjs` | Writes the marked "Flow harness" block in `AGENTS.md` | `install.mjs` |

### src/learn/

| File | What it does | Used by |
|---|---|---|
| `ledger.mjs` | Reads and writes `.flow/improvements/<agent>.json`; counts repeats across runs | `cli.mjs`, `harvest.mjs`, `learn.mjs` |
| `harvest.mjs` | Turns the SUGGEST lines of a report into ledger notes | `cli.mjs` |
| `learn.mjs` | The `learn` output: open items, CANDIDATE marks | `cli.mjs` |

### src/preflight/

| File | What it does | Used by |
|---|---|---|
| `preflight.mjs` | One real call per worker role, plus the guard each role really has | `cli.mjs` |

### src/report/

| File | What it does | Used by |
|---|---|---|
| `report.mjs` | The report format: the template text, the parser, the one-line summary | `cli.mjs`, `install/template.mjs`, `run/close.mjs`, `run/handoff.mjs`, `run/spec.mjs` |

### src/roles/

| File | What it does | Used by |
|---|---|---|
| `roles.mjs` | The role names, optional researcher, the skills of each role, skill paths | `config.mjs`, `install/install.mjs`, `preflight.mjs`, `run/feature-worktree.mjs`, `run/start.mjs`, `telemetry/report.mjs`, `adapters/opencode-permissions.mjs` |

### src/run/

| File | What it does | Used by |
|---|---|---|
| `begin.mjs` | `new`: starts a run in the project folder (or a worktree with `--worktree`), with `--worktree`, refuses when `docs/` has uncommitted changes | `cli.mjs` |
| `board.mjs` | Moves the Orca card of a worktree (todo, in-progress, in-review, completed) | `begin.mjs`, `close.mjs`, `start.mjs` |
| `branches.mjs` | `branches`: reads git and prints the next step for each feature branch; changes nothing | `cli.mjs`, `begin.mjs` |
| `close.mjs` | `close` and `release`: refuses unverified passes, removes the temp folder, clears the run marker | `cli.mjs`, `begin.mjs` |
| `current-run.mjs` | Reads and writes `.flow/current-run.json`, including the terminal-to-role list | `cli.mjs`, `begin.mjs`, `close.mjs`, `new-run.mjs`, `start.mjs`, `adapters/claude-hook.mjs`, `templates/adapters/pi-guard.ts` |
| `feature-worktree.mjs` | Creates and removes the Orca worktree of a feature; checks the harness files are in it | `begin.mjs`, `branches.mjs`, `handoff.mjs` |
| `handoff.mjs` | Writes `.flow/handoff.md` at close | `cli.mjs` |
| `kinds.mjs` | The two run kinds, feature and bugfix, and the default | `new-run.mjs`, `state.mjs` |
| `new-run.mjs` | Creates the run folder, `state.json` and the current-run marker | `begin.mjs` |
| `paths.mjs` | Every path and name of the `.flow` layout | most `run/`, `adapters/`, `guard/`, `install/` modules |
| `prune.mjs` | Removes older run folders when a new run starts | `begin.mjs` |
| `receipt.mjs` | Reads the `worker-start` receipt: dispatch id, terminal, short summary | `start.mjs` |
| `sessions.mjs` | Which worker session a stage talks to (own session for a feature, standing one for bugfix) | `close.mjs`, `start.mjs` |
| `spec.mjs` | Builds the spec a worker gets: role text, the task, the fixed obligations, the report shape | `start.mjs` |
| `stages.mjs` | The stage rules: implement, review, fix; refusal texts | `learn/harvest.mjs`, `handoff.mjs`, `sessions.mjs`, `start.mjs` |
| `standing-session.mjs` | Reads and writes `.flow/bugfix-session.json` | `close.mjs`, `prune.mjs`, `start.mjs` |
| `start.mjs` | `start`: the only way work reaches a worker; launches it, records the stage and the terminal | `cli.mjs` |
| `state.mjs` | Reads and writes `state.json` of a run | most `run/` modules, `cli.mjs` |
| `tempwatch.mjs` | Lists entries created in the system temp folder during the run (never deletes) | `close.mjs` |
| `versioned-file.mjs` | Reads and writes the small JSON files with a format version | `current-run.mjs`, `standing-session.mjs`, `state.mjs`, `learn/ledger.mjs` |
| `workers.mjs` | `workers <run>`: one line per worker of the run from `orca worker-list` | `cli.mjs` |

### src/telemetry/

| File | What it does | Used by |
|---|---|---|
| `claude.mjs` | Token usage per run from Claude Code's session files | `adapters/claude.mjs` (`usage`) |
| `jsonl.mjs` | Reads the JSONL session files of Pi and Claude | `claude.mjs`, `pi.mjs` |
| `opencode.mjs` | Token usage per run from OpenCode's SQLite database (read only) | `adapters/opencode.mjs` (`usage`) |
| `pi.mjs` | Token usage per run from Pi's session files | `adapters/pi.mjs` (`usage`) |
| `report.mjs` | The `tokens` output per role, with the HINT | `cli.mjs` |
| `usage.mjs` | The common usage shape, sums and the printed format | `claude.mjs`, `opencode.mjs`, `pi.mjs`, `report.mjs` |

### templates/adapters/

| File | What it does | Used by |
|---|---|---|
| `claude-researcher.md` | Agent file of the optional researcher (Claude subagent) | `adapters/claude.mjs` (render) |
| `opencode-agent.md` | Agent file for an OpenCode worker, with the permission lines | `adapters/opencode.mjs` (render) |
| `pi-guard.ts` | Pi extension: applies the role rules to each tool call, sets TEMP | `adapters/pi.mjs` (render) |

### templates/ (other)

| File | What it does | Used by |
|---|---|---|
| `code-standards.md` | Language-neutral code standard, installed as `.flow/code-standards.md` | `install/install.mjs` |
| `coordinator.md` | The coordinator's procedure and rules; installed as `.flow/coordinator.md` | `install/install.mjs` |
| `docs/constitution.md` | Template for `docs/constitution.md` | `install/install.mjs` (copied to `.flow/templates`), `docs/scaffold.mjs` |
| `docs/memory.md` | Template for `docs/memory.md` | same |
| `docs/plan.md` | Template for a feature plan | same |
| `docs/prd.md` | Template for `docs/prd.md` | same |
| `docs/spec.md` | Template for a feature spec | same |
| `docs/task.md` | Template for a task file | same |
| `roles/implementer.md` | Role text of the implementer | `install/install.mjs` (file or spec, `roleInSpec`) |
| `roles/researcher.md` | Role text of the researcher | `install/install.mjs` (only when the researcher is configured) |
| `roles/reviewer.md` | Role text of the reviewer | `install/install.mjs` |
| `rules/research-on.md` | Coordinator text when a researcher is configured | `install/install.mjs` (`researchRule`) |
| `rules/research-off.md` | Coordinator text when no researcher is configured | `install/install.mjs` (`researchRule`) |
| `skills/architecture-review.md` | Reviewer skill: the review procedure, BLOCKING, MINOR, SUGGEST | `install/install.mjs` via `roles/roles.mjs` (reviewer) |
| `skills/browser-test.md` | Reviewer skill: browser testing with Orca's browser | same (reviewer) |
| `skills/curate-memory.md` | Coordinator skill: keep `docs/memory.md` lean | same (coordinator) |
| `skills/fix-from-review.md` | Implementer skill: the fix round | same (implementer) |
| `skills/ground-truth.md` | Implementer skill: read a real sample before coding against it | same (implementer) |
| `skills/humanize.md` | Coordinator skill: plain prose for project docs | same (coordinator) |
| `skills/ponytail.md` | Implementer skill: the smallest complete change | same (implementer) |
| `skills/promote-improvement.md` | Coordinator skill: turn CANDIDATE items into checks, rules or skills | same (coordinator) |
| `skills/research.md` | Researcher skill: answer one research question | same (researcher) |
| `skills/surgical-change.md` | Implementer skill: change only what the task names | same (implementer) |

Note: `templates/skills/*.md` are copied to `.flow/skills/` or to the tool's own skills folder, and the
spec names the path a worker must read.

### tests/ (one line per folder, `node --test` over `tests/**/*.test.mjs`)

- `tests/adapters/`: adapter registry, per-tool rendering, OpenCode role files.
- `tests/check/`: each mechanical check, plus `with-files.mjs` (a helper that builds a temp project).
- `tests/cli.test.mjs`: loads the CLI so a name clash shows up.
- `tests/config/`: config validation.
- `tests/docs/`: spec scaffold.
- `tests/guard/`: role rules, command rules, secret files.
- `tests/install/`: installer, agents block, skill files.
- `tests/learn/`: ledger.
- `tests/report/`: report parser and summary.
- `tests/run/`: runs, stages, start, close, worktrees, board, prune, receipt, sessions, spec, temp folders.
- `tests/telemetry/`: usage readers and the report.
- About 118 test cases in all (counted by grep; `npm test` was not run for this map).

## 4. Files the harness writes into a project

The installer writes the first group. The run files in `.flow/runs/` and the other `.flow` files come
from the CLI. "Read by" lists the code that reads each file, or the agent that reads it when that is the
only reader.

| Path | Written by | Read by |
|---|---|---|
| `.flow/lib/**` (copy of `src/`) | `install/install.mjs:73-74` (old copy removed first) | `cli.mjs` (run as `node .flow/lib/cli.mjs`); `adapters/claude-hook.mjs` (Claude hook); `templates/adapters/pi-guard.ts` (Pi extension, imports `guard/rules.mjs` and `run/current-run.mjs`) |
| `.flow/config.json` | `install.mjs:27`, merged with the project's own `checks` and `limits` (`install.mjs:16-20`) | `config.mjs` (every CLI call); `check/project-checks.mjs` via `cli.mjs check` |
| `.flow/.gitignore` | `install.mjs:28` | git: ignores `runs/`, `current-run.json`, `bugfix-session.json`, `handoff.md` |
| `.flow/code-standards.md` | `install.mjs:29` | the workers (spec obligation); the `architecture-review` skill |
| `.flow/coordinator.md` | `install.mjs:30` | the coordinator, through the `AGENTS.md` block and `.claude/rules/flow.md` |
| `.flow/roles/<role>.md` | `install.mjs:37`, only when the role text travels in the spec | `run/start.mjs` (`roleText`) |
| `.flow/skills/<name>.md` | `install.mjs:41-43` (neutral skills) | the coordinator and workers whose tool has no skills folder (by path, named in the spec) |
| `.flow/templates/<name>.md` | `install.mjs:32` | `docs/scaffold.mjs` (`templatePath`) |
| `.flow/runs/<run>/state.json` | `run/new-run.mjs:17`, `begin.mjs` (branch, worktree), `start.mjs:53` (stages), `close.mjs:34,64` (closedAt, releasedAt) | `cli.mjs` (`report`, `close`, `tokens`, `workers`), `handoff.mjs`, `prune.mjs`, `close.mjs` |
| `.flow/runs/<run>/<stage>-spec.md` | `run/start.mjs:50` (`buildSpec`) | the worker (given by path to `orca worker-start --spec-file` and `orca send --body-file`) |
| `.flow/runs/<run>/<stage>-report.md` | the worker, as its last step | `report.mjs` (`cli report`), `close.mjs` (`unverifiedStages`), `handoff.mjs` (`verdictOf`) |
| `.flow/runs/<run>/implement-task.md`, `review-task.md` | the coordinator, by hand (`templates/coordinator.md` steps 3 and 5) | `start.mjs:50` (the task text is copied into the spec); no code checks its format |
| `.flow/current-run.json` | `new-run.mjs:18`, `begin.mjs:19` (worktree copy), `start.mjs:57` via `current-run.mjs:setWorker` (workers list) | `cli.mjs`, `claude-hook.mjs`, the Pi extension, `close.mjs`, `start.mjs` |
| `.flow/bugfix-session.json` | `start.mjs:58` (bugfix implementer only) | `standing-session.mjs` readers: `start.mjs`, `close.mjs`, `prune.mjs` |
| `.flow/handoff.md` | `run/handoff.mjs:37` at `close` | the next coordinator session (rule in `templates/coordinator.md`); not read by code |
| `.flow/improvements/<agent>.json` | `learn/ledger.mjs:36,42,54` (from `cli note`, `cli report` SUGGEST lines, `cli resolve`) | `learn/learn.mjs` (`cli learn`), `ledger.mjs` |
| `AGENTS.md` (marked block only) | `install/agents-block.mjs:24` | every coordinator (any tool) |
| `.claude/settings.json` (one hook entry, merged) | `adapters/claude.mjs:8-14` via `install.mjs:77` | Claude Code |
| `.claude/rules/flow.md` | `adapters/claude.mjs:46` | Claude Code (always loaded pointer) |
| `.claude/agents/researcher.md` | `adapters/claude.mjs:44` (only with a researcher) | Claude Code (subagent) |
| `.pi/APPEND_SYSTEM.md`, `.pi/settings.json`, `.pi/extensions/flow-guard.ts` | `adapters/pi.mjs:22-28` | Pi |
| `.pi/skills/<name>/SKILL.md` | `install.mjs:41` via `roles/roles.mjs:skillFiles` | Pi |
| `.opencode/agents/<role>.md`, `opencode.json` | `adapters/opencode.mjs:27-28` | OpenCode |
| `.opencode/skills/<name>/SKILL.md` | `install.mjs:41` | OpenCode |
| `docs/prd.md`, `docs/constitution.md`, `docs/memory.md` | `docs/scaffold.mjs:24-30` (only when missing) | the coordinator; `docs/memory.mjs` (`remember`, `memory`) |
| `docs/features/<NNN-slug>/spec.md`, `plan.md`, `tasks/NNN-slug.md` | `docs/scaffold.mjs:32-52` | the coordinator; `cli features`; `begin.mjs` (`uncommittedDocs`) |
| `docs/research/<slug>.md` | the researcher, by its skill and rule text | the coordinator reads its summary only |
| `<system temp>/flow-<run>/` (outside the project) | `new-run.mjs:16` | workers (TEMP redirect in the Pi extension); `close.mjs:33` removes it; `tempwatch.mjs` lists what else appeared |
| Orca worktree and branch `feature/<run>` (only with `--worktree`) | `run/feature-worktree.mjs:32-38` through `orca worktree create` | `branches.mjs`, `handoff.mjs` |

## 5. Guards

"Code" gives the place that enforces the rule. "Known way around" is what I found (see section 6 for
the new ones, with status).

| Rule | Code that enforces it | Known way around |
|---|---|---|
| A Claude coordinator cannot start a worker by hand | `guard/rules.mjs:13` through `adapters/claude-hook.mjs:22` | Only a Claude Code coordinator has the hook. Any other coordinator has none (`adapters/other.mjs:13`). A worker started through another command text is not matched by the regex. |
| Manual terminals, unsupervised dispatch, approvals and reset ask the user | `guard/rules.mjs:14-18` (ask) | Same scope as above. `ask` is a prompt, so the user can accept it. |
| The coordinator asks before reading a secret file | `guard/rules.mjs:19`; `guard/secret-files.mjs:45-53`; `claude-hook.mjs:22` | Partial by nature, see failures.md ("Not solved"). |
| A worker does not commit, push, reset, clean, checkout, restore or rebase | `guard/rules.mjs:23` (Pi and Claude); `adapters/opencode-permissions.mjs:21` (OpenCode, glob) | `git -C <dir> commit` and `git -c x=y commit` pass (section 6, L1). `git merge`, `git switch`, `git stash`, `git add` are not listed for the implementer (L2). |
| A worker does not delegate | `guard/rules.mjs:24` (Pi and Claude workers); `opencode-permissions.mjs:22` (OpenCode implementer) | An OpenCode reviewer is allowed `orca orchestration *`, which includes worker-start (L16). An interpreter (`node -e`) is not checked. |
| A worker does not start another agent | `guard/rules.mjs:27`; `opencode-permissions.mjs:24` | Only at the start of a command: `npx claude ...` and `env X=1 claude ...` pass (L4, tested). |
| Only the reviewer may use the browser | `guard/rules.mjs:10,25`; `opencode-permissions.mjs:23` | Other interpreters that drive a browser are not listed. |
| The reviewer changes no project file | `guard/rules.mjs:40-44` (shell), `:54-58` (write), `:72-77` (call); `opencode-permissions.mjs:36,39-41` | Redirect without a space (L5), `git -C ... add` (L3), absolute path with `..` after the run folder (L28), `NotebookEdit` and `MultiEdit` never reach the hook (L12), interpreters (known, failures.md). |
| The reviewer does not run git add, stash, apply, merge, pull, mv, rm, am or cherry-pick | `guard/rules.mjs:43` | `git -C <dir> add` (L3). OpenCode is safe here: its allow list has no git add. |
| Writes to global agent config ask the user | `guard/rules.mjs:65-69` (file tools); `claude-hook.mjs:22` | Shell writes are not checked (L11). In Pi the "ask" becomes a block (L13). `NotebookEdit` and `MultiEdit` never reach the hook (L12). |
| Only one run is active | `run/new-run.mjs:12-13` | `start` does not check the run is the active one (L9). |
| One attempt per stage; a repeat needs the user | `run/stages.mjs:11-13`; `run/start.mjs:46-47` | The implementer can edit `state.json` (L6). |
| `review` needs `implement`; `fix` needs `review` | `run/stages.mjs:16-17` | `fix` needs no blocking items (L10). |
| A pass without EVIDENCE does not close the run | `run/close.mjs:14-31`; `report/report.mjs:16-25` (`evidenceOf`), `:46` (warning) | The implementer can write any report (L6). An invented EVIDENCE line passes (failures.md). `--user-approved` is a coordinator choice. |
| A worker is recognised by its terminal | `run/start.mjs:57`; `run/current-run.mjs:16-28`; `claude-hook.mjs:12-19`; `pi-guard.ts:17` | The implementer can edit `.flow/current-run.json` (L8). An unknown terminal gets the implementer rules in Pi (L14). |
| A feature worktree starts with the harness files and the spec committed | `run/begin.mjs:25-28,70`; `run/feature-worktree.mjs:56-61` | Only `docs/` is checked. Uncommitted code is not seen by the worker (failures.md). |
| Worker temp files go to the run folder | `templates/adapters/pi-guard.ts:9-10` (Pi, only with `ORCA_PANE_KEY`); `run/close.mjs:33` | OpenCode and Claude workers have no TEMP redirect (failures.md). Pi guard is off without `ORCA_PANE_KEY` (L14, L15). |
| Workers never wait on the user | none in code: `templates/roles/*.md` (text) | Text only. |
| `release` only when the user says so | none in code: `run/close.mjs:55-67`; text in `templates/coordinator.md` step 9 | Text only (L17). |
| The harness never merges, removes branches or pushes | no code path calls merge, push or branch removal (`run/branches.mjs:1-3`, `:86-92` only read git); `templates/coordinator.md` (text) | Enforced by absence of code. The user runs those commands. |
| `docs/memory.md` stays at 40 lines | `docs/memory.mjs:7,17` | Edited by hand (the file is plain text). |
| Blocking checks: size, personal data, secrets, hand-made files, project commands | `check/check.mjs:26-39` and the check modules | Pattern based. Project commands come from `.flow/config.json`, which a worker can edit (L7). |

## 6. Possible loopholes

Status: "verified (guard run)" = I ran the guard function with `node` and got the result shown.
"verified (read)" = the code clearly does this, but I did not run it live. "suspected" = I could not
confirm it from the code alone. Items listed in `docs/failures.md` are in 6a; new items are in 6b.
Nothing was run against Orca, Pi, OpenCode or Claude Code live.

### Fix first (checked by a second review against the code)

**Status, 2026-12-14:** items 1 to 4 (A, L1, L2, L3, B, C, L6, L7, L8 and also D, E, L28) are fixed; section 6 and the line numbers describe the code before the fix. What is still not covered is in `docs/failures.md`. Order 5 (L9, L5) is open.

| Order | Item | Why it matters |
|---|---|---|
| 1 | A: the EVIDENCE gate falls open | a normal formatting slip closes the run unreviewed |
| 2 | L2, L1, L3: git commands not denied | `git stash` or `git switch` is an ordinary agent move |
| 3 | B: a worker is not recognised | it gets the wrong rules, possibly none against `git commit` |
| 4 | C, L6, L7, L8: a worker can drive the harness or edit its state | mostly deliberate, except `config.json` checks |
| 5 | L9, L5, L28, D: run and write checks | small fixes |

Overstated or not worth acting on: L12, L15, L17, L18 (the trigger, not the mechanism) and L23.

### 6a. Already listed in docs/failures.md

- Reviewer writes with interpreters (`node -e`, `python -c`) on Claude and Pi. Known.
- Secret-file guard is by name and command text only; indirect reads are not covered. Known.
- The Claude hook may not tell a researcher subagent from the coordinator. Known.
- OpenCode permissions are globs; a newline or unusual chaining may pass. Known (README, failures.md).
- OpenCode as a worker may start on the wrong agent (failures.md row about `--prompt`). Known.
- Seconds between `start` and the terminal being recorded: a worker is not yet recognised. Known.
- OpenCode has no TEMP redirect. Known.
- An invented EVIDENCE line passes `close`. Known.
- `rm -rf` in Pi is not blocked (decision recorded in failures.md). Known.
- Implementer shell limits are text only for some tool combinations. Known.

### 6b. New loopholes

Each item: location, scenario, status.

- **L1. Git options before the subcommand bypass the implementer deny.** `guard/rules.mjs:23` and `adapters/opencode-permissions.mjs:21`. Scenario: the implementer runs `git -C . commit -m "x"` or `git -c user.name=x commit`. Status: verified (guard run: both return null for the implementer). OpenCode: verified (read): the glob `git commit*` does not match `git -C ...`.
- **L2. Implementer may merge, switch, stash or stage.** `guard/rules.mjs:23`, `opencode-permissions.mjs:21`. Scenario: the implementer runs `git merge feature/x` or `git switch main` inside the project folder, changing the branch under the coordinator. Status: verified (guard run: `git merge`, `git switch`, `git stash`, `git add -A` all return null for the implementer). OpenCode: verified (read): the deny list has none of these, but `shell * allow` is the base line.
- **L3. Reviewer may stage files with `git -C`.** `guard/rules.mjs:43`. Scenario: a Pi or Claude reviewer runs `git -C . add -A`. Status: verified (guard run: null for the reviewer). OpenCode reviewer: safe (its allow list has no `git add`).
- **L4. Worker may start another agent after `npx` or `env`.** `guard/rules.mjs:27` only matches at the start of a command. Scenario: the implementer runs `npx claude -p "..."` or `env X=1 claude -p "..."`. Status: verified (guard run: both null for the implementer).
- **L5. Reviewer may write a file with a redirect that has no space before it.** `guard/rules.mjs:40` needs whitespace or the start of the line before the `>`. Scenario: `echo x>notes.txt`, `cmd &> out.txt`, `echo x >| out.txt`. Status: verified (guard run: all null for the reviewer). Known family: failures.md mentions `>` and `node -e`, not these forms.
- **L6. Implementer may overwrite other reports and the run state.** `guard/rules.mjs:72-77` (the implementer gets only the secret and global-config checks), and `run/stages.mjs:9-20`, `run/close.mjs:14-31`, `run/report.mjs:16-25`. Scenarios: (a) the implementer writes `.flow/runs/<run>/review-report.md` with `VERDICT: pass` and an EVIDENCE line, so `close` passes; (b) it removes the `review` entries from `state.json`, so `start ... review` is accepted again. Status: verified (guard run: writing those paths returns null for the implementer); the effect on `close` and `stages` is verified (read).
- **L7. Implementer may change code the harness runs later.** Writes to `.flow/lib/**` and `.flow/config.json` are not blocked (guard run: null for the implementer). Effects (read): `templates/adapters/pi-guard.ts:3-4` imports `.flow/lib/guard/rules.mjs` when a Pi session starts, so a changed guard applies to the next Pi session, and at once to the Claude hook. `checks` in `.flow/config.json` runs as a shell line in `check/check.mjs:34-37`, and the reviewer is allowed to run `cli check` (`opencode-permissions.mjs:15`, and `REVIEWER_ALLOWED` for OpenCode). Status: verified (guard run) for the write; the consequences verified (read) but not run.
- **L8. Implementer may change which role a terminal has.** `run/current-run.mjs:27-28` and `templates/adapters/pi-guard.ts:17`. Scenario: the implementer edits `.flow/current-run.json` and sets the reviewer's terminal entry to role `implementer`; the reviewer then loses its write limit. Also (read): a corrupted `current-run.json` makes `adapters/claude-hook.mjs:17` fall back to the coordinator rules, which do not limit reviewer writes. Status: verified (guard run: writing `.flow/current-run.json` returns null for the implementer); the effect is verified (read), not run live.
- **L9. `start` works for a closed run or for a run that is not the active one.** `run/start.mjs:44-47` checks only the stage history. `run/current-run.mjs:18-19` returns without recording anything when no run is active, so the new worker gets no role. Scenario: after `close`, `cli start <old-run> implement <task>` starts a worker the guards treat as coordinator (Claude) or implementer (Pi). Status: verified (read). Not run (needs Orca).
- **L10. `fix` can run with no blocking items.** `run/stages.mjs:9-20` checks only that `review` started. The "no blocking: skip" rule is text (`templates/coordinator.md` step 6). Scenario: a clean review is followed by `cli start <run> fix <task>`, and the implementer changes code with no finding to fix. Status: verified (read).
- **L11. Writing global agent config from a shell command is not asked.** `guard/rules.mjs:65-69` covers file tools only; `COORDINATOR_COMMANDS` (`:12-20`) and `WORKER_COMMANDS` (`:22-28`) have no global-path rule. Scenario: `echo x >> <home>/.claude/settings.json` in a Bash call. Status: verified (guard run: null for the implementer and the coordinator). This contradicts `README.md` ("Writes to global agent config ask you") and failures.md.
- **L12. Claude hook does not run for `NotebookEdit` or `MultiEdit`.** `adapters/claude.mjs:6` (`HOOK_MATCHER = "Bash|PowerShell|Edit|Write|Read|Grep"`). `adapters/claude-hook.mjs:9` treats `MultiEdit` and `NotebookEdit` as writes, but the matcher never sends them to the hook. Scenario: a Claude reviewer writes a notebook or edits several files with `NotebookEdit` or `MultiEdit`, bypassing `checkReviewerWrite`. Status: verified (read). Not run live.
- **L13. In Pi, "ask" is a block.** `templates/adapters/pi-guard.ts:19` returns `block: true` for any verdict, including `effect: "ask"`. `README.md` table says global-config writes "ask you". Effect: the user is never asked in Pi, the write is refused. Status: verified (read). Documentation mismatch.
- **L14. Pi guard depends on `ORCA_PANE_KEY`, and an unknown terminal gets the implementer rules.** `pi-guard.ts:8,14` (the whole guard is off without the variable) and `:17` (`?? "implementer"`). Scenario: a reviewer whose terminal is not yet recorded (failures.md covers the first seconds) gets the implementer rules; if the start receipt has no `terminal` field, `start.mjs:57` stores `null` and the terminal is never recorded. Status: the default is verified (read); the receipt shape is suspected (I did not see a real receipt).
- **L15. Pi guard silently off if Orca changes the variable.** `pi-guard.ts:8,14`. Scenario: if Orca renames `ORCA_PANE_KEY`, every Pi worker runs with no guard and no TEMP redirect, and nothing warns. Status: suspected (no test of the variable on a real Orca).
- **L16. OpenCode reviewer may start workers.** `adapters/opencode-permissions.mjs:13` allows `orca orchestration *` for the reviewer, and nothing denies `worker-start` or `dispatch` for it (`IMPLEMENTER_DENIED`, `:20-25`, is implementer only). The Pi and Claude guards do deny it (`guard/rules.mjs:24`). Status: verified (read).
- **L17. `release` has no check that the user asked.** `run/close.mjs:55-67` releases any run's workers when called. Only `templates/coordinator.md` step 9 says "only when the user says". Status: verified (read). Text only.
- **L18. Claude hook crash on bad input.** `adapters/claude-hook.mjs:7` parses stdin outside a `try`. Scenario: malformed hook input makes the script throw. Status: suspected: Claude Code may then run the tool call, because only exit code 2 blocks (from Claude Code's documented behaviour, not tested here).
- **L19. Run folders: the code keeps two, the docs say one.** `run/prune.mjs:17-29`: the current run is excluded, then `slice(1)` keeps the latest older run. `README.md:176` ("Only the latest run folder is kept") and the commit message say one. Status: verified (read).
- **L20. `docs/failures.md` says checks and limits are not validated.** `docs/failures.md:88`. `config.mjs:24,39` validates `checks`; `limits` is not validated (`config.mjs:9,38`). Status: verified (read). Partly stale.
- **L22. An undocumented config key: `globalSkills`.** `adapters/opencode-permissions.mjs:46` reads `roleConfig.globalSkills`. It appears in no template, README or `harness.config.json`, only in `tests/install/install.test.mjs:17`. Status: verified (grep). Looks like a dead option.
- **L23. Harness names tools and a model outside the places AGENTS.md allows.** `AGENTS.md` says tool names live only in `src/adapters` and models only in `harness.config.json`. Found: `src/telemetry/claude.mjs:8`, `pi.mjs:8`, `opencode.mjs:8-9` (tool names and paths) and `src/adapters/claude.mjs:26` (`"a model alias such as haiku"`). Status: verified (grep). Low risk, consistency issue.
- **L25. `close` accepts any run id.** `run/close.mjs:28-42` does not check the run is the active one; `clearIfActive` (`:44-52`) only clears the marker when it matches. Scenario: `close` of an old run prints a "removed" line and rewrites its handoff. Status: verified (read). Low risk.
- **L26. Stray no-op map in the scaffold.** `docs/scaffold.mjs:26` maps `name` to `[name, name]`. Harmless, but it reads as if a rename were intended. Status: verified (read).
- **L28. Reviewer write limit escaped with an absolute path.** `guard/rules.mjs:54-58` checks with `normalized.includes("/.flow/runs/<run>/")` and does not resolve `..`. Scenario: a Pi or Claude reviewer writes `<project>/.flow/runs/<run>/../../../src/x.mjs`, an absolute path, and the check allows it. A relative path with the same `..` is denied (the `/` before `.flow` is missing). Status: verified (guard run: the absolute form returns null for the reviewer; the relative form is denied).

### 6c. Found by the second review

- **A. The EVIDENCE gate falls open.** `run/close.mjs:14-24`: a missing or malformed report does not block, so `**VERDICT:** pass` or `VERDICT: pass.` closes the run. `close` also accepts `VERDICT: fail` with open blocking items, and a run with no review.
- **B. A worker is not recognised.** A reused bugfix session records no terminal in the new run, and after `close` the open tabs have no marker. Claude workers then get coordinator rules and Pi workers get implementer rules.
- **C. Workers may run the flow CLI.** `start`, `close --user-approved` and `release` are not denied by `checkWorkerCall`.
- **D. False positive.** The reviewer writing its own report with a relative path is denied, because the check wants a `/` before `.flow`.
- **E. Wrong question text.** `close --user-approved` asks "Confirm you want to retry a failed stage." (`guard/rules.mjs:16`).
- **F. Stale text in `docs/failures.md`.** `close` does not scan tasks and reports, and `new` refuses uncommitted docs only with `--worktree`.
