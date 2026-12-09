# flow-multi-agents

One coordinator, one implementer and one reviewer, through Orca. Each role's agent is set in
`harness.config.json`; an adapter in `src/adapters` supports it (today: Claude Code coordinates, Pi implements,
OpenCode reviews; `other` = coordinator with instructions only).

```
node bin/install.mjs <project-dir>
```

Then, in the project, open a fresh coordinator session in Orca and ask it to run the flow (it reads `.flow/coordinator.md`
through the `AGENTS.md` block).
Models: edit `harness.config.json` and install again (existing generated files are kept; delete the
ones you want regenerated).
