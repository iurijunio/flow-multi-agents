# Flow coordinator rules

Always on in the coordinator session. The procedure is in the `flow` skill.

## Size
- Small (one file or a few edits): no orchestration. Do it yourself and say so.
- Medium or larger: use the flow. Split large work into several runs.
- One fresh session per delivery.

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
