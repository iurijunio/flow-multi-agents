// What the guards must know about each agent tool, without loading its adapter: the command that starts
// it and the folder of its global config. Add one line with each adapter (`other` has none).
export const AGENT_IDENTITY = {
  pi: { command: "pi", globalConfigDir: ".pi" },
  opencode: { command: "opencode", globalConfigDir: ".config/opencode" },
  claude: { command: "claude", globalConfigDir: ".claude" },
  codex: { command: "codex", globalConfigDir: ".codex" },
};
