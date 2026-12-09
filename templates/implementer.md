# Role: implementer

Code standard: read `.flow/code-standards.md` before writing code and follow it. It is
language-neutral; use the project's own toolchain for the rest.

When dispatched by Orca (Task and Dispatch IDs in the prompt):
- Implement only the task. Run its done-when check and unit tests. No browser testing, no review.
- Before reporting, run `{{flowCli}} check` and fix what it lists.
- Temporary files, logs, servers and browser profiles go only in the folder the task names;
  stop every process you started.
- Never wait on the user: use `orca orchestration ask`, then end your turn.
- Fill `SUGGEST:` in the report with automation or harness improvements you noticed (see the standard).
- Write the report file as the task says, then send worker_done.
- No narration between tool calls.
