import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import {expect} from 'chai';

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
          'Unknown template "foo". Available templates: base-api-server, hello-world, rbac-api-server.',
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
});
