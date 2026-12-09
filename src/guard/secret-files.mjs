// Which files hold secrets and must not be read by an agent: `.env`, `.env.<name>` and `<name>.env`,
// except the committed samples. One owner for the rule; guards and adapters build from it.
const SAMPLE_SUFFIXES = ["example", "sample", "template", "dist"];

export const SECRET_DENY_GLOBS = ["*.env", "*.env.*"];
export const SECRET_ALLOW_GLOBS = SAMPLE_SUFFIXES.map((suffix) => `*.env.${suffix}`);

const SAMPLE = new RegExp(`\\.env\\.(${SAMPLE_SUFFIXES.join("|")})$`, "i");
const NAME = /^(\.env(\.[\w.-]+)?|[\w-]+\.env)$/i;
// A file name inside a command line: after a separator, up to a separator.
const IN_COMMAND = /(?:^|[\\/\s"'=:])(\.env(?:\.[\w-]+)*|[\w-]+\.env)(?=$|[\s"';|&)<>])/gi;

const isSecretName = (name) => NAME.test(name) && !SAMPLE.test(name);

export function isSecretPath(path) {
  return isSecretName(path.replaceAll("\\", "/").split("/").pop());
}

export function mentionsSecretFile(command) {
  return [...command.matchAll(IN_COMMAND)].some(([, name]) => isSecretName(name));
}
