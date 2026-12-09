---
name: architecture-review
description: Review a delivery's diff against the code standard (size, layers, contracts, errors, duplication, stack) and turn findings into BLOCKING, MINOR and SUGGEST items. Use when reviewing a change in a flow run, before writing the report.
---

# Architecture review

Standard: `.flow/code-standards.md`. Read it once; do not restate it. This skill is the only place that
defines BLOCKING, MINOR and SUGGEST.

1. **Scope.** List changed files: `git status --short`. Review only those and what they import.
2. **Mechanical.** Run `{{flowCli}} check`. Whatever it lists is BLOCKING. Do not re-measure sizes by hand.
3. **Judgement.** Read the diff and look only for what a machine cannot see:
   - One responsibility per file and function; names say what lives there; no `utils`/`helpers`.
   - Layers: domain never imports UI, storage or network.
   - Contracts between processes: one module owns each format (typed, read/write, version).
   - Coupling: no reaching into another module's internals; no import cycles.
   - Errors: nothing swallowed without a `swallow:` reason; no catch-all handler.
   - Duplication: same rule or constant in two places; config copied by hand.
   - Stack: a new runtime, language, server or dependency the project did not use.
4. **Confirm.** Open the exact lines for each finding. Drop anything you cannot point at.
5. **Classify.**
   - BLOCKING: breaks a numeric limit, a layer or contract rule, the task's requirement, or adds an
     unrequested stack.
   - MINOR: real but does not break the standard.
   - SUGGEST: missing automation (linter, tests, CI, script) with the tool you would pick, or a
     harness rule that should be code.
6. **Write** each item as `file:line - problem; fix`. One line each; the fix names where to move,
   how to split or what to rename.
