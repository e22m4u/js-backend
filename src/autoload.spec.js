import os from 'node:os';
import {expect} from 'chai';
import path from 'node:path';
import fs from 'node:fs/promises';
import {InvalidArgumentError} from '@e22m4u/js-repository';

import {
  loadAutoload,
  validateAutoloadOption,
  AUTOLOAD_MODULES_DIR,
  MODULE_DECLARATION_SUFFIXES,
} from './autoload.js';

/**
 * Создать временный каталог для теста.
 *
 * @returns {Promise<string>}
 */
async function createTempDir() {
  return await fs.mkdtemp(path.join(os.tmpdir(), 'js-backend-autoload-'));
}

/**
 * Записать файл-декларацию, вызывающий app.record(label).
 *
 * @param {string} filePath
 * @param {string} label
 * @returns {Promise<void>}
 */
async function writeDeclaration(filePath, label) {
  await fs.mkdir(path.dirname(filePath), {recursive: true});
  await fs.writeFile(
    filePath,
    'export default app => {\n' +
      `  app.record(${JSON.stringify(label)});\n` +
      '};\n',
  );
}

/**
 * Создать приложение-журнал для проверки порядка вызовов.
 *
 * @returns {{journal: string[], app: {record: (label: string) => void}}}
 */
function createJournalApp() {
  const journal = [];
  return {journal, app: {record: label => journal.push(label)}};
}

