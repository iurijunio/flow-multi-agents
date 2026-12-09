---
name: finish-task
description: Close a flow task correctly - run the check, stop processes, clean temp files, write the report and send worker_done with ids. Use as the last step of every dispatched task, for implementer and reviewer.
---

# Finish task

1. Run `{{flowCli}} check`. Implementer: fix what it lists. Reviewer: record it as findings.
2. Stop every process you started (servers, watchers, browsers). Delete what you created in the run
   temp folder named in the task. Leave the project tree as the task requires, nothing else.
3. Write the report to the path named in the task, in exactly this shape:

```
{{reportShape}}
```

   One line per item. `- none` when a section is empty.
4. Send `worker_done` once, with the ids from your dispatch prompt (if missing, run
   `orca orchestration brief --dispatch <id>`):

```
orca orchestration send --type worker_done --subject "<pass|fail>" --body "<report path>" --task-id <task id> --dispatch-id <dispatch id> --outcome <succeeded|failed>
```

5. End your turn. Do not summarize in chat; the report is the summary.
