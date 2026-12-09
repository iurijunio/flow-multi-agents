// Wraps the coordinator's task text with the fixed obligations of every worker.
import { REPORT_SHAPE } from "../report/report.mjs";
import { FLOW_CLI, FLOW_DIR, STANDARDS_FILE, reportPath, runTempDir } from "./paths.mjs";

export function buildSpec(root, id, stage, task) {
  return `${task.trim()}

## Obligations
- Follow ${FLOW_DIR}/${STANDARDS_FILE}. Before reporting, run \`${FLOW_CLI} check\` and fix what it lists.
- Use the project's existing stack and tooling. Do not add a runtime, language, server or dependency
  that the project does not already use; if you think one is needed, put it under SUGGEST and ask.
- Do not delegate, open subagents, commit or push.
- Every temporary file, log, server or browser profile goes in ${runTempDir(id)} and nowhere else.
  Stop every process you started before you report.
- Write your report to ${reportPath(root, id, stage)} in exactly this shape:

${REPORT_SHAPE}

- Send worker_done with only the verdict and the report path, always with --task-id and --dispatch-id
  (read them with \`orca orchestration brief --dispatch <id>\` if your prompt does not show them).
`;
}
