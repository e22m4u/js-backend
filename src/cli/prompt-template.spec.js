import {PassThrough} from 'node:stream';

import {expect} from 'chai';

import {promptTemplate} from './prompt-template.js';

/**
 * Создать пару потоков для тестирования readline.
 *
 * @returns {{input: PassThrough, output: PassThrough, getOutput: () => string}}
 */
function createStreams() {
  const input = new PassThrough();
  const output = new PassThrough();
  let text = '';
  output.on('data', chunk => {
    text += chunk.toString('utf8');
  });
  return {
    input,
    output,
    getOutput: () => text,
  };
}

describe('CLI promptTemplate', function () {
  it('should return the default template on empty input', async function () {
    const streams = createStreams();
    streams.input.end('\n');
    const template = await promptTemplate({
      input: streams.input,
      output: streams.output,
    });
    expect(template).to.equal('base-api-server');
    expect(streams.getOutput()).to.include(
      '1) base-api-server (default) - Basic REST API server with a Task resource and Swagger UI',
    );
    expect(streams.getOutput()).to.include(
      '2) hello-world - Minimal web server with a single route',
    );
    expect(streams.getOutput()).to.include(
      '3) rbac-api-server - REST API server with users, roles, authentication and RBAC',
    );
  });

  it('should render descriptions for custom templates', async function () {
    const streams = createStreams();
    streams.input.end('1\n');
    const template = await promptTemplate({
      input: streams.input,
      output: streams.output,
      templates: ['custom', 'minimal'],
      descriptions: {custom: 'Custom template', minimal: 'Minimal template'},
      defaultTemplate: 'minimal',
    });
    expect(template).to.equal('custom');
    expect(streams.getOutput()).to.include('1) custom - Custom template');
    expect(streams.getOutput()).to.include(
      '2) minimal (default) - Minimal template',
    );
  });

  it('should select a template by number', async function () {
    const streams = createStreams();
    streams.input.end('2\n');
    const template = await promptTemplate({
      input: streams.input,
      output: streams.output,
    });
    expect(template).to.equal('hello-world');
  });

  it('should select the rbac-api-server template by number', async function () {
    const streams = createStreams();
    streams.input.end('3\n');
    const template = await promptTemplate({
      input: streams.input,
      output: streams.output,
    });
    expect(template).to.equal('rbac-api-server');
  });

  it('should select a template by name', async function () {
    const streams = createStreams();
    streams.input.end('hello-world\n');
    const template = await promptTemplate({
      input: streams.input,
      output: streams.output,
    });
    expect(template).to.equal('hello-world');
  });

  it('should re-prompt on invalid input', async function () {
    const streams = createStreams();
    streams.input.write('invalid\n');
    streams.input.end('2\n');
    const template = await promptTemplate({
      input: streams.input,
      output: streams.output,
    });
    expect(template).to.equal('hello-world');
    expect(streams.getOutput()).to.include('Invalid choice "invalid".');
  });

  it('should throw when input closes before a valid choice', async function () {
    const streams = createStreams();
    const promise = promptTemplate({
      input: streams.input,
      output: streams.output,
    });
    streams.input.end();
    await expect(promise).to.be.rejectedWith('Template selection cancelled.');
  });
});
