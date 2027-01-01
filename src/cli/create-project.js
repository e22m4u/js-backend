import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * Шаблон проекта по умолчанию.
 *
 * @type {string}
 */
export const DEFAULT_TEMPLATE = 'base-api-server';

/**
 * Каталоги шаблонов проектов.
 *
 * @type {Record<string, string>}
 */
export const TEMPLATE_DIRS = {
  'base-api-server': path.resolve(
    import.meta.dirname,
    '../../templates/base-api-server',
  ),
  'hello-world': path.resolve(
    import.meta.dirname,
    '../../templates/hello-world',
  ),
  'rbac-api-server': path.resolve(
    import.meta.dirname,
    '../../templates/rbac-api-server',
  ),
};

/**
 * Имена доступных шаблонов.
 *
 * @type {string[]}
 */
export const TEMPLATE_NAMES = Object.keys(TEMPLATE_DIRS);

/**
 * Описания доступных шаблонов проектов.
 *
 * @type {Record<string, string>}
 */
export const TEMPLATE_DESCRIPTIONS = {
  'base-api-server':
    'Basic REST API server with a Task resource and Swagger UI',
  'hello-world': 'Minimal web server with a single route',
  'rbac-api-server':
    'REST API server with users, roles, authentication and RBAC',
};

/**
 * Получить каталог шаблона по имени.
 *
 * @param {string} template
 * @returns {string}
 */
function resolveTemplateDir(template) {
  if (
    typeof template !== 'string' ||
    !Object.prototype.hasOwnProperty.call(TEMPLATE_DIRS, template)
  ) {
    throw new Error(
      `Unknown template "${template}". ` +
        `Available templates: ${TEMPLATE_NAMES.join(', ')}.`,
    );
  }
  return TEMPLATE_DIRS[template];
}

/**
 * Нормализовать имя проекта для поля name в package.json.
 *
 * @param {string} value
 * @returns {string}
 */
export function normalizeProjectName(value) {
  const name = String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^[-._]+|[-._]+$/g, '');
  return name || 'js-backend-app';
}

/**
 * Подставить значения в шаблон.
 *
 * @param {string} content
 * @param {object} replacements
 * @returns {string}
 */
export function renderTemplate(content, replacements) {
  return content.replace(/\{\{(\w+)\}\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(replacements, key)
      ? String(replacements[key])
      : match,
  );
}

/**
 * Скопировать файлы шаблона с подстановкой значений.
 *
 * @param {string} sourceDir
 * @param {string} targetDir
 * @param {object} replacements
 * @returns {Promise<void>}
 */
async function copyTemplate(sourceDir, targetDir, replacements) {
  const entries = await fs.readdir(sourceDir, {withFileTypes: true});
  for (const entry of entries) {
    const sourcePath = path.join(sourceDir, entry.name);
    const targetPath = path.join(targetDir, entry.name);
    if (entry.isDirectory()) {
      await fs.mkdir(targetPath, {recursive: true});
      await copyTemplate(sourcePath, targetPath, replacements);
    } else if (entry.isFile()) {
      const content = await fs.readFile(sourcePath, 'utf8');
      const rendered = renderTemplate(content, replacements);
      await fs.writeFile(targetPath, rendered, 'utf8');
    }
  }
}

/**
 * Создать проект из шаблона.
 *
 * @param {object} options
 * @param {string} options.targetDir
 * @param {boolean} [options.force]
 * @param {string} options.backendVersion
 * @param {string} [options.template]
 * @returns {Promise<{targetDir: string, projectName: string}>}
 */
export async function createProject(options) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    throw new Error('Options must be an object.');
  }
  const {
    targetDir,
    force = false,
    backendVersion,
    template = DEFAULT_TEMPLATE,
  } = options;
  if (typeof targetDir !== 'string' || !targetDir.trim()) {
    throw new Error('Target directory must be a non-empty string.');
  }
  if (typeof backendVersion !== 'string' || !backendVersion.trim()) {
    throw new Error('Backend version must be a non-empty string.');
  }
  const templateDir = resolveTemplateDir(template);
  const resolvedTargetDir = path.resolve(targetDir);
  let targetStat;
  try {
    targetStat = await fs.stat(resolvedTargetDir);
  } catch (error) {
    if (!error || error.code !== 'ENOENT') {
      throw error;
    }
  }
  if (targetStat) {
    if (!targetStat.isDirectory()) {
      throw new Error(`Target path "${targetDir}" is not a directory.`);
    }
    const entries = await fs.readdir(resolvedTargetDir);
    if (entries.length > 0 && !force) {
      throw new Error(
        `Target directory "${targetDir}" is not empty. ` +
          'Use --force to overwrite existing files.',
      );
    }
  } else {
    await fs.mkdir(resolvedTargetDir, {recursive: true});
  }
  const projectName = normalizeProjectName(path.basename(resolvedTargetDir));
  await copyTemplate(templateDir, resolvedTargetDir, {
    projectName,
    backendVersion,
  });
  return {targetDir: resolvedTargetDir, projectName};
}
