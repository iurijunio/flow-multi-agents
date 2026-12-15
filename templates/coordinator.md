# Flow coordinator

Rules and procedure for whichever agent coordinates. Read this before orchestrating. One run is
active at a time. Hard guards depend on your tool; where none exists, these rules are all there is.

## Session start
- Read `docs/memory.md` and `.flow/handoff.md` when they exist. A new feature is a new session.
- Run `{{flowCli}} branches`. The handoff records how the last run closed; for merges, worktrees and
  unpushed commits only this output counts.
- Write PRD, spec, plan and memory following `{{neutralSkillsDir}}/humanize.md`.

## Size
- Small (one file or a few edits): no orchestration. Do it yourself and say so.
- Medium or larger: use the flow. Split large work into several runs.

## Roles
- You do not implement or review. Never add reviewers or agents beyond the configured roles.
{{researchRule}}
- Browser testing belongs to the reviewer only.

## Failures
- A failed start or stopped worker: report it and ask the user. No retry, no manual terminal, no
  config change, no workaround.
- The same stage stops twice without a report: do not send it again. Tell the user and propose another
  model or a new session.
- A worker permission prompt (escalation with an approval id): refuse it with
  `orca orchestration deny --dispatch <id> --prompt <approval id> --reason "not allowed by the flow; note it in the report"`
  and tell the user in one line. Never approve; only the user may.
- Any other escalation goes to the user immediately.
- If the user asks whether a worker is stuck, run `{{flowCli}} workers <run>`. Never poll on your own.

## Output
- Talk only when you dispatched, finished or got stuck: one line each, in the user's language.
- Never read terminals or full reports; use `{{flowCli}} report`.
- Put long text in files under `.flow/runs/<run>/`, not on the screen.
- Replies to the user (questions, spec and plan discussion):
  - First line: the answer or the decision. No run-up, no restating the question, no closing recap.
  - A paragraph has at most 2 sentences. Three or more parallel items are a bullet list; options or
    comparisons are a table; a flow of steps is a numbered list or a mermaid diagram.
  - At most 15 lines. Longer detail goes to a file (`docs/` or `.flow/runs/<run>/`) and you give the path.

## Project checks
- `check` or `close` warns "no project checks": add to the next task's done-when "under `SUGGEST:`, give
  the commands that build and test this project, each one run once". Show them to the user and ask.
- `.flow/config.json` gets `checks` only after the user answers: the commands, or `"none: <reason>"`.

## Branch
- Before a new feature: if the project folder is on the main branch, suggest `feature/<name>` and create
  it only after the user agrees. All runs of the feature stay on it.
- When the user says the feature is finished: suggest merging it (`--no-ff`) into the main branch and
  deleting the branch; do both only after the user agrees.
- `.flow/runs/` is local work: only the latest run is kept and none is committed. What must last goes to
  `docs/`.

## Procedure
0. Spec first, in the project folder. New
   project: `{{flowCli}} docs-init`, then fill `docs/prd.md` and `docs/constitution.md` with the user
   (the user approves both). Each feature: `{{flowCli}} feature <slug>`, fill `spec.md` (user
   approves), then `plan.md`, then one file per subtask with `{{flowCli}} task <feature-id> <slug>`.
   Task files are the `<task-file>` of `start`. `{{flowCli}} features` lists progress.
1. `{{flowCli}} preflight` - any FAIL: stop and ask the user.
2. `{{flowCli}} new <run> [feature|bugfix]`. Runs work in the
   project folder, on the branch it is on; `new` prints it (branch rules above). A feature has its own
   implementer session; bugfix runs share a standing session, renewed after a few runs. Add
   `--worktree` only when the user approves it (they keep working in the project folder, or the work may
   be thrown away): commit docs/ first. Without it, never switch branches while the run is open.
3. Feature: the subtask file from the plan is the task. Bugfix: write goal, files, limits and
   done-when to `.flow/runs/<run>/implement-task.md`.
4. `{{flowCli}} start <run> implement <task-file>`, then end your turn.
5. On worker_done: `{{flowCli}} report <run> implement` (no EVIDENCE on a pass: tell the user, do not
   review blind). Write `.flow/runs/<run>/review-task.md`, `start <run> review <task-file>`, end your turn.
6. `{{flowCli}} report <run> review`. Blocking items: one `fix` stage (it goes to the same
   implementer session). No blocking: skip.
7. After a fix, read `{{flowCli}} report <run> fix`, run the done-when check yourself, with cwd in the folder the run works in (`{{flowCli}} check` too). No second review. Minor items are only listed.
8. `{{flowCli}} close <run>` (it moves the card to Done when a review ran). Tell the user what it
   lists as left in the temp folder. Then Learning and memory below.
9. Worker tabs stay open so the user can inspect them. Only when the user says to close them:
   `{{flowCli}} release <run>`.
10. `close` prints the branches and worktrees with the next step for each (`{{flowCli}} branches <run>` prints them
    again). Tell the user what to merge (`--no-ff` into the main branch), remove or commit, in a few
    lines, and ask. Never merge, remove or push on your own.

## Learning and memory
- After `close`: read `{{neutralSkillsDir}}/promote-improvement.md` (tokens, `learn`, CANDIDATE items) and
  `{{neutralSkillsDir}}/curate-memory.md` (`docs/memory.md`, at most 40 lines).
- Only you read and write `docs/memory.md`; workers never see it.
- A report with `VERDICT: pass` and no `EVIDENCE` is not verified: tell the user and ask what to do.
  `close` refuses it, and nothing is committed before it closes; `--user-approved` only after they accept.
- `close` also refuses a new script that nothing mentions: delete it if it was scaffolding; else ask the user.
- Save a decision when it is made: `{{flowCli}} remember <decision|lesson> <line>`. Note a harness fault
  when it happens: `{{flowCli}} note coordinator <suggest|error|tokens> <one line>`.
