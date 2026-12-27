import fs from 'node:fs/promises';
import path from 'node:path';
import {spawn} from 'node:child_process';

import {createProject, DEFAULT_TEMPLATE} from './create-project.js';
import {HELP_TEXT, parseCliArgs} from './parse-args.js';
import {promptTemplate} from './prompt-template.js';

/**
 * Путь к package.json основного пакета.
 *
 * @type {string}
 */
const PACKAGE_JSON_PATH = path.resolve(
  import.meta.dirname,
  '../../package.json',
);

/**
 * Прочитать версию пакета.
 *
 * @returns {Promise<string>}
 */
async function readBackendVersion() {
  const content = await fs.readFile(PACKAGE_JSON_PATH, 'utf8');
  const packageJson = JSON.parse(content);
  if (!packageJson.version || typeof packageJson.version !== 'string') {
    throw new Error('Unable to read the package version.');
  }
  return packageJson.version;
}

/**
 * Определить менеджер пакетов.
 *
 * @param {string|undefined} userAgent
 * @returns {string}
 */
export function getPackageManager(
  userAgent = process.env.npm_config_user_agent,
) {
  if (!userAgent) {
    return 'npm';
  }
  if (userAgent.startsWith('pnpm')) {
    return 'pnpm';
  }
  if (userAgent.startsWith('yarn')) {
    return 'yarn';
  }
  if (userAgent.startsWith('bun')) {
    return 'bun';
  }
  return 'npm';
}

/**
 * Установить зависимости в созданном проекте.
 *
 * @param {string} targetDir
 * @returns {Promise<void>}
 */
export async function installDependencies(targetDir) {
  const packageManager = getPackageManager();
  await new Promise((resolve, reject) => {
    const child = spawn(packageManager, ['install'], {
      cwd: targetDir,
      stdio: 'inherit',
    });
    child.once('error', reject);
    child.once('close', code => {
      if (code === 0) {
        resolve();
      } else {
        reject(
          new Error(`${packageManager} install failed with exit code ${code}.`),
        );
      }
    });
  });
}

/**
 * Запустить CLI.
 *
 * @param {string[]} argv
 * @param {object} [options]
 * @param {string} [options.cwd]
 * @param {any} [options.stdin]
 * @param {any} [options.stdout]
 * @param {string} [options.backendVersion]
 * @param {Function} [options.install]
 * @param {Function} [options.selectTemplate]
 * @returns {Promise<void>}
 */
export async function runCli(argv, options = {}) {
  const cwd = options.cwd ?? process.cwd();
  const stdin = options.stdin ?? process.stdin;
  const stdout = options.stdout ?? process.stdout;
  const install = options.install ?? installDependencies;
  const selectTemplate = options.selectTemplate;
  const parsed = parseCliArgs(argv);
  if (parsed.help) {
    stdout.write(HELP_TEXT);
    return;
  }
  const backendVersion = options.backendVersion ?? (await readBackendVersion());
  if (parsed.version) {
    stdout.write(`${backendVersion}\n`);
    return;
  }
  if (!parsed.command) {
    throw new Error('Command is required. Run "js-backend --help".');
  }
  if (parsed.command !== 'create') {
    throw new Error(
      `Unknown command "${parsed.command}". Run "js-backend --help".`,
    );
  }
  if (!parsed.targetDir) {
    throw new Error('Target directory is required. Run "js-backend --help".');
  }
  if (parsed.extraArgs.length > 0) {
    throw new Error(
      `Unexpected arguments: ${parsed.extraArgs.join(' ')}. ` +
        'Run "js-backend --help".',
    );
  }
  let template = parsed.template;
  if (template === undefined) {
    if (selectTemplate) {
      template = await selectTemplate();
    } else if (stdin && stdin.isTTY && stdout && stdout.isTTY) {
      template = await promptTemplate({input: stdin, output: stdout});
    } else {
      template = DEFAULT_TEMPLATE;
    }
  }
  const targetDir = path.resolve(cwd, parsed.targetDir);
  const displayTargetDir = parsed.targetDir;
  const result = await createProject({
    targetDir,
    force: parsed.force,
    backendVersion,
    template,
  });
  if (parsed.install) {
    stdout.write(`Installing dependencies in ${displayTargetDir}...\n`);
    try {
      await install(result.targetDir);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(
        `Project created at ${displayTargetDir}, but dependency ` +
          `installation failed: ${message}\n` +
          `Run "npm install" in "${displayTargetDir}" manually.`,
        {cause: error},
      );
    }
  }
  stdout.write(`Project created at ${displayTargetDir}.\n\n`);
  stdout.write('Next steps:\n');
  stdout.write(`  cd ${displayTargetDir}\n`);
  if (!parsed.install) {
    stdout.write('  npm install\n');
  }
  stdout.write('  npm start\n');
}
