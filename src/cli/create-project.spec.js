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
    it('should create the project tree with rendered package.json', async function () {
      const root = await fs.mkdtemp(path.join(os.tmpdir(), 'js-backend-cli-'));
      try {
        const targetDir = path.join(root, 'my-api');
        await createProject({targetDir, backendVersion: '1.2.3'});
        const packageJson = JSON.parse(
          await fs.readFile(path.join(targetDir, 'package.json'), 'utf8'),
        );
        expect(packageJson.name).to.equal('my-api');
        expect(packageJson.dependencies['@e22m4u/js-backend']).to.equal(
          '^1.2.3',
        );
        const expectedFiles = [
          'index.js',
          'swagger/index.html',
          'src/datasources/db.js',
          'src/models/city.js',
          'src/models/user.js',
          'src/resources/city.js',
          'src/resources/user.js',
        ];
        for (const file of expectedFiles) {
          const stat = await fs.stat(path.join(targetDir, file));
          expect(stat.isFile()).to.be.true;
        }
        const indexPath = await fs.readFile(
          path.join(targetDir, 'index.js'),
          'utf8',
        );
        expect(indexPath).to.include("'swagger/index.html'");
        expect(indexPath).to.not.include('public/swagger');
        expect(await fs.readdir(targetDir)).to.not.include('public');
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
