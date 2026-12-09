---
name: surgical-change
description: Make the smallest correct change for a task - read first, touch only what the task names, keep the project's style, prove it with the done-when check. Use when implementing or fixing code in a flow run.
---

# Surgical change

1. Read the task's goal, limits and done-when. If two conflict or one is missing, ask with
   `orca orchestration ask`, then end your turn. Do not guess.
2. Read each file before editing it. Find the existing pattern (naming, structure, style, comment
   language) and copy it.
3. Change only what the task names. No refactor, rename, reformat or cleanup of other code. Note
   such opportunities under `SUGGEST:` instead.
4. Respect `.flow/code-standards.md`: split a file or function before it passes the limit.
5. Use only the project's stack and dependencies. Need something new? `SUGGEST:`, not code.
6. Run the done-when check. Failed: fix and rerun, at most twice; then report `VERDICT: fail` with the
   exact error.
7. Do not test in the browser; the reviewer does. Then use the `finish-task` skill.
