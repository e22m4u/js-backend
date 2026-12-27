import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import {expect} from 'chai';

import {OADocumentBuilder} from '@e22m4u/js-trie-router-openapi';

import {Application} from '../index.js';

import {
  createProject,
  normalizeProjectName,
  renderTemplate,
} from './create-project.js';

describe('CLI createProject', function () {
  describe('normalizeProjectName', function () {
    it('should normalize a directory name for package.json', function () {
      expect(normalizeProjectName('My API')).to.equal('my-api');
      expect(normalizeProjectName('  my_api  ')).to.equal('my_api');
      expect(normalizeProjectName('!!!')).to.equal('js-backend-app');
    });
  });

  describe('renderTemplate', function () {
    it('should replace known placeholders and keep unknown ones', function () {
      expect(
        renderTemplate('{{projectName}}-{{unknown}}', {
          projectName: 'my-api',
        }),
      ).to.equal('my-api-{{unknown}}');
    });
  });

  describe('createProject', function () {
    it('should create the api-server project tree with rendered package.json', async function () {
      const root = await fs.mkdtemp(path.join(os.tmpdir(), 'js-backend-cli-'));
      try {
        const targetDir = path.join(root, 'my-api');
        await createProject({targetDir, backendVersion: '1.2.3'});
        const packageJson = JSON.parse(
          await fs.readFile(path.join(targetDir, 'package.json'), 'utf8'),
        );
        expect(packageJson.name).to.equal('my-api');
        expect(packageJson.version).to.equal('0.0.1');
        expect(packageJson.dependencies['@e22m4u/js-backend']).to.equal(
          '~1.2.3',
        );
        const expectedFiles = [
          'index.js',
          'swagger/index.html',
          'src/datasources/db.js',
          'src/models/task.js',
          'src/resources/task.js',
          'src/routes/main.js',
        ];
        for (const file of expectedFiles) {
          const stat = await fs.stat(path.join(targetDir, file));
          expect(stat.isFile()).to.be.true;
        }
        const modelPath = await fs.readFile(
          path.join(targetDir, 'src/models/task.js'),
          'utf8',
        );
        expect(modelPath).to.include("name: 'task'");
        expect(modelPath).to.include("readOnly: ['createdAt']");
        const resourcePath = await fs.readFile(
          path.join(targetDir, 'src/resources/task.js'),
          'utf8',
        );
        expect(resourcePath).to.include("model: 'task'");
        expect(await fs.readdir(path.join(targetDir, 'src/models'))).to.eql([
          'task.js',
        ]);
        expect(await fs.readdir(path.join(targetDir, 'src/resources'))).to.eql([
          'task.js',
        ]);
        const indexPath = await fs.readFile(
          path.join(targetDir, 'index.js'),
          'utf8',
        );
        expect(indexPath).to.include("'swagger/index.html'");
        expect(indexPath).to.not.include('app.getRouter().defineRoute');
        expect(indexPath).to.not.include('public/swagger');
        const datasourcePath = await fs.readFile(
          path.join(targetDir, 'src/datasources/db.js'),
          'utf8',
        );
        expect(datasourcePath).to.include('export default app =>');
        expect(datasourcePath).to.include('app.defineDatasource');
        expect(datasourcePath).to.not.include('dbs.');
        const routePath = await fs.readFile(
          path.join(targetDir, 'src/routes/main.js'),
          'utf8',
        );
        expect(routePath).to.include('process.uptime()');
        expect(routePath).to.include('export default app =>');
        expect(routePath).to.include('app.defineRoute');
        expect(routePath).to.not.include('router.');
        expect(await fs.readdir(targetDir)).to.not.include('public');
        expect(await fs.readdir(path.join(targetDir, 'src'))).to.not.include(
          'utils',
        );
        expect(
          await fs.readdir(path.join(targetDir, 'src/resources')),
        ).to.not.include('main.js');
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should create the hello-world project tree', async function () {
      const root = await fs.mkdtemp(path.join(os.tmpdir(), 'js-backend-cli-'));
      try {
        const targetDir = path.join(root, 'my-app');
        await createProject({
          targetDir,
          backendVersion: '1.2.3',
          template: 'hello-world',
        });
        const expectedFiles = ['index.js', 'src/routes/main.js'];
        for (const file of expectedFiles) {
          const stat = await fs.stat(path.join(targetDir, file));
          expect(stat.isFile()).to.be.true;
        }
        const packageJson = JSON.parse(
          await fs.readFile(path.join(targetDir, 'package.json'), 'utf8'),
        );
        expect(Object.keys(packageJson.dependencies)).to.eql([
          '@e22m4u/js-backend',
        ]);
        const indexPath = await fs.readFile(
          path.join(targetDir, 'index.js'),
          'utf8',
        );
        expect(indexPath).to.not.include('app.getRouter().defineRoute');
        expect(indexPath).to.not.include('swagger/index.html');
        const routePath = await fs.readFile(
          path.join(targetDir, 'src/routes/main.js'),
          'utf8',
        );
        expect(routePath).to.include('export default app =>');
        expect(routePath).to.include('app.defineRoute');
        expect(routePath).to.not.include('router.');
        expect(routePath).to.include('Hello World!');
        const srcEntries = await fs.readdir(path.join(targetDir, 'src'));
        expect(srcEntries).to.not.include('models');
        expect(srcEntries).to.not.include('resources');
        expect(srcEntries).to.include('routes');
        expect(await fs.readdir(targetDir)).to.not.include('swagger');
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should reject an unknown template before creating the target directory', async function () {
      const root = await fs.mkdtemp(path.join(os.tmpdir(), 'js-backend-cli-'));
      try {
        const targetDir = path.join(root, 'my-api');
        await expect(
          createProject({
            targetDir,
            backendVersion: '1.0.0',
            template: 'foo',
          }),
        ).to.be.rejectedWith(
          'Unknown template "foo". Available templates: api-server, hello-world.',
        );
        await expect(fs.stat(targetDir)).to.be.rejectedWith('ENOENT');
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should reject a non-empty target directory without force', async function () {
      const root = await fs.mkdtemp(path.join(os.tmpdir(), 'js-backend-cli-'));
      try {
        const targetDir = path.join(root, 'my-api');
        await fs.mkdir(targetDir);
        await fs.writeFile(path.join(targetDir, 'existing.txt'), 'data');
        await expect(
          createProject({targetDir, backendVersion: '1.0.0'}),
        ).to.be.rejectedWith('is not empty');
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should overwrite template files with force', async function () {
      const root = await fs.mkdtemp(path.join(os.tmpdir(), 'js-backend-cli-'));
      try {
        const targetDir = path.join(root, 'my-api');
        await fs.mkdir(targetDir);
        await fs.writeFile(path.join(targetDir, 'package.json'), 'old');
        await createProject({
          targetDir,
          force: true,
          backendVersion: '1.0.0',
        });
        const packageJson = JSON.parse(
          await fs.readFile(path.join(targetDir, 'package.json'), 'utf8'),
        );
        expect(packageJson.name).to.equal('my-api');
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should reject a target path that is a file', async function () {
      const root = await fs.mkdtemp(path.join(os.tmpdir(), 'js-backend-cli-'));
      try {
        const targetPath = path.join(root, 'my-api');
        await fs.writeFile(targetPath, 'data');
        await expect(
          createProject({targetDir: targetPath, backendVersion: '1.0.0'}),
        ).to.be.rejectedWith('is not a directory');
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });
  });

  describe('api-server template', function () {
    it('should build the template application', async function () {
      const root = await fs.mkdtemp(path.join(os.tmpdir(), 'js-backend-cli-'));
      try {
        const targetDir = path.join(root, 'my-api');
        await createProject({targetDir, backendVersion: '1.2.3'});
        const nodeModulesDir = path.join(root, 'node_modules/@e22m4u');
        await fs.mkdir(nodeModulesDir, {recursive: true});
        await fs.symlink(
          path.resolve(import.meta.dirname, '../..'),
          path.join(nodeModulesDir, 'js-backend'),
          'dir',
        );
        const app = new Application({
          openApi: true,
          autoload: path.join(targetDir, 'src'),
        });
        await app.build();
        const builder = app._router.container.get(OADocumentBuilder);
        const document = builder.getDocumentObjectRef();
        expect(Object.keys(document.paths)).to.include('/tasks');
        expect(Object.keys(document.paths)).to.include('/tasks/{id}');
        const taskSchema = document.components.schemas.task;
        expect(Object.keys(taskSchema.properties)).to.include('completed');
        expect(Object.keys(taskSchema.properties)).to.include('createdAt');
        const taskInput = document.components.schemas.taskInput;
        expect(Object.keys(taskInput.properties)).to.eql([
          'title',
          'completed',
        ]);
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });
  });
});
