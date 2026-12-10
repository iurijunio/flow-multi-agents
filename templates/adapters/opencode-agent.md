---
description: "{{description}}"
mode: primary
model: "{{model}}"
permissions:
  - { action: subagent, resource: "*", effect: deny }
  - { action: question, resource: "*", effect: deny }
{{editRules}}
{{secretRules}}
{{skillRules}}
{{shellRules}}
---

{{roleBody}}
