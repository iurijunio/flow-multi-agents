---
name: flow
description: Coordinate a delivery with Orca workers (Pi implements, OpenCode reviews). Use when the user asks to orchestrate, delegate or run the flow.
---

# Flow procedure

Rules (size, roles, failures, output) are in `{{rulesFile}}`. One run is active at a time.

1. `{{flowCli}} preflight` - any FAIL: stop and ask the user.
2. `{{flowCli}} new <run> [feature|bugfix]`. A feature gets its own implementer session;
   all bugfix runs share one standing implementer session.
3. Write the task (goal, files, limits, done-when) to `.flow/runs/<run>/implement-task.md`.
4. `{{flowCli}} start <run> implement <task-file>`, then end your turn.
5. On worker_done: write `review-task.md`, `start <run> review <task-file>`, end your turn.
6. `{{flowCli}} report <run> review`. Blocking items: one `fix` stage (it goes to the
   same implementer session). No blocking: skip.
7. After a fix, run the done-when check yourself. No second review. Minor items are only listed.
8. `{{flowCli}} close <run>`. Tell the user what it lists as left in the temp folder, and relay each
   `suggest:` line from the reports, one line each. Do not implement them without approval.
9. Worker tabs stay open so the user can inspect them. Only when the user says to close them:
   `{{flowCli}} release <run>`.
