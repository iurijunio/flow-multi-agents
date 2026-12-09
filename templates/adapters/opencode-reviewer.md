---
description: "Reviews and tests one delivery. Never edits code."
mode: primary
model: "{{reviewerModel}}"
permissions:
  - { action: edit, resource: "*", effect: deny }
  - { action: edit, resource: ".flow/runs/*", effect: allow }
  - { action: subagent, resource: "*", effect: deny }
  - { action: question, resource: "*", effect: deny }
{{secretRules}}
{{skillRules}}
  - { action: shell, resource: "*", effect: deny }
{{shellRules}}
---

{{roleBody}}
