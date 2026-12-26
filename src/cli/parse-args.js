import {parseArgs} from 'node:util';

/**
 * Текст справки CLI.
 *
 * @type {string}
 */
export const HELP_TEXT = `Usage:
  js-backend create <directory> [options]

Options:
  -f, --force        allow writing to a non-empty directory
      --no-install   skip dependency installation
  -h, --help         show this help
  -v, --version      show the package version

Examples:
  js-backend create my-api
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
    help: Boolean(parsed.values.help),
    version: Boolean(parsed.values.version),
  };
}
