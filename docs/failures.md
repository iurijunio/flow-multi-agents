# Observed failures and their countermeasures

Source: portfolio-lab retrospective, 2026-12-07 (21.4M tokens; 65% of coordinator spend was
fighting a worker launch).

| Failure | Countermeasure | Enforced by |
|---|---|---|
| Too much coordinator output | three speaking moments; `report` and tailed CLI output | code (output), text (speech) |
| Unavailable model or no credits | `preflight` | code |
| Serial launch retries | one attempt per stage | code, hook |
| Costly back-and-forth | implement, review, one fix; size rule | code (rounds), text (size) |
| Overlapping roles | one role per agent; reviewer is the default OpenCode agent | permissions, Pi extension |
| Unsupervised terminal | manual terminal/dispatch asks the user | hook |
| Temp leftovers | worker `TEMP` points to the run folder via `current-run.json` (Pi); `close` removes it, clears the run and lists new entries in the system temp | code, Pi extension |
| Workers closed before the user looked | every worker is `--keep-open`; `release` only on the user's word | code |
| Reviewer could write | edit and shell deny by default | permissions |
| Silent permission prompt | reviewer rules are allow or deny, never ask | permissions |
| Global config edited mid-task | writes to global agent config ask the user | hook, Pi extension |
| Specs and reports lost in temp | kept in `.flow/runs/<run>/` | code |
| No code standard for the implementer | language-neutral core in `.flow/code-standards.md`; `check` enforces file size and project commands; agents recommend project tooling via `SUGGEST:` | code, text |
| Wrong stack (Python server in a front-end project) | spec obligation, standard section, reviewer blocks new stacks | text |
| Worker tests in the browser too | Pi guard blocks browser commands; only the reviewer has them | code |
| Silent permission prompt in a worker | coordinator denies with a reason and tells the user; `approve` asks the user; `workers` shows state and liveness | hook, text |
| Context reloaded on every fix | feature: one implementer session per run, fix goes to it; bugfix: one standing session | code |
| Specs not written before building | `docs-init`, `feature`, `task` create PRD, constitution, spec, plan and subtask files; `new` refuses uncommitted `docs/` | code |
| Features mixed in one checkout, board out of date | one worktree and branch per feature; the Orca card moves per stage (`worktree set --workspace-status`) | code |
| Same problem found again every run | ledger per agent; `report` records SUGGEST; 2 runs make a CANDIDATE; `resolve` after promotion | code, text |
| Token waste invisible | `tokens <run>` reads each tool's own data; HINT when the coordinator costs more than the workers | code |
| New session starts blind | `docs/memory.md` (40 lines), `.flow/handoff.md` at `close` | code, text |
| Over-built changes, AI-sounding docs | `ponytail` skill (Pi), `humanize` skill (Claude) | skills |
| CLI broken by a name clash, unnoticed | `tests/cli.test.mjs` loads the CLI | tests |
| Code written against a guessed format (reader returned 0, counts doubled, worktree missing files) | `ground-truth` skill (implementer) | skill |
| Tool names leaking, key-order dependence, reinstall leaving stale files, optional step breaking the main path | extra checks in `architecture-review` | skill |
| One fix round wasted on loose fixes | `fix-from-review` skill | skill |
| `pass` claimed without running anything | `EVIDENCE` line in the report; `report` warns when a pass has none | code, text |
| Research done by the coordinator on the expensive model | optional `researcher` role: Claude subagent on a cheap model (`.claude/agents/researcher.md`), `research` skill, output in `docs/research/` | config, skill |
| Agents could read secrets (`.env`); found by comparing with OpenCode's default permissions | `src/guard/secret-files.mjs`: workers denied (Pi extension, OpenCode `read` permissions, shell commands), coordinator asked (Claude hook now also matches `Read`) | code, hook, permissions |
| OpenCode probe: new project agent "not found" through the background service | probe runs `--standalone` | code |
| Coordinator rules loaded every session though used once | learning and memory moved to `promote-improvement` and `curate-memory` skills read after `close` | skills |

## Not solved or not yet verified
- Secret-file guard reads file names and command text only (partial by nature). Safer: keep `.env` outside the project tree or protect it with file-system permissions; the guard also misses indirect reads such as `grep -r KEY .` in Pi, and blocks `grep ".env" src` when a `.env` exists. Not covered: `cd app && cat prod.env` for a bare `<name>.env` (the check looks in the process folder), a bare `*` or `.*` glob, and OpenCode's own `read` permission does not normalize Windows names such as `.env::$DATA`. Details: a search tool pointed at a folder, or a program that loads `.env` itself, is not covered. Shell `rm -rf` in Pi is not blocked (decision, 2026-12-09).
- The `researcher` limit "write only `docs/research/`" is text; the Claude hook is not known to tell a subagent call from the coordinator's. Verify the hook input before making it code.
- The Claude `researcher` runs as a subagent inside the coordinator's session, so `tokens` counts it under the coordinator; its model is only visible in the session files.
- Preflight calls each CLI directly, not through Orca: the OpenCode `--prompt` launch problem needs a
  real `worker-start` to be confirmed fixed.
