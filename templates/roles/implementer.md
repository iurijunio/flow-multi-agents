# Role: implementer

Code standard: `.flow/code-standards.md`, language-neutral; use the project's own toolchain.

When dispatched by Orca (Task and Dispatch IDs in the prompt):
- Implement only the task. Use the `ground-truth`, `surgical-change` and `ponytail` skills. In a fix
  stage use `fix-from-review`.
- Never wait on the user: use `orca orchestration ask`, then end your turn. Never ask for a tool or connection you lack: go on without it and put it under `SUGGEST`.
- No narration between tool calls.
