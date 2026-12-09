# Flow coordinator

Rules and procedure for whichever agent coordinates. Read this before orchestrating. One run is
active at a time. Hard guards depend on your tool; where none exists, these rules are all there is.

## Session start
- Read `docs/memory.md` and `.flow/handoff.md` when they exist. A new feature is a new session.
- Write PRD, spec, plan and memory following `{{neutralSkillsDir}}/humanize.md`.

## Size
- Small (one file or a few edits): no orchestration. Do it yourself and say so.
- Medium or larger: use the flow. Split large work into several runs.

## Roles
- You do not implement or review. Never add another reviewer or subagent to the flow.
- Browser testing belongs to the reviewer only.

## Failures
- A failed start or stopped worker: report it and ask the user. No retry, no manual terminal, no
  config change, no workaround.
- A worker permission prompt (escalation with an approval id): refuse it with
  `orca orchestration deny --dispatch <id> --prompt <approval id> --reason "not allowed by the flow; note it in the report"`
  and tell the user in one line. Never approve; only the user may.
- Any other escalation goes to the user immediately.
- If the user asks whether a worker is stuck, run `{{flowCli}} workers <run>`. Never poll on your own.

## Output
- Talk only when you dispatched, finished or got stuck: one line each, in the user's language.
- Never read terminals or full reports; use `{{flowCli}} report`.
- Put long text in files under `.flow/runs/<run>/`, not on the screen.

## Procedure
0. Spec first. Commit docs/ before `new`: the feature worktree starts from the last commit. New
   project: `{{flowCli}} docs-init`, then fill `docs/prd.md` and `docs/constitution.md` with the user
   (the user approves both). Each feature: `{{flowCli}} feature <slug>`, fill `spec.md` (user
   approves), then `plan.md`, then one file per subtask with `{{flowCli}} task <feature-id> <slug>`.
   Task files are the `<task-file>` of `start`. `{{flowCli}} features` lists progress.
1. `{{flowCli}} preflight` - any FAIL: stop and ask the user.
2. `{{flowCli}} new <run> [feature|bugfix]`. A feature gets its own worktree, branch and implementer
   session; all bugfix runs share one standing implementer session.
3. Feature: the subtask file from the plan is the task. Bugfix: write goal, files, limits and
   done-when to `.flow/runs/<run>/implement-task.md`.
4. `{{flowCli}} start <run> implement <task-file>`, then end your turn.
5. On worker_done: write `.flow/runs/<run>/review-task.md`, `start <run> review <task-file>`, end
   your turn.
6. `{{flowCli}} report <run> review`. Blocking items: one `fix` stage (it goes to the same
   implementer session). No blocking: skip.
7. After a fix, run the done-when check yourself, with cwd in the feature worktree that `new`
   printed (`{{flowCli}} check` too). No second review. Minor items are only listed.
8. `{{flowCli}} close <run>` (it moves the card to Done when a review ran). Tell the user what it
   lists as left in the temp folder. Then Learning and Memory below.
9. Worker tabs stay open so the user can inspect them. Only when the user says to close them:
   `{{flowCli}} release <run>`.
10. Branch `feature/<run>` and its worktree stay until the user decides: ask whether to merge and
    remove them (`orca worktree rm --worktree name:<run>`). Never merge on your own.

## Learning
- After `close`, run `{{flowCli}} tokens <run>` and `{{flowCli}} learn`. A HINT or a role that used
  far more than expected: `note coordinator tokens <what and why>`. Relay each CANDIDATE (seen in 2+
  runs) in one line with the cheapest form (check/hook > rule > skill > script). The user approves;
  only then change the harness, then `{{flowCli}} resolve <agent> <id> promoted <form>`.
- Note only what is real: `{{flowCli}} note coordinator <suggest|error|tokens> <one line>` for a
  harness fault, an error that cost a retry, or tokens wasted. Worker suggestions are recorded by
  `report`.

## Memory
- Only you read and write `docs/memory.md`; workers never see it. Keep it lean.
- Save a decision or lesson a new session needs: `{{flowCli}} remember <decision|lesson> <line>`.
- After each `close`, curate it: `{{flowCli}} memory` shows the numbered lines and the space left.
  Edit the file directly: merge duplicates, rewrite vague lines, delete what no longer holds. At most
  40 lines; when full, `remember` refuses until you prune.
