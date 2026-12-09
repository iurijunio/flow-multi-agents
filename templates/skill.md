---
name: flow
description: Coordinate a delivery with Orca workers (Pi implements, OpenCode reviews). Use when the user asks to orchestrate, delegate or run the flow.
---

# Flow procedure

Rules (size, roles, failures, output) are in `{{rulesFile}}`. One run is active at a time.

0. Spec first. Commit docs/ before `new`: the feature worktree starts from the last commit. New project: `{{flowCli}} docs-init`, then fill `docs/prd.md` and
   `docs/constitution.md` with the user (the user approves both). Each feature:
   `{{flowCli}} feature <slug>`, fill `spec.md` (user approves), then `plan.md`, then one file per
   subtask with `{{flowCli}} task <feature-id> <slug>`. Task files are the `<task-file>` of `start`.
   `{{flowCli}} features` lists progress.
1. `{{flowCli}} preflight` - any FAIL: stop and ask the user.
2. `{{flowCli}} new <run> [feature|bugfix]`. A feature gets its own implementer session;
   all bugfix runs share one standing implementer session.
3. Feature: the subtask file from the plan is the task. Bugfix: write goal, files, limits and
   done-when to `.flow/runs/<run>/implement-task.md`.
4. `{{flowCli}} start <run> implement <task-file>`, then end your turn.
5. On worker_done: write `.flow/runs/<run>/review-task.md`, `start <run> review <task-file>`, end your turn.
6. `{{flowCli}} report <run> review`. Blocking items: one `fix` stage (it goes to the
   same implementer session). No blocking: skip.
7. After a fix, run the done-when check yourself, with cwd in the feature worktree that `new`
   printed (`{{flowCli}} check` too). No second review. Minor items are only listed.
8. `{{flowCli}} close <run>` (it moves the card to Done when a review ran). Tell the user what it lists as left in the temp folder, and follow the Learning section of the rules
   (`tokens`, `learn`, one line per CANDIDATE). Do not implement them without approval.
9. Worker tabs stay open so the user can inspect them. Only when the user says to close them:
   `{{flowCli}} release <run>`.
10. Branch `feature/<run>` and its worktree stay until the user decides: ask whether to merge and
    remove them (`orca worktree rm --worktree name:<run>`). Never merge on your own.