describe('autoload', function () {
  describe('validateAutoloadOption', function () {
    it('should accept the modules key', function () {
      expect(() =>
        validateAutoloadOption({modules: '/tmp/modules'}),
      ).to.not.throw();
      expect(() => validateAutoloadOption({modules: undefined})).to.not.throw();
    });

    it('should reject an invalid modules value', function () {
      expect(() => validateAutoloadOption({modules: 10})).to.throw(
        InvalidArgumentError,
      );
      expect(() => validateAutoloadOption({modules: ''})).to.throw(
        InvalidArgumentError,
      );
      expect(() => validateAutoloadOption({unknown: '/tmp'})).to.throw(
        InvalidArgumentError,
      );
    });
  });

  it('should load module declarations in the phase order with modules sorted by name', async function () {
    const root = await createTempDir();
    try {
      const modulesDir = path.join(root, AUTOLOAD_MODULES_DIR);
      const suffixes = MODULE_DECLARATION_SUFFIXES;
      for (const moduleName of ['a', 'b']) {
        for (const phase of Object.keys(suffixes)) {
          await writeDeclaration(
            path.join(
              modulesDir,
              moduleName,
              `${moduleName}.${suffixes[phase]}.js`,
            ),
            `${moduleName}.${phase}`,
          );
        }
      }
      // файл в корне modules не является модулем и не загружается
      await writeDeclaration(path.join(modulesDir, 'stray.model.js'), 'stray');
      const {journal, app} = createJournalApp();
      await loadAutoload(root, app);
      expect(journal).to.eql([
        'a.boot',
        'b.boot',
        'a.datasources',
        'b.datasources',
        'a.models',
        'b.models',
        'a.resources',
        'b.resources',
        'a.routes',
        'b.routes',
      ]);
    } finally {
      await fs.rm(root, {recursive: true, force: true});
    }
  });

  it('should sort module directories with numeric order', async function () {
    const root = await createTempDir();
    try {
      const modulesDir = path.join(root, AUTOLOAD_MODULES_DIR);
      await writeDeclaration(
        path.join(modulesDir, 'm10', 'm10.model.js'),
        'm10',
      );
      await writeDeclaration(path.join(modulesDir, 'm2', 'm2.model.js'), 'm2');
      const {journal, app} = createJournalApp();
      await loadAutoload(root, app);
      expect(journal).to.eql(['m2', 'm10']);
    } finally {
      await fs.rm(root, {recursive: true, force: true});
    }
  });

  it('should ignore non-declaration files and subdirectories of a module', async function () {
    const root = await createTempDir();
    try {
      const moduleDir = path.join(root, AUTOLOAD_MODULES_DIR, 'task');
      await writeDeclaration(
        path.join(moduleDir, 'task.model.js'),
        'task.model',
      );
      await writeDeclaration(
        path.join(moduleDir, 'helpers', 'util.js'),
        'helpers.util',
      );
      await writeDeclaration(
        path.join(moduleDir, 'nested', 'task.model.js'),
        'nested.model',
      );
      const {journal, app} = createJournalApp();
      await loadAutoload(root, app);
      expect(journal).to.eql(['task.model']);
    } finally {
      await fs.rm(root, {recursive: true, force: true});
    }
  });

  it('should skip a declaration file without a default export function', async function () {
    const root = await createTempDir();
    try {
      const moduleDir = path.join(root, AUTOLOAD_MODULES_DIR, 'task');
      await fs.mkdir(moduleDir, {recursive: true});
      await fs.writeFile(
        path.join(moduleDir, 'named.model.js'),
        'export const model = 1;\n',
      );
      await fs.writeFile(
        path.join(moduleDir, 'object.model.js'),
        'export default {model: 1};\n',
      );
      await fs.writeFile(
        path.join(moduleDir, 'class.model.js'),
        'export default class Model {}\n',
      );
      const {journal, app} = createJournalApp();
      await loadAutoload(root, app);
      expect(journal).to.eql([]);
    } finally {
      await fs.rm(root, {recursive: true, force: true});
    }
  });

  it('should reject a module file with a near-miss suffix', async function () {
    const nearMissSuffixes = {
      boots: 'boot',
      datasources: 'datasource',
      models: 'model',
      resources: 'resource',
      route: 'routes',
    };
    for (const [wrongSuffix, suffix] of Object.entries(nearMissSuffixes)) {
      const root = await createTempDir();
      try {
        const filePath = path.join(
          root,
          AUTOLOAD_MODULES_DIR,
          'task',
          `task.${wrongSuffix}.js`,
        );
        await writeDeclaration(filePath, 'near-miss');
        const {journal, app} = createJournalApp();
        await expect(loadAutoload(root, app)).to.be.rejectedWith(
          InvalidArgumentError,
          `File "${filePath}" has the suffix ".${wrongSuffix}.js", ` +
            `but module declarations must use the suffix ".${suffix}.js" instead.`,
        );
        expect(journal).to.eql([]);
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    }
  });

  it('should reject a near-miss suffix with any declaration extension', async function () {
    for (const ext of ['.mjs', '.cjs']) {
      const root = await createTempDir();
      try {
        const filePath = path.join(
          root,
          AUTOLOAD_MODULES_DIR,
          'task',
          `task.models${ext}`,
        );
        await writeDeclaration(filePath, 'near-miss');
        const {journal, app} = createJournalApp();
        await expect(loadAutoload(root, app)).to.be.rejectedWith(
          InvalidArgumentError,
          `File "${filePath}" has the suffix ".models${ext}", ` +
            `but module declarations must use the suffix ".model${ext}" instead.`,
        );
        expect(journal).to.eql([]);
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    }
  });

  it('should ignore files that only look like near-miss declarations', async function () {
    const root = await createTempDir();
    try {
      const moduleDir = path.join(root, AUTOLOAD_MODULES_DIR, 'task');
      await writeDeclaration(
        path.join(moduleDir, 'task.model.js'),
        'task.model',
      );
      // имя без префикса не является суффиксом декларации
      await writeDeclaration(path.join(moduleDir, 'models.js'), 'models');
      // тестовая приставка перед расширением
      await writeDeclaration(
        path.join(moduleDir, 'task.routes.spec.js'),
        'routes.spec',
      );
      // подкаталоги модуля не обходятся
      await writeDeclaration(
        path.join(moduleDir, 'helpers', 'task.models.js'),
        'helpers.models',
      );
      // файл с другим расширением не является декларацией
      await fs.writeFile(
        path.join(moduleDir, 'task.models.ts'),
        'export default app => {};\n',
      );
      const {journal, app} = createJournalApp();
      await loadAutoload(root, app);
      expect(journal).to.eql(['task.model']);
    } finally {
      await fs.rm(root, {recursive: true, force: true});
    }
  });

  it('should reject a near-miss suffix before loading any declaration', async function () {
    const root = await createTempDir();
    try {
      const modulesDir = path.join(root, AUTOLOAD_MODULES_DIR);
      await writeDeclaration(
        path.join(modulesDir, 'a', 'a.model.js'),
        'a.model',
      );
      await writeDeclaration(
        path.join(modulesDir, 'b', 'b.route.js'),
        'b.route',
      );
      const {journal, app} = createJournalApp();
      await expect(loadAutoload(root, app)).to.be.rejectedWith(
        InvalidArgumentError,
      );
      expect(journal).to.eql([]);
    } finally {
      await fs.rm(root, {recursive: true, force: true});
    }
  });

  it('should load a linear structure without the modules directory', async function () {
    const root = await createTempDir();
    try {
      await writeDeclaration(
        path.join(root, 'models', 'user.js'),
        'linear.model',
      );
      await writeDeclaration(
        path.join(root, 'routes', 'main.js'),
        'linear.route',
      );
      const {journal, app} = createJournalApp();
      await loadAutoload(root, app);
      expect(journal).to.eql(['linear.model', 'linear.route']);
    } finally {
      await fs.rm(root, {recursive: true, force: true});
    }
  });

  it('should load a linear directory before module declarations of the same phase', async function () {
    const root = await createTempDir();
    try {
      await writeDeclaration(
        path.join(root, 'models', 'user.js'),
        'linear.model',
      );
      await writeDeclaration(
        path.join(root, AUTOLOAD_MODULES_DIR, 'task', 'task.model.js'),
        'module.model',
      );
      await writeDeclaration(
        path.join(root, AUTOLOAD_MODULES_DIR, 'task', 'task.resource.js'),
        'module.resource',
      );
      await writeDeclaration(
        path.join(root, AUTOLOAD_MODULES_DIR, 'task', 'task.routes.js'),
        'module.routes',
      );
      const {journal, app} = createJournalApp();
      await loadAutoload(root, app);
      expect(journal).to.eql([
        'linear.model',
        'module.model',
        'module.resource',
        'module.routes',
      ]);
    } finally {
      await fs.rm(root, {recursive: true, force: true});
    }
  });

  it('should load an explicit modules directory', async function () {
    const root = await createTempDir();
    try {
      const modulesDir = path.join(root, 'custom-modules');
      await writeDeclaration(
        path.join(modulesDir, 'task', 'task.model.js'),
        'custom.model',
      );
      const {journal, app} = createJournalApp();
      await loadAutoload({[AUTOLOAD_MODULES_DIR]: modulesDir}, app);
      expect(journal).to.eql(['custom.model']);
    } finally {
      await fs.rm(root, {recursive: true, force: true});
    }
  });

  it('should reject an explicit modules path that is not a directory', async function () {
    const root = await createTempDir();
    try {
      const filePath = path.join(root, 'modules.txt');
      await fs.writeFile(filePath, 'not a directory');
      const {app} = createJournalApp();
      await expect(
        loadAutoload({[AUTOLOAD_MODULES_DIR]: filePath}, app),
      ).to.be.rejectedWith(InvalidArgumentError);
    } finally {
      await fs.rm(root, {recursive: true, force: true});
    }
  });

  it('should reject an autoload root that is not a directory', async function () {
    const root = await createTempDir();
    try {
      const filePath = path.join(root, 'index.js');
      await fs.writeFile(filePath, 'export default app => {};\n');
      const {app} = createJournalApp();
      await expect(loadAutoload(filePath, app)).to.be.rejectedWith(
        InvalidArgumentError,
      );
    } finally {
      await fs.rm(root, {recursive: true, force: true});
    }
  });

  it('should reject a missing explicit modules directory', async function () {
    const root = await createTempDir();
    try {
      const {app} = createJournalApp();
      await expect(
        loadAutoload(
          {[AUTOLOAD_MODULES_DIR]: path.join(root, 'missing-modules')},
          app,
        ),
      ).to.be.rejectedWith(InvalidArgumentError);
    } finally {
      await fs.rm(root, {recursive: true, force: true});
    }
  });
});
