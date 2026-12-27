import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {PassThrough} from 'node:stream';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';

import {expect} from 'chai';

import {HELP_TEXT, parseCliArgs} from './parse-args.js';
import {getPackageManager, runCli} from './run-cli.js';

const execFileAsync = promisify(execFile);

/**
 * Создать перехватчик вывода для CLI.
 *
 * @returns {object}
 */
function createOutput() {
  let value = '';
  return {
    stream: {
      write: chunk => {
        value += chunk;
        return true;
      },
    },
    getValue: () => value,
  };
}

describe('CLI runCli', function () {
  describe('parseCliArgs', function () {
    it('should parse the create command and options', function () {
      const parsed = parseCliArgs([
        'create',
        'my-api',
        '--force',
        '--no-install',
      ]);
      expect(parsed).to.eql({
        command: 'create',
        targetDir: 'my-api',
        extraArgs: [],
        force: true,
        install: false,
        template: undefined,
        help: false,
        version: false,
      });
    });

    it('should parse the template option', function () {
      expect(
        parseCliArgs(['create', 'my-app', '-t', 'hello-world']).template,
      ).to.equal('hello-world');
      expect(
        parseCliArgs(['create', 'my-api', '--template', 'api-server']).template,
      ).to.equal('api-server');
    });

    it('should parse help and version flags', function () {
      expect(parseCliArgs(['--help']).help).to.be.true;
      expect(parseCliArgs(['-v']).version).to.be.true;
    });

    it('should reject unknown options', function () {
      expect(() => parseCliArgs(['create', '--unknown'])).to.throw(
        'Invalid arguments',
      );
    });
  });

  describe('getPackageManager', function () {
    it('should detect a package manager from the user agent', function () {
      expect(getPackageManager('pnpm/10.0.0 npm/? node/v22')).to.equal('pnpm');
      expect(getPackageManager('yarn/1.22.0 npm/? node/v22')).to.equal('yarn');
      expect(getPackageManager('bun/1.0.0 npm/? node/v22')).to.equal('bun');
      expect(getPackageManager('npm/10.0.0 node/v22')).to.equal('npm');
      expect(getPackageManager(undefined)).to.equal('npm');
    });
  });

  describe('runCli', function () {
    it('should print help without reading package metadata', async function () {
      const output = createOutput();
      await runCli(['--help'], {stdout: output.stream});
      expect(output.getValue()).to.equal(HELP_TEXT);
    });

    it('should print the package version', async function () {
      const output = createOutput();
      await runCli(['--version'], {
        stdout: output.stream,
        backendVersion: '9.9.9',
      });
      expect(output.getValue()).to.equal('9.9.9\n');
    });

    it('should create a project and install dependencies by default', async function () {
      const root = await fs.mkdtemp(path.join(os.tmpdir(), 'js-backend-cli-'));
      try {
        const output = createOutput();
        const installCalls = [];
        await runCli(['create', 'my-api'], {
          cwd: root,
          stdin: {isTTY: false},
          stdout: output.stream,
          backendVersion: '1.2.3',
          install: async targetDir => {
            installCalls.push(targetDir);
          },
        });
        const targetDir = path.join(root, 'my-api');
        expect(installCalls).to.eql([targetDir]);
        expect(output.getValue()).to.include('Installing dependencies');
        expect(output.getValue()).to.include('Project created at my-api.');
        expect(output.getValue()).to.include('cd my-api');
        expect(output.getValue()).to.include('npm start');
        expect(output.getValue()).to.not.include('npm install');
        const stat = await fs.stat(path.join(targetDir, 'index.js'));
        expect(stat.isFile()).to.be.true;
        const taskModel = await fs.stat(
          path.join(targetDir, 'src/models/task.js'),
        );
        expect(taskModel.isFile()).to.be.true;
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should prompt via selectTemplate when --template is omitted', async function () {
      const root = await fs.mkdtemp(path.join(os.tmpdir(), 'js-backend-cli-'));
      try {
        let called = 0;
        await runCli(['create', 'my-app', '--no-install'], {
          cwd: root,
          stdout: createOutput().stream,
          backendVersion: '1.2.3',
          selectTemplate: async () => {
            called += 1;
            return 'hello-world';
          },
        });
        expect(called).to.equal(1);
        const targetDir = path.join(root, 'my-app');
        const routeFile = await fs.stat(
          path.join(targetDir, 'src/routes/main.js'),
        );
        expect(routeFile.isFile()).to.be.true;
        await expect(
          fs.stat(path.join(targetDir, 'src/models')),
        ).to.be.rejectedWith('ENOENT');
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should skip selectTemplate when --template is provided', async function () {
      const root = await fs.mkdtemp(path.join(os.tmpdir(), 'js-backend-cli-'));
      try {
        let called = 0;
        await runCli(
          ['create', 'my-app', '--template', 'hello-world', '--no-install'],
          {
            cwd: root,
            stdout: createOutput().stream,
            backendVersion: '1.2.3',
            selectTemplate: async () => {
              called += 1;
              return 'api-server';
            },
          },
        );
        expect(called).to.equal(0);
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should prompt interactively in TTY mode when --template is omitted', async function () {
      const root = await fs.mkdtemp(path.join(os.tmpdir(), 'js-backend-cli-'));
      try {
        const stdin = Object.assign(new PassThrough(), {isTTY: true});
        const stdout = Object.assign(new PassThrough(), {isTTY: true});
        let output = '';
        stdout.on('data', chunk => {
          output += chunk.toString('utf8');
        });
        stdin.end('2\n');
        await runCli(['create', 'my-app', '--no-install'], {
          cwd: root,
          stdin,
          stdout,
          backendVersion: '1.2.3',
        });
        expect(output).to.include('Select a project template:');
        const targetDir = path.join(root, 'my-app');
        await expect(
          fs.stat(path.join(targetDir, 'src/models')),
        ).to.be.rejectedWith('ENOENT');
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should not create the target directory when prompt is cancelled', async function () {
      const root = await fs.mkdtemp(path.join(os.tmpdir(), 'js-backend-cli-'));
      try {
        await expect(
          runCli(['create', 'my-app', '--no-install'], {
            cwd: root,
            stdout: createOutput().stream,
            backendVersion: '1.2.3',
            selectTemplate: async () => {
              throw new Error('Template selection cancelled.');
            },
          }),
        ).to.be.rejectedWith('Template selection cancelled.');
        await expect(fs.stat(path.join(root, 'my-app'))).to.be.rejectedWith(
          'ENOENT',
        );
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should create the hello-world template', async function () {
      const root = await fs.mkdtemp(path.join(os.tmpdir(), 'js-backend-cli-'));
      try {
        const output = createOutput();
        await runCli(
          ['create', 'my-app', '--template', 'hello-world', '--no-install'],
          {
            cwd: root,
            stdout: output.stream,
            backendVersion: '1.2.3',
          },
        );
        const targetDir = path.join(root, 'my-app');
        const routeFile = await fs.stat(
          path.join(targetDir, 'src/routes/main.js'),
        );
        expect(routeFile.isFile()).to.be.true;
        await expect(
          fs.stat(path.join(targetDir, 'src/models')),
        ).to.be.rejectedWith('ENOENT');
        await expect(
          fs.stat(path.join(targetDir, 'swagger')),
        ).to.be.rejectedWith('ENOENT');
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should reject an unknown template without creating the target directory', async function () {
      const root = await fs.mkdtemp(path.join(os.tmpdir(), 'js-backend-cli-'));
      try {
        await expect(
          runCli(['create', 'my-api', '--template', 'foo', '--no-install'], {
            cwd: root,
            stdout: createOutput().stream,
            backendVersion: '1.2.3',
          }),
        ).to.be.rejectedWith(
          'Unknown template "foo". Available templates: api-server, hello-world.',
        );
        await expect(fs.stat(path.join(root, 'my-api'))).to.be.rejectedWith(
          'ENOENT',
        );
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should skip installation with --no-install', async function () {
      const root = await fs.mkdtemp(path.join(os.tmpdir(), 'js-backend-cli-'));
      try {
        const output = createOutput();
        let installCalled = false;
        await runCli(['create', 'my-api', '--no-install'], {
          cwd: root,
          stdin: {isTTY: false},
          stdout: output.stream,
          backendVersion: '1.2.3',
          install: async () => {
            installCalled = true;
          },
        });
        expect(installCalled).to.be.false;
        expect(output.getValue()).to.include('npm install');
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should report an installation error after creating the project', async function () {
      const root = await fs.mkdtemp(path.join(os.tmpdir(), 'js-backend-cli-'));
      try {
        const output = createOutput();
        await expect(
          runCli(['create', 'my-api'], {
            cwd: root,
            stdin: {isTTY: false},
            stdout: output.stream,
            backendVersion: '1.2.3',
            install: async () => {
              throw new Error('boom');
            },
          }),
        ).to.be.rejectedWith('dependency installation failed: boom');
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should reject missing or unknown commands', async function () {
      await expect(runCli([], {backendVersion: '1.0.0'})).to.be.rejectedWith(
        'Command is required',
      );
      await expect(
        runCli(['build'], {backendVersion: '1.0.0'}),
      ).to.be.rejectedWith('Unknown command');
      await expect(
        runCli(['create'], {backendVersion: '1.0.0'}),
      ).to.be.rejectedWith('Target directory is required');
      await expect(
        runCli(['create', 'my-api', 'extra'], {backendVersion: '1.0.0'}),
      ).to.be.rejectedWith('Unexpected arguments');
    });

    it('should run through the executable entry point', async function () {
      const root = await fs.mkdtemp(path.join(os.tmpdir(), 'js-backend-cli-'));
      try {
        const cliPath = path.resolve(import.meta.dirname, '../cli.js');
        const targetDir = path.join(root, 'my-api');
        const {stdout} = await execFileAsync(process.execPath, [
          cliPath,
          'create',
          targetDir,
          '--no-install',
        ]);
        expect(stdout).to.include('Project created at');
        const stat = await fs.stat(path.join(targetDir, 'swagger/index.html'));
        expect(stat.isFile()).to.be.true;
        const taskModel = await fs.stat(
          path.join(targetDir, 'src/models/task.js'),
        );
        expect(taskModel.isFile()).to.be.true;
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should create the hello-world template through the executable entry point', async function () {
      const root = await fs.mkdtemp(path.join(os.tmpdir(), 'js-backend-cli-'));
      try {
        const cliPath = path.resolve(import.meta.dirname, '../cli.js');
        const targetDir = path.join(root, 'my-app');
        const {stdout} = await execFileAsync(process.execPath, [
          cliPath,
          'create',
          targetDir,
          '--template',
          'hello-world',
          '--no-install',
        ]);
        expect(stdout).to.include('Project created at');
        const stat = await fs.stat(path.join(targetDir, 'src/routes/main.js'));
        expect(stat.isFile()).to.be.true;
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });
  });
});