- Verified on real Orca (2026-12-09): feature worktree, Pi and OpenCode workers inside it, board columns, reports in the main checkout.
- The harness must be committed before the first feature (a worktree holds only committed files).
- Token attribution is by working folder and run window; the OpenCode data folder of Orca is mapped for Windows only.
- Ledger dedupe is by normalized text; paraphrases count as different notes.
- OpenCode has no `TEMP` redirect yet; leftovers are only detected by `close`.
- `check` covers file size and the commands in `checks`; function size and the rest depend on a project
  linter that an agent recommends and the user approves.
- The report format has no version: workers write it as text and a strict version line would break on
  slips. The parser rejects only a missing verdict.
- Global instructions (caveman, plugins, `~/.claude/CLAUDE.md`) still load; projects only override.

## Known gaps left by decision (architecture review, 2026-12-09)
- Folder layout: `src/config.mjs` and `src/proc.mjs` sit at the root of `src/`; `src/run/` mixes policy,
  file contracts and edge code. Split when a file next changes.
- Templates repeat a few `.flow` paths (`.flow/runs/*`, `.flow/code-standards.md`); a test guards the
  reviewer permission against `reportPath`.
- Untested: `startStage` (no-dispatch-id path), `render`, `spec`, `tempwatch`, `quote`.
- `.flow/config.json` is written by the installer, not by `config.mjs`; `checks` and `limits` are not validated.
- `templates/code-standards.md` was derived by hand from `~/.claude/standards/code-standards.md`
  (2026-12-09); reconcile when the global one changes.
