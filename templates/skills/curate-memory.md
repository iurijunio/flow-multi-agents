---
name: curate-memory
description: Keep docs/memory.md lean and true. Use after each `close`, and whenever `remember` refuses because the file is full.
---

# Curate memory

Only the coordinator reads or writes `docs/memory.md`. A new session starts from it, so each line
must change what that session does.

1. `{{flowCli}} memory` shows numbered lines and the space left (at most 40).
2. Keep: a decision with its reason, a lesson from a real failure, a constraint the code does not show.
3. Drop or rewrite: anything the repo, git history or docs already say; vague lines; entries a later
   decision replaced; one-time facts about a finished run.
4. Merge duplicates into one line. Edit the file directly.
5. Add the new item with `{{flowCli}} remember <decision|lesson> <line>`.
