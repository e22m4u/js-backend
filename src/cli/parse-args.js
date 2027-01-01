import {parseArgs} from 'node:util';

/**
 * Текст справки CLI.
 *
 * @type {string}
 */
export const HELP_TEXT = `Usage:
  js-backend create <directory> [options]

Options:
  -f, --force            allow writing to a non-empty directory
  -t, --template <name>  project template: base-api-server, hello-world, rbac-api-server
      --no-install       skip dependency installation
  -h, --help             show this help
  -v, --version          show the package version

If --template is omitted in an interactive terminal, CLI prompts to choose
a template. Otherwise, "base-api-server" is used by default.

Examples:
  js-backend create my-api
  js-backend create my-api --template base-api-server
  js-backend create my-app --template hello-world
  js-backend create my-api --template rbac-api-server
  js-backend create my-api --no-install
  js-backend create my-api --force
`;

/**
 * Разобрать аргументы командной строки.
 *
 * @param {string[]} argv
 * @returns {object}
 */
export function parseCliArgs(argv) {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        force: {type: 'boolean', short: 'f'},
        help: {type: 'boolean', short: 'h'},
        'no-install': {type: 'boolean'},
        template: {type: 'string', short: 't'},
        version: {type: 'boolean', short: 'v'},
      },
    });
  } catch (error) {
    throw new Error(`Invalid arguments: ${error.message}`, {cause: error});
  }
  const [command, targetDir, ...extraArgs] = parsed.positionals;
  return {
    command,
    targetDir,
    extraArgs,
    force: Boolean(parsed.values.force),
    install: !parsed.values['no-install'],
    template: parsed.values.template,
    help: Boolean(parsed.values.help),
    version: Boolean(parsed.values.version),
  };
}
