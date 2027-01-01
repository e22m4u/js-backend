import readline from 'node:readline/promises';

import {
  DEFAULT_TEMPLATE,
  TEMPLATE_DESCRIPTIONS,
  TEMPLATE_NAMES,
} from './create-project.js';

/**
 * Интерактивно запросить выбор шаблона проекта.
 *
 * @param {object} [options]
 * @param {import('node:stream').Readable} [options.input]
 * @param {import('node:stream').Writable} [options.output]
 * @param {string[]} [options.templates]
 * @param {Record<string, string>} [options.descriptions]
 * @param {string} [options.defaultTemplate]
 * @returns {Promise<string>}
 */
export async function promptTemplate(options = {}) {
  const input = options.input ?? process.stdin;
  const output = options.output ?? process.stdout;
  const templates = options.templates ?? TEMPLATE_NAMES;
  const descriptions = options.descriptions ?? TEMPLATE_DESCRIPTIONS;
  const defaultTemplate = options.defaultTemplate ?? DEFAULT_TEMPLATE;
  const foundIndex = templates.indexOf(defaultTemplate);
  const defaultIndex = foundIndex >= 0 ? foundIndex : 0;

  const rl = readline.createInterface({input, output});
  rl.once('SIGINT', () => {
    rl.close();
  });

  try {
    output.write('Select a project template:\n');
    templates.forEach((name, index) => {
      const suffix = index === defaultIndex ? ' (default)' : '';
      const description = descriptions[name];
      const descriptionText = description ? ` - ${description}` : '';
      output.write(`  ${index + 1}) ${name}${suffix}${descriptionText}\n`);
    });
    output.write(`Enter choice [${defaultIndex + 1}]: `);

    for await (const rawAnswer of rl) {
      const answer = rawAnswer.trim();
      if (!answer) {
        return templates[defaultIndex];
      }
      if (/^\d+$/.test(answer)) {
        const index = Number(answer) - 1;
        if (index >= 0 && index < templates.length) {
          return templates[index];
        }
      }
      if (templates.includes(answer)) {
        return answer;
      }
      output.write(
        `Invalid choice "${answer}". ` +
          `Enter a number (1-${templates.length}) or template name.\n`,
      );
      output.write(`Enter choice [${defaultIndex + 1}]: `);
    }

    throw new Error('Template selection cancelled.');
  } finally {
    rl.close();
  }
}