| Workers limited to the one tool each adapter was tested with (Pi implements, OpenCode reviews), against the goal of free agent choice | any agent may be a worker; role text goes in the spec when the tool has no role file; `.claude/rules/flow.md` is a short pointer so a Claude worker does not load the coordinator rules; `preflight` reports roles without a role-specific guard. Verified live with Claude haiku as implementer and Claude sonnet as reviewer. Not covered: the reviewer's "no edits" rule and the implementer's shell limits are text only for those combinations | code + instructions |
| Claude hook asked approval for a *read* of the user's global agent folder (own standards file), stopping the coordinator; found with a real interactive Claude in a test project | the global-config check applies to Write/Edit/MultiEdit/NotebookEdit only; verified live (read passes, write asks) | code |
| Token report showed the same totals three times when one tool plays several roles in the same folder (found by the coordinator itself) | roles sharing tool and folder are one row, counted once. Not covered: splitting that row by role (the tool's data is per folder, not per role) | code |
| Same tool in several roles had no role-specific guard (reviewer could edit, implementer rules applied to everyone); the environment cannot tell a worker from the coordinator (same variables), only `ORCA_TERMINAL_HANDLE` differs | `start` records each worker's terminal and role in the run file; the Claude hook and the Pi extension look the session up and apply the role's rules (`checkWorkerCall`: reviewer writes only under `.flow/runs/<run>/` and temp, no file-changing commands; browser stays the reviewer's). Verified live: a Claude reviewer was denied an edit and `git add`, and allowed its report. Not covered: shell redirects and interpreters (`> file`, `node -e`) for the reviewer; the first seconds before `start` records the terminal; OpenCode as implementer (instructions only); the Pi reviewer path was unit-tested but not run live | code |
| OpenCode could only be the reviewer | OpenCode is now an implementer or a reviewer (one per project: its default agent is a single file): `opencode-permissions.mjs` builds the agent's permissions per role. Found live (that plugin has since been uninstalled from this machine; the wide denies stay because any command-wrapping plugin can do the same): the global `snip` plugin rewrote commands before the permission check (even with the full path of `snip.exe`), so a plain `git commit*` deny did not match; denies now also match after any prefix (`* git commit*`). Verified live: edit allowed, `git commit`, chained `git push`, `.env` read and `orca goto` denied, `echo` allowed. `a;git commit` (any of space, `;`, `&`, `|`, `(`) is now denied too. Not covered: a newline between commands; | code |
| Pi could not review with a guard (its extension was generated only for the implementer role) | Pi is an implementer or a reviewer, even both: one extension that applies the role of its terminal, role text in the spec (`roleInSpec`), so the roles do not collide on Pi's single system-prompt file. Reviewer shell: a redirect to a file is denied (to the run folder, the null device and `2>&1` pass). Verified live in a full run (Claude coordinator, OpenCode implementer, Pi reviewer): the reviewer's edit, `git add -A` and `echo x > notes.txt` were all denied and its report allowed. Not covered: interpreters that write (`node -e`, `python -c`); `>` inside an inline script is denied as a false positive; the instants before `start` records the terminal (it records right after the launch returns, before the model has booted) | code |
| Feature worktree started from the remote main, so docs committed locally but not pushed were missing for the workers (2 of 3 runs in a real project) | `worktree create` gets `--base-branch <local HEAD sha>` (`baseArgs`); verified with a local commit ahead of the remote. Not covered: uncommitted files still invisible (docs are checked, code is not) |
| `state.json` kept the whole temp folder listing (57 KB of 70 KB per run) to find leftovers | leftovers are entries created after `startedAt`; nothing listed is stored. Not covered: other programs creating temp files during the run are reported too |
| Every run committed `*-spec.md`, the role text and obligations repeated per stage | `runs/*/*-spec.md` is generated-ignored; reports and tasks stay. Already tracked specs need `git rm --cached` once. Not covered: no pruning of old runs |
| Workers stopped at a prompt asking the user to connect a tool (OpenCode reviewer, Firecrawl) | role text: a missing tool or connection goes to the coordinator with `orca orchestration ask`, never to the user (going on without it would change the task). Rule only, cause in OpenCode not found. The task template no longer suggests "committed" in Done when |
| The coordinator only asked "merge?" at the end of a run, with no view of branches, worktrees or unpushed commits (user feedback) | `close` and `branches [run]` print, from git, each feature branch with its next step (merge `--no-ff` into the base, remove worktree, commit first) and the unpushed count; the coordinator relays and asks, never acts. Not covered: nobody runs the merge; base is the branch checked out in the project folder; squash/rebase flows; remotes other than the upstream |
| Coordinator answers to the user were long paragraphs with filler (user feedback, screenshots); a rule like "be concise" has no effect | measurable rule in the coordinator text: answer first, paragraph <= 2 sentences, lists/tables/diagrams for structure, <= 15 lines, detail in a file. Rule only, no code check; review other rules for vague words ("short", "small") when found. Not covered: Pi and OpenCode workers' own screen verbosity (tool setting) |
| Personal data and machine-bound values in committed files: a real project had the owner's user name in 15 committed run reports/tasks and research docs, with a pushed branch (found by a one-off scan, user asked for a check) | `check` blocks absolute home paths and this machine's user name, host name and git e-mail (read where it runs, never stored; matches are described, not echoed), secrets written in files (token shapes, named secret assignments, account numbers), and code that reads a git-ignored hand-made config (`.env*`, `*local*`, `*secret*`, keys) with no `.example` model; it warns on fixed dates, years, timestamps, IPs, hosts, ports and absolute paths (`static-ok: <reason>` marks a real constant or a false positive, on any of the checks). Tests are exempt, `.flow/` outside `runs/` is skipped. `close` scans the run's tasks and reports; the spec obligation tells workers to write relative paths. Not covered: routes like `/home/x/y` that look like a home path (use the marker), history already pushed, other people's names, secrets inside code, hand-made files not named like config, any fragile value the patterns do not match (reviewer judgement via the standard and the review skill), changes made after `close` |
| A real project ran every task with `checks: []`: `check` said ok and nothing built or tested the code (user: the harness should force the team to decide) | `check` and `close` warn while `checks` is empty (`project-checks.mjs`); coordinator text asks the implementer to propose the commands and the user to approve; `"none: <reason>"` records the decision; reinstall keeps `checks` and `limits`. Not covered: it only warns (user's choice), and a command that tests nothing passes |
| After a merge and worktree removal, the next session read in `handoff.md` that the feature was still pending (written only at `close`) | the handoff no longer states pending branches; at session start the coordinator runs `branches`, read live from git. Not covered: it is a rule in the coordinator text, and progress git cannot show (a real-world test) depends on `remember` |
| OpenCode as a worker opened as its `build` agent on the free model (quota exhausted), so the reviewer's permissions did not apply; the preflight passed because it uses `opencode run --agent --model`, while Orca opens the TUI with `--prompt` only (OpenCode 2.4.5; upstream issue #63192, open: the `--prompt` session is created before the agents load; the TUI has no `--agent` or `--model`) | the default reviewer is Pi (`--model` is passed by Orca and the guard extension applies the role). Not covered: OpenCode as a worker stays unreliable until the issue is fixed, and the preflight does not exercise the way Orca launches it |
| Every feature forced an Orca worktree: a session opened inside one did not see the files kept only in the project folder (handoff, standing session, current run), and the user's way around it was to label features as `bugfix`, which shares one implementer session | a feature runs on `feature/<run>` in the project folder; `--worktree` only on request; `branches` compares with main or master when the folder sits on a feature branch. Not covered: a coordinator opened inside a worktree is still not refused; in the project folder nothing stops the user from switching branches during a run; the Orca board card exists only with a worktree; a repository whose base branch is neither main nor master gets no comparison from a feature branch |
