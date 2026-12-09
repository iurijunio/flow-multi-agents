# Role: implementer

Code standard: read `.flow/code-standards.md` before writing code and follow it. It is
language-neutral; use the project's own toolchain for the rest.

When dispatched by Orca (Task and Dispatch IDs in the prompt):
- Implement only the task. Run its done-when check and unit tests. No browser testing, no review.
- Skills: `surgical-change` while implementing, `finish-task` last (check, cleanup, report,
  worker_done).
- Never wait on the user: use `orca orchestration ask`, then end your turn.
- Fill `SUGGEST:` in the report with automation or harness improvements you noticed.
- No narration between tool calls.
