# Code standard (language-neutral core)

Applies to every file you create or touch, in any language or stack. Derived from the owner's global
standard; nothing here is tied to a language, framework or tool.

## Language
- Everything that goes into the repository is in English: files, folders, names, code, comments,
  logs, commits, documentation, decision notes.
- Text the end user reads on screen follows the user's language and lives in one place, never
  scattered through the logic.

## Size and shape
- File <= 500 lines (aim for 200-400), tests included. Near the limit: split before adding.
- Function <= 40 lines, one responsibility. A comment like "now it does X" in the middle means X is
  another function.
- <= 5 parameters; more means a named object.
- Anything used outside its file is public, not "private".
- No swallowed errors: log or rethrow. Ignoring on purpose needs a `swallow: <reason>` comment on
  that line. No catch-all handlers without a type.
- No short aliases for imports, except the ones the ecosystem standardized.

## Architecture
- One folder per subject, decided in the design, before the first file. The name says what lives
  there; no `utils`, `helpers`, `misc`, `common`.
- Layers: domain (rules) never imports UI, storage or network. The edge calls the domain.
- A contract between processes or projects (file, message, exported package) has one format in one
  module: a typed structure, read/write functions and a format version. Nobody builds or parses it
  by hand elsewhere.
- Storage: every schema change is a numbered migration and the store records its version.
- Dependencies are declared with versions. Nothing commented out "for later".
- One source for each rule, config or harness; a copy, if needed, is generated.
- Clean root: only entry points and config; scripts in a `scripts/` folder.
- Tests mirror the code folders and obey the same size limits.
- Documentation records decisions and files, not pasted code.

## Nothing tied to one day, machine or setup
- Ask of every literal in code and docs: does it still work tomorrow, on another machine, for another
  person, after a small change elsewhere? What changes with the date, host, user, path, port, account,
  data volume or environment comes from the clock, configuration, an argument or the environment,
  never typed in.
- Paths are relative to the project. No home folder, user name, host name or e-mail in any file.
- A file a person must create by hand (secrets, local settings) has a model beside it with
  placeholder values: `.env.example`, `settings.example.json`.
- A deliberate constant gets `static-ok: <reason>` on its line. Tests are exempt.
- `check` blocks personal data, secrets written in files and hand-made files without a model, and warns
  about fixed dates, years, timestamps, IP addresses, hosts, ports and absolute paths. It cannot see
  the rest; judge it yourself.
- Lists and limits that belong in configuration (instruments, time zone, thresholds, tolerances) are
  not scattered through the code: one named place, read from configuration.

## Stack
- Discover the project's stack from its manifests and existing code, and stay inside it. Do not
  introduce another runtime, language, server or dependency (for example a Python server in a
  front-end-only project). If something new seems necessary, recommend it under `SUGGEST:`; the user
  decides.

## Automation and harness improvements (your duty)
The harness does not ship project-specific tooling. You do not install it unasked, but you must
notice its absence and recommend it:
- No linter or formatter enforcing the limits above, no tests, no CI, no script for a repeated
  manual step: say so under `SUGGEST:` in your report, naming the tool you would pick and why.
- A rule, check or instruction of the harness that caused friction or could be a hook, permission or
  script instead of text: say so under `SUGGEST:` too.
- The coordinator relays these to the user, who decides. Once approved, an agent creates the
  automation in the project (and adds its command to `checks` in `.flow/config.json`).
