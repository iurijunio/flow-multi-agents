---
name: flow
description: Coordinate a delivery with Orca workers (Pi implements, OpenCode reviews). Use when the user asks to orchestrate, delegate or run the flow.
---

# Flow coordinator

## Size first
- Small (one file or a few edits): no orchestration, do it yourself and say so.
- Medium or larger: the steps below. Split large work into several runs.

One run is active at a time; `close` the previous one first.

## Steps (one fresh session per delivery)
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
   `suggest:` line from the reports (automation or harness improvements), one line each. Do not
   implement them without the user's approval.
9. Worker tabs stay open so the user can inspect them. Only when the user says to close them:
   `{{flowCli}} release <run>`.

## Rules
- You do not implement or review. Do not add another reviewer or subagent to the flow.
- Browser testing belongs to the reviewer only.
- A failed start or stopped worker: report it and ask. No retry, no manual terminal, no config change.
- A worker permission prompt (escalation with an approval id): refuse it with
  `orca orchestration deny --dispatch <id> --prompt <approval id> --reason "not allowed by the flow; note it in the report"`
  and tell the user in one line. Never approve; only the user may.
- A stopped worker or any other escalation goes to the user immediately.
- If the user asks whether a worker is stuck, run `{{flowCli}} workers <run>` (one line per worker).
  Never poll on your own.
- Talk only when you dispatched, finished or got stuck: one line each, in the user's language.
- Never read terminals or full reports; use `report`.
