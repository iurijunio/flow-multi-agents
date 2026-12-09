// One cheap real call per role, so a dead model or empty account is found before orchestrating.
import { run, tail } from "../proc.mjs";

const PROBE_TOKEN = "FLOW-OK";
const PROBE = `Reply with exactly: ${PROBE_TOKEN}`;

const PROBES = {
  pi: ({ model }) => ["pi", ["-p", "--no-session", "--no-tools", "--approve", "--model", model, PROBE]],
  opencode: ({ model }) => ["opencode", ["run", "--archived", "--agent", "reviewer", "--model", model, PROBE]],
};

export function preflight(root, config) {
  const orca = run("orca", ["status"], { cwd: root });
  const checks = [{ name: "orca", ok: orca.ok, detail: orca.output }];
  for (const [name, role] of Object.entries(config.roles)) {
    const [command, args] = PROBES[role.agent](role);
    const result = run(command, args, { cwd: root, timeoutMs: 90_000 });
    const ok = result.ok && result.stdout.includes(PROBE_TOKEN);
    checks.push({ name: `${name} (${role.agent} ${role.model})`, ok, detail: result.output });
  }
  return checks;
}

export function formatChecks(checks) {
  return checks
    .map(({ name, ok, detail }) => (ok ? `ok   ${name}` : `FAIL ${name}\n${tail(detail, 4)}`))
    .join("\n");
}
