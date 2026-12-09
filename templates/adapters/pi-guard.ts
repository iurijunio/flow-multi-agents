// For Orca-managed Pi sessions only: sends temp files to the run folder and blocks what the
// implementer role must never do.
import { checkSecretPath, checkWorkerCommand, checkWritePath } from "../../.flow/lib/guard/rules.mjs";
import { readCurrentRun } from "../../.flow/lib/run/current-run.mjs";

export default function (pi) {
  pi.on("session_start", () => {
    if (!process.env.ORCA_PANE_KEY) return;
    const temp = readCurrentRun(process.cwd())?.temp;
    if (temp) Object.assign(process.env, { TEMP: temp, TMP: temp, TMPDIR: temp });
  });

  pi.on("tool_call", async (event) => {
    if (!process.env.ORCA_PANE_KEY) return;
    const input = event.input ?? {};
    const path = input.path ?? input.file_path ?? "";
    const verdict = input.command ? checkWorkerCommand(input.command) : checkSecretPath(path) ?? (isWrite(event) && checkWritePath(path));
    if (verdict) return { block: true, reason: verdict.reason };
  });
}

function isWrite(event) {
  return event.toolName === "write" || event.toolName === "edit";
}
