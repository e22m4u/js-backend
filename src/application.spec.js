import os from 'node:os';
import {expect} from 'chai';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs/promises';
import {TrieRouterOptions} from '@e22m4u/js-trie-router';
import {TrieRouterJsonSchema} from '@e22m4u/js-trie-router-json-schema';

import {
  Service,
  operations,
  Application,
  TrieRouterCors,
  RouterHookType,
  ServiceContainer,
  ResourceRegistry,
  ModelMetaRegistry,
  ApplicationHookType,
  WHERE_CLAUSE_MODEL_NAME,
  FILTER_CLAUSE_MODEL_NAME,
} from './index.js';

import {
  Adapter,
  DataType,
  AdapterLoader,
  DefinitionRegistry,
  RepositoryRegistry,
  InvalidArgumentError,
  RelationType,
} from '@e22m4u/js-repository';

import {
  TrieRouterOpenApi,
  OADocumentBuilder,
} from '@e22m4u/js-trie-router-openapi';

/**
 * Запустить временный HTTP-сервер приложения.
 *
 * @param {Application} app
 * @param {Function} callback
 * @returns {Promise<*>}
 */
async function withServer(app, callback) {
  const server = http.createServer(app.handleRequest);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  try {
    const {port} = server.address();
    return await callback(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

/**
 * Создать приложение с моделью user и ресурсом.
 *
 * @param {object} [options]
 * @param {object|false} [resource]
 * @returns {Application}
 */
function createBasicUserApp(options = {}, resource = {model: 'user'}) {
  const app = new Application(options);
  app.defineDatasource({name: 'db', adapter: 'memory'});
  app.defineModel({
    name: 'user',
    datasource: 'db',
    properties: {
      name: {type: DataType.STRING, required: true},
      email: {type: DataType.STRING},
    },
  });
  if (resource !== false) {
    app.defineResource(resource);
  }
  return app;
}

describe('Application', function () {
  describe('constructor', function () {
    it('should validate the parameter "options"', function () {
      expect(() => new Application(null)).to.throw(InvalidArgumentError);
      expect(() => new Application([])).to.throw(InvalidArgumentError);
      expect(() => new Application('str')).to.throw(InvalidArgumentError);
      expect(() => new Application(10)).to.throw(InvalidArgumentError);
      expect(() => new Application(undefined)).to.not.throw();
      expect(() => new Application({})).to.not.throw();
      expect(() => new Application(new ServiceContainer(), null)).to.throw(
        InvalidArgumentError,
      );
    });

    it('should use the provided service container', function () {
      const container = new ServiceContainer();
      const app = new Application(container);
      expect(app.container).to.equal(container);
      expect(container.get(Application)).to.equal(app);
      expect(app.getService(Application)).to.equal(app);
      expect(app.getService(ModelMetaRegistry)).to.be.instanceOf(
        ModelMetaRegistry,
      );
      expect(app.getService(ResourceRegistry)).to.be.instanceOf(
        ResourceRegistry,
      );
    });

    it('should accept a service container and options', function () {
      const container = new ServiceContainer();
      const app = new Application(container, {openApi: true});
      expect(app.container).to.equal(container);
      expect(app.hasService(TrieRouterOpenApi)).to.be.true;
      expect(app.hasService(OADocumentBuilder)).to.be.true;
    });

    it('should resolve registries from the provided container', function () {
      const container = new ServiceContainer();
      const modelMetaRegistry = new ModelMetaRegistry();
      const resourceRegistry = new ResourceRegistry();
      container.set(ModelMetaRegistry, modelMetaRegistry);
      container.set(ResourceRegistry, resourceRegistry);
      const app = new Application(container);
      expect(app.getService(ModelMetaRegistry)).to.equal(modelMetaRegistry);
      expect(app.getService(ResourceRegistry)).to.equal(resourceRegistry);
      expect(modelMetaRegistry.has(FILTER_CLAUSE_MODEL_NAME)).to.be.true;
      app.defineResource({
        path: '/health',
        operations: {
          check: {
            method: 'GET',
            path: '/',
            handler: () => ({ok: true}),
          },
        },
      });
      expect(resourceRegistry.getCustomResources()).to.have.length(1);
      expect(resourceRegistry.getCustomResources()[0].path).to.equal('/health');
    });

    it('should create RepositoryRegistry lazily on getRepository', function () {
      const app = createBasicUserApp();
      expect(app.hasService(RepositoryRegistry)).to.be.false;
      const repository = app.getRepository('user');
      expect(repository).to.exist;
      expect(app.hasService(RepositoryRegistry)).to.be.true;
    });

    it('should validate the option "basePath"', function () {
      expect(() => new Application({basePath: 10})).to.throw(
        InvalidArgumentError,
      );
      expect(() => new Application({basePath: 'api'})).to.throw(
        InvalidArgumentError,
      );
      expect(() => new Application({basePath: '/api?x=1'})).to.throw(
        InvalidArgumentError,
      );
      expect(() => new Application({basePath: ''})).to.not.throw();
      expect(() => new Application({basePath: '/'})).to.not.throw();
      expect(() => new Application({basePath: '/api/'})).to.not.throw();
    });

    it('should validate the option "openApi"', function () {
      expect(() => new Application({openApi: 'true'})).to.throw(
        InvalidArgumentError,
      );
      expect(() => new Application({openApi: []})).to.throw(
        InvalidArgumentError,
      );
      expect(() => new Application({openApi: {path: 'docs'}})).to.throw(
        InvalidArgumentError,
      );
      expect(() => new Application({openApi: {path: '/docs/'}})).to.throw(
        InvalidArgumentError,
      );
      expect(() => new Application({openApi: {info: []}})).to.throw(
        InvalidArgumentError,
      );
      expect(() => new Application({openApi: true})).to.not.throw();
      expect(() => new Application({openApi: false})).to.not.throw();
      expect(() => new Application({openApi: {path: '/docs'}})).to.not.throw();
      expect(
        () => new Application({openApi: {info: undefined}}),
      ).to.not.throw();
    });

    it('should validate the option "autoload"', function () {
      expect(() => new Application({autoload: 10})).to.throw(
        InvalidArgumentError,
      );
      expect(() => new Application({autoload: ''})).to.throw(
        InvalidArgumentError,
      );
      expect(() => new Application({autoload: {unknown: '/tmp'}})).to.throw(
        InvalidArgumentError,
      );
      expect(() => new Application({autoload: {models: 10}})).to.throw(
        InvalidArgumentError,
      );
      expect(() => new Application({autoload: {routes: 10}})).to.throw(
        InvalidArgumentError,
      );
      expect(() => new Application({autoload: {boot: 10}})).to.throw(
        InvalidArgumentError,
      );
      expect(() => new Application({autoload: {modules: 10}})).to.throw(
        InvalidArgumentError,
      );
      expect(() => new Application({autoload: {modules: ''}})).to.throw(
        InvalidArgumentError,
      );
      expect(() => new Application({autoload: {boot: '/tmp'}})).to.not.throw();
      expect(
        () => new Application({autoload: {routes: '/tmp'}}),
      ).to.not.throw();
      expect(
        () => new Application({autoload: {modules: '/tmp'}}),
      ).to.not.throw();
    });

    it('should validate the option "staticBaseDir"', function () {
      expect(() => new Application({staticBaseDir: 10})).to.throw(/baseDir/);
      expect(() => new Application({staticBaseDir: 'assets'})).to.throw(
        /baseDir/,
      );
      expect(() => new Application({staticBaseDir: '/tmp'})).to.not.throw();
    });

    it('should validate the hooks options', function () {
      expect(() => new Application({preHandler: 'hook'})).to.throw(
        InvalidArgumentError,
      );
      expect(() => new Application({preHandler: [() => {}, 'hook']})).to.throw(
        InvalidArgumentError,
      );
      expect(() => new Application({postHandler: 10})).to.throw(
        InvalidArgumentError,
      );
      expect(() => new Application({preHandler: () => {}})).to.not.throw();
      expect(() => new Application({postHandler: [() => {}]})).to.not.throw();
    });

    it('should register TrieRouterJsonSchema', function () {
      const app = new Application();
      expect(app.hasService(TrieRouterJsonSchema)).to.be.true;
    });

    it('should register OpenAPI services only when openApi is enabled', function () {
      const defaultApp = new Application();
      expect(defaultApp.hasService(TrieRouterOpenApi)).to.be.false;
      expect(defaultApp.hasService(OADocumentBuilder)).to.be.false;

      const disabledApp = new Application({openApi: false});
      expect(disabledApp.hasService(TrieRouterOpenApi)).to.be.false;

      const enabledApp = new Application({openApi: true});
      expect(enabledApp.hasService(TrieRouterOpenApi)).to.be.true;
      expect(enabledApp.hasService(OADocumentBuilder)).to.be.true;
    });

    it('should not expose getRouter and setRepositoryCtor', function () {
      const app = new Application();
      expect(app.getRouter).to.be.undefined;
      expect(app.setRepositoryCtor).to.be.undefined;
    });
  });

  describe('service container', function () {
    it('should be a Service registered in its own container', function () {
      const app = new Application();
      expect(app).to.be.instanceOf(Service);
      expect(app.container.get(Application)).to.equal(app);
      expect(app.getService(Application)).to.equal(app);
    });

    it('should resolve application services from request context', async function () {
      class Counter {
        value = 0;
      }
      const app = new Application();
      app.useService(Counter);
      app.defineRoute({
        method: 'GET',
        path: '/counter',
        handler: ctx => {
          const counter = ctx.container.get(Counter);
          expect(counter).to.equal(app.getService(Counter));
          counter.value += 1;
          return {value: counter.value};
        },
      });
      await app.build();
      expect(app.getService(Counter)).to.equal(app.getService(Counter));
      await withServer(app, async base => {
        const first = await fetch(`${base}/counter`);
        expect(first.status).to.equal(200);
        expect(await first.json()).to.eql({value: 1});
        const second = await fetch(`${base}/counter`);
        expect(second.status).to.equal(200);
        expect(await second.json()).to.eql({value: 2});
      });
    });

    it('should expose service locator methods', function () {
      class CustomService {}
      class RegisteredService {}
      const app = new Application();
      app.addService(CustomService);
      expect(app.hasService(CustomService)).to.be.true;
      const instance = app.getService(CustomService);
      expect(instance).to.be.instanceOf(CustomService);
      expect(app.getRegisteredService(CustomService)).to.equal(instance);
      const replacement = {replaced: true};
      app.setService(CustomService, replacement);
      expect(app.getService(CustomService)).to.equal(replacement);
      app.useService(RegisteredService);
      expect(app.hasService(RegisteredService)).to.be.true;
      expect(app.getService(RegisteredService)).to.be.instanceOf(
        RegisteredService,
      );
    });
  });

  describe('handleRequest', function () {
    it('should be bound to the application instance', function () {
      const app = new Application();
      expect(app.handleRequest).to.be.a('function');
      expect(() => http.createServer(app.handleRequest)).to.not.throw();
    });

    it('should return a configuration error before build()', async function () {
      const app = createBasicUserApp();
      await withServer(app, async base => {
        const response = await fetch(`${base}/users`);
        expect(response.status).to.equal(500);
        const body = await response.json();
        expect(body.error.message).to.include('not built');
      });
    });
  });

  describe('request body options', function () {
    const LARGE_BODY = JSON.stringify({name: 'a'.repeat(600 * 1024)});

    it('should limit the request body to 512 KB by default', async function () {
      const app = createBasicUserApp();
      await app.build();
      await withServer(app, async base => {
        const response = await fetch(`${base}/users`, {
          method: 'POST',
          headers: {'content-type': 'application/json'},
          body: LARGE_BODY,
        });
        expect(response.status).to.equal(413);
        const body = await response.json();
        expect(body.error.message).to.include(
          'Request body limit is 524288 bytes',
        );
      });
    });

    it('should apply a custom request body limit', async function () {
      const app = createBasicUserApp({requestBodyBytesLimit: 1024});
      await app.build();
      await withServer(app, async base => {
        const tooLarge = await fetch(`${base}/users`, {
          method: 'POST',
          headers: {'content-type': 'application/json'},
          body: JSON.stringify({name: 'a'.repeat(2048)}),
        });
        expect(tooLarge.status).to.equal(413);
        expect((await tooLarge.json()).error.message).to.include(
          'Request body limit is 1024 bytes',
        );
        const accepted = await fetch(`${base}/users`, {
          method: 'POST',
          headers: {'content-type': 'application/json'},
          body: JSON.stringify({name: 'John'}),
        });
        expect(accepted.status).to.equal(201);
      });
    });

    it('should disable the request body limit with 0', async function () {
      const app = createBasicUserApp({requestBodyBytesLimit: 0});
      await app.build();
      await withServer(app, async base => {
        const response = await fetch(`${base}/users`, {
          method: 'POST',
          headers: {'content-type': 'application/json'},
          body: LARGE_BODY,
        });
        expect(response.status).to.equal(201);
      });
    });

    it('should reject an invalid requestBodyBytesLimit', function () {
      [-1, '512', null, NaN, Infinity].forEach(value => {
        expect(
          () => new Application({requestBodyBytesLimit: value}),
          String(value),
        ).to.throw(
          InvalidArgumentError,
          'Option "requestBodyBytesLimit" must be a positive Number or 0',
        );
      });
    });

    it('should reject unsupported media types by default', async function () {
      const app = createBasicUserApp();
      await app.build();
      await withServer(app, async base => {
        for (const mediaType of [
          'application/octet-stream',
          'multipart/form-data',
        ]) {
          const response = await fetch(`${base}/users`, {
            method: 'POST',
            headers: {'content-type': mediaType},
            body: 'raw body',
          });
          expect(response.status, mediaType).to.equal(415);
          const body = await response.json();
          expect(body.error.message, mediaType).to.equal(
            `Media type "${mediaType}" is not supported.`,
          );
        }
      });
    });

    it('should leave the request stream readable for an explicitly ignored media type', async function () {
      const app = new Application({
        ignoredMediaTypes: ['multipart/form-data'],
      });
      app.defineRoute({
        method: 'POST',
        path: '/upload',
        handler: async ctx => {
          let bytes = 0;
          for await (const chunk of ctx.request) {
            bytes += chunk.length;
          }
          return {hasBody: ctx.body !== undefined, bytes};
        },
      });
      await app.build();
      await withServer(app, async base => {
        const response = await fetch(`${base}/upload`, {
          method: 'POST',
          headers: {'content-type': 'multipart/form-data'},
          body: 'x'.repeat(32),
        });
        expect(response.status).to.equal(200);
        expect(await response.json()).to.eql({hasBody: false, bytes: 32});
      });
    });

    it('should normalize the given ignored media types list', async function () {
      const app = createBasicUserApp({
        ignoredMediaTypes: ['TEXT/PLAIN', 'multipart/form-data'],
      });
      expect(app.getService(TrieRouterOptions).ignoredMediaTypes).to.eql([
        'text/plain',
        'multipart/form-data',
      ]);
      await app.build();
      await withServer(app, async base => {
        const response = await fetch(`${base}/users`, {
          method: 'POST',
          headers: {'content-type': 'text/plain'},
          body: JSON.stringify({name: 'John'}),
        });
        expect(response.status).to.equal(400);
        const body = await response.json();
        expect(body.error.message).to.include('Request body validation failed');
      });
    });

    it('should treat an empty list as no ignored media types', function () {
      const app = new Application({ignoredMediaTypes: []});
      expect(app.getService(TrieRouterOptions).ignoredMediaTypes).to.eql([]);
    });

    it('should replace the default list with the given one', function () {
      const byDefault = new Application();
      expect(byDefault.getService(TrieRouterOptions).ignoredMediaTypes).to.eql(
        [],
      );
      const app = new Application({
        ignoredMediaTypes: ['TEXT/PLAIN', 'text/plain'],
      });
      expect(app.getService(TrieRouterOptions).ignoredMediaTypes).to.eql([
        'text/plain',
      ]);
    });

    it('should reject an invalid ignoredMediaTypes', function () {
      ['multipart/form-data', null, [42], [''], [[]]].forEach(value => {
        expect(() => new Application({ignoredMediaTypes: value})).to.throw(
          InvalidArgumentError,
        );
      });
      expect(() => new Application({ignoredMediaTypes: 'text/plain'})).to.throw(
        InvalidArgumentError,
        'Option "ignoredMediaTypes" must be an Array of Strings',
      );
      expect(
        () => new Application({ignoredMediaTypes: ['', 'text/plain']}),
      ).to.throw(
        InvalidArgumentError,
        'Element 0 of the option "ignoredMediaTypes" must be a non-empty String',
      );
    });
  });

  describe('cors option', function () {
    const EXAMPLE_ORIGIN = 'http://example.com';
    const AC_ALLOW_ORIGIN = 'access-control-allow-origin';
    const AC_ALLOW_METHODS = 'access-control-allow-methods';

    it('should register the TrieRouterCors service when the option "cors" is true', function () {
      const app = new Application({cors: true});
      expect(app.hasService(TrieRouterCors)).to.be.true;
      const disabled = new Application({cors: false});
      expect(disabled.hasService(TrieRouterCors)).to.be.false;
      const byDefault = new Application();
      expect(byDefault.hasService(TrieRouterCors)).to.be.false;
    });

    it('should reject an invalid cors option', function () {
      ['yes', 10, null, []].forEach(value => {
        expect(() => new Application({cors: value}), String(value)).to.throw(
          InvalidArgumentError,
          'Option "cors" must be a Boolean or an Object',
        );
      });
    });

    it('should apply CORS to static files and to preflight requests', async function () {
      const root = await fs.mkdtemp(path.join(os.tmpdir(), 'js-backend-cors-'));
      try {
        await fs.mkdir(path.join(root, 'public'));
        await fs.writeFile(
          path.join(root, 'public', 'index.html'),
          'static page',
        );
        const app = new Application({
          staticBaseDir: root,
          cors: {origin: EXAMPLE_ORIGIN},
        });
        app.defineStaticRoute({
          urlPath: '/docs',
          fsPath: 'public/index.html',
        });
        await app.build();
        await withServer(app, async base => {
          let response = await fetch(`${base}/docs`, {
            headers: {origin: EXAMPLE_ORIGIN},
          });
          expect(response.status).to.equal(200);
          expect(await response.text()).to.equal('static page');
          expect(response.headers.get(AC_ALLOW_ORIGIN)).to.equal(
            EXAMPLE_ORIGIN,
          );
          response = await fetch(`${base}/docs`, {
            method: 'OPTIONS',
            headers: {
              origin: EXAMPLE_ORIGIN,
              'access-control-request-method': 'GET',
            },
          });
          expect(response.status).to.equal(204);
          expect(response.headers.get(AC_ALLOW_ORIGIN)).to.equal(
            EXAMPLE_ORIGIN,
          );
          expect(response.headers.get(AC_ALLOW_METHODS)).to.not.be.null;
          response = await fetch(`${base}/docs`);
          expect(response.status).to.equal(200);
          expect(response.headers.get(AC_ALLOW_ORIGIN)).to.be.null;
        });
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should apply CORS to API routes and to not found responses', async function () {
      const app = createBasicUserApp({cors: true});
      await app.build();
      await withServer(app, async base => {
        let response = await fetch(`${base}/users`, {
          headers: {origin: EXAMPLE_ORIGIN},
        });
        expect(response.status).to.equal(200);
        expect(response.headers.get(AC_ALLOW_ORIGIN)).to.equal(EXAMPLE_ORIGIN);
        response = await fetch(`${base}/missing`, {
          headers: {origin: EXAMPLE_ORIGIN},
        });
        expect(response.status).to.equal(404);
        expect(response.headers.get(AC_ALLOW_ORIGIN)).to.equal(EXAMPLE_ORIGIN);
      });
    });

    it('should apply CORS before the build guard', async function () {
      const app = createBasicUserApp({cors: true});
      await withServer(app, async base => {
        const response = await fetch(`${base}/users`, {
          headers: {origin: EXAMPLE_ORIGIN},
        });
        expect(response.status).to.equal(500);
        expect(response.headers.get(AC_ALLOW_ORIGIN)).to.equal(EXAMPLE_ORIGIN);
        expect((await response.json()).error.message).to.include('not built');
      });
    });

    it('should evaluate the "origin" predicate once per request', async function () {
      let calls = 0;
      const app = createBasicUserApp({
        cors: {
          origin: () => {
            calls += 1;
            return true;
          },
        },
      });
      await app.build();
      await withServer(app, async base => {
        const response = await fetch(`${base}/users`, {
          method: 'POST',
          headers: {'content-type': 'application/json', origin: EXAMPLE_ORIGIN},
          body: JSON.stringify({name: 'John'}),
        });
        expect(response.status).to.equal(201);
        expect(response.headers.get(AC_ALLOW_ORIGIN)).to.equal(EXAMPLE_ORIGIN);
      });
      expect(calls).to.equal(1);
    });

    it('should throw when the TrieRouterCors service is already registered', function () {
      const container = new ServiceContainer();
      container.use(TrieRouterCors, {origin: true});
      expect(() => new Application(container, {cors: true})).to.throw(
        InvalidArgumentError,
        'Service "TrieRouterCors" is already registered in the container',
      );
    });

    it('should allow the disabled "cors" option when TrieRouterCors is registered', function () {
      const container = new ServiceContainer();
      container.use(TrieRouterCors, {origin: true});
      expect(() => new Application(container)).to.not.throw();
    });

    it('should respond 500 when the "origin" function throws', async function () {
      const message = 'Origin check failed.';
      const app = createBasicUserApp({
        cors: {
          origin: () => {
            throw new Error(message);
          },
        },
      });
      await app.build();
      await withServer(app, async base => {
        const response = await fetch(`${base}/users`, {
          headers: {origin: EXAMPLE_ORIGIN},
        });
        expect(response.status).to.equal(500);
        expect(response.headers.get(AC_ALLOW_ORIGIN)).to.be.null;
        expect((await response.json()).error.message).to.equal(message);
      });
    });

    it('should respond 500 when an async "origin" function throws', async function () {
      const message = 'Origin check failed.';
      const app = createBasicUserApp({
        cors: {
          origin: async () => {
            throw new Error(message);
          },
        },
      });
      await app.build();
      await withServer(app, async base => {
        const response = await fetch(`${base}/users`, {
          headers: {origin: EXAMPLE_ORIGIN},
        });
        expect(response.status).to.equal(500);
        expect(response.headers.get(AC_ALLOW_ORIGIN)).to.be.null;
        expect((await response.json()).error.message).to.equal(message);
      });
    });

    it('should not set CORS headers when the option "cors" is disabled', async function () {
      const app = createBasicUserApp();
      await app.build();
      await withServer(app, async base => {
        const response = await fetch(`${base}/users`, {
          headers: {origin: EXAMPLE_ORIGIN},
        });
        expect(response.status).to.equal(200);
        expect(response.headers.get(AC_ALLOW_ORIGIN)).to.be.null;
      });
    });
  });

  describe('build', function () {
    it('should be idempotent and share the internal promise', async function () {
      const app = createBasicUserApp();
      const [first, second] = await Promise.all([app.build(), app.build()]);
      expect(first).to.equal(app);
      expect(second).to.equal(app);
      const third = await app.build();
      expect(third).to.equal(app);
    });

    it('should block declarations after build() starts', async function () {
      const app = createBasicUserApp();
      await app.build();
      expect(() =>
        app.defineDatasource({name: 'other', adapter: 'memory'}),
      ).to.throw(InvalidArgumentError);
      expect(() => app.defineModel({name: 'other', properties: {}})).to.throw(
        InvalidArgumentError,
      );
      expect(() =>
        app.defineResource({
          path: '/health',
          operations: {
            check: {
              method: 'GET',
              path: '/',
              handler: () => ({ok: true}),
            },
          },
        }),
      ).to.throw(InvalidArgumentError);
    });

    it('should invoke afterBuild hooks once after the build plan is applied', async function () {
      const calls = [];
      const app = createBasicUserApp();
      const result = app.addHook(
        ApplicationHookType.AFTER_BUILD,
        async builtApp => {
          expect(builtApp).to.equal(app);
          calls.push('first');
          const repository = builtApp.getRepository('user');
          await repository.create({name: 'Alice'});
        },
      );
      expect(result).to.equal(app);
      app.addHook(ApplicationHookType.AFTER_BUILD, () => {
        calls.push('second');
      });
      expect(await app.build()).to.equal(app);
      expect(calls).to.eql(['first', 'second']);
      expect(await app.getRepository('user').find()).to.have.length(1);
      await withServer(app, async base => {
        const response = await fetch(`${base}/users`);
        expect(response.status).to.equal(200);
        expect(await response.json()).to.have.length(1);
      });
      await app.build();
      expect(calls).to.eql(['first', 'second']);
    });

    it('should await async afterBuild hooks in registration order', async function () {
      const calls = [];
      const app = createBasicUserApp();
      app.addHook(ApplicationHookType.AFTER_BUILD, async () => {
        calls.push('first');
        await new Promise(resolve => setTimeout(resolve, 10));
        calls.push('first:end');
      });
      app.addHook(ApplicationHookType.AFTER_BUILD, () => {
        calls.push('second');
      });
      await app.build();
      expect(calls).to.eql(['first', 'first:end', 'second']);
    });

    it('should reject build() when an afterBuild hook fails', async function () {
      const calls = [];
      const app = createBasicUserApp();
      app.addHook(ApplicationHookType.AFTER_BUILD, () => {
        calls.push('first');
      });
      app.addHook(ApplicationHookType.AFTER_BUILD, async () => {
        calls.push('second');
        throw new Error('hook boom');
      });
      app.addHook(ApplicationHookType.AFTER_BUILD, () => {
        calls.push('third');
      });
      await expect(app.build()).to.be.rejectedWith('hook boom');
      expect(calls).to.eql(['first', 'second']);
      await withServer(app, async base => {
        const response = await fetch(`${base}/users`);
        expect(response.status).to.equal(500);
        expect((await response.json()).error.message).to.include('not built');
      });
    });

    it('should validate afterBuild hook registration', async function () {
      const app = createBasicUserApp();
      expect(() =>
        app.addHook(ApplicationHookType.AFTER_BUILD, 'hook'),
      ).to.throw(InvalidArgumentError);
      await app.build();
      expect(() =>
        app.addHook(ApplicationHookType.AFTER_BUILD, () => {}),
      ).to.throw(InvalidArgumentError, 'after build() has been completed');
    });
  });

  describe('defineDatasource and defineModel', function () {
    it('should return the application instance', function () {
      const app = new Application();
      expect(app.defineDatasource({name: 'db', adapter: 'memory'})).to.equal(
        app,
      );
      expect(
        app.defineModel({
          name: 'user',
          datasource: 'db',
          properties: {name: DataType.STRING},
        }),
      ).to.equal(app);
    });

    it('should validate model definition shape', function () {
      const app = new Application();
      expect(() => app.defineModel(null)).to.throw(InvalidArgumentError);
      expect(() => app.defineModel([])).to.throw(InvalidArgumentError);
      expect(() => app.defineModel({})).to.throw(InvalidArgumentError);
    });

    it('should validate hidden/readOnly list shapes locally', function () {
      const app = new Application();
      const baseModel = {
        name: 'user',
        properties: {name: DataType.STRING},
      };
      expect(() =>
        app.defineModel({...baseModel, hidden: 'password'}),
      ).to.throw(InvalidArgumentError);
      expect(() => app.defineModel({...baseModel, hidden: ['']})).to.throw(
        InvalidArgumentError,
      );
      expect(() =>
        app.defineModel({...baseModel, readOnly: ['a', 'a']}),
      ).to.throw(InvalidArgumentError);
      expect(() => app.defineModel({...baseModel, readOnly: [10]})).to.throw(
        InvalidArgumentError,
      );
    });

    it('should strip hidden/readOnly from the repository model definition', function () {
      const app = new Application();
      app.defineModel({
        name: 'user',
        properties: {
          name: DataType.STRING,
          password: DataType.STRING,
        },
        hidden: ['password'],
        readOnly: ['name'],
      });
      const registry = app.getService(DefinitionRegistry);
      const modelDef = registry.getModel('user');
      expect(modelDef).to.not.have.property('hidden');
      expect(modelDef).to.not.have.property('readOnly');
    });

    it('should auto-register built-in clause models without a datasource', function () {
      const app = new Application();
      const registry = app.getService(DefinitionRegistry);
      expect(registry.getModelNames()).to.include.members([
        FILTER_CLAUSE_MODEL_NAME,
        WHERE_CLAUSE_MODEL_NAME,
      ]);
      expect(registry.getModel(FILTER_CLAUSE_MODEL_NAME)).to.not.have.property(
        'datasource',
      );
      expect(registry.getModel(WHERE_CLAUSE_MODEL_NAME)).to.not.have.property(
        'datasource',
      );
      expect(
        registry.getModel(FILTER_CLAUSE_MODEL_NAME).properties,
      ).to.have.all.keys(
        'where',
        'include',
        'fields',
        'order',
        'limit',
        'skip',
      );
      expect(registry.getModel(WHERE_CLAUSE_MODEL_NAME).properties).to.eql({});
    });

    it('should reject redefining a built-in clause model', function () {
      const app = new Application();
      expect(() =>
        app.defineModel({
          name: FILTER_CLAUSE_MODEL_NAME,
          properties: {},
        }),
      ).to.throw(InvalidArgumentError);
      expect(() =>
        app.defineModel({
          name: WHERE_CLAUSE_MODEL_NAME,
          properties: {},
        }),
      ).to.throw(InvalidArgumentError);
    });

    it('should allow data-only models without a datasource', async function () {
      const app = new Application({openApi: true});
      app.defineModel({
        name: 'city',
        properties: {name: DataType.STRING},
      });
      await app.build();
      const builder = app.getService(OADocumentBuilder);
      const document = builder.getDocumentObjectRef();
      expect(document.components.schemas).to.have.property('city');
      expect(document.components.schemas).to.have.property('cityInput');
      expect(document.components.schemas).to.have.property('cityPartialInput');
    });

    it('should validate hidden/readOnly property names in build()', async function () {
      const app = new Application({openApi: true});
      app.defineModel({
        name: 'user',
        datasource: 'db',
        properties: {name: DataType.STRING},
        hidden: ['missing'],
      });
      app.defineDatasource({name: 'db', adapter: 'memory'});
      await expect(app.build()).to.be.rejectedWith(InvalidArgumentError);
      const builder = app.getService(OADocumentBuilder);
      const document = builder.getDocumentObjectRef();
      expect(document.components).to.equal(undefined);
    });

    it('should validate hidden/readOnly names against properties inherited via base', async function () {
      const app = new Application({openApi: true});
      app.defineDatasource({name: 'db', adapter: 'memory'});
      app.defineModel({
        name: 'entity',
        datasource: 'db',
        properties: {
          name: {type: DataType.STRING, required: true},
        },
      });
      app.defineModel({
        name: 'user',
        base: 'entity',
        datasource: 'db',
        hidden: ['name'],
      });
      await app.build();
      const builder = app.getService(OADocumentBuilder);
      const userSchema = builder.getDocumentObjectRef().components.schemas.user;
      expect(userSchema.properties).to.not.have.property('name');
    });
  });

  describe('defineResource', function () {
    it('should normalize path by pluralizing the model name', function () {
      const app = new Application();
      app.defineDatasource({name: 'db', adapter: 'memory'});
      app.defineModel({name: 'user', datasource: 'db'});
      app.defineModel({name: 'city', datasource: 'db'});
      app.defineResource({model: 'user'});
      app.defineResource({model: 'city'});
      const registry = app.getService(ResourceRegistry);
      expect(registry.getModelResource('user').path).to.equal('/users');
      expect(registry.getModelResource('city').path).to.equal('/cities');
    });

    it('should validate the resource path', function () {
      const app = new Application();
      app.defineDatasource({name: 'db', adapter: 'memory'});
      app.defineModel({name: 'user', datasource: 'db'});
      expect(() => app.defineResource({model: 'user', path: 'users'})).to.throw(
        InvalidArgumentError,
      );
      expect(() =>
        app.defineResource({model: 'user', path: '/users/'}),
      ).to.throw(InvalidArgumentError);
      expect(() => app.defineResource({model: 'user', path: 10})).to.throw(
        InvalidArgumentError,
      );
      expect(() => app.defineResource({path: '/'})).to.throw(
        InvalidArgumentError,
      );
      expect(() =>
        app.defineResource({
          path: '/health',
          operations: {
            check: {method: 'GET', path: '/', handler: () => ({ok: true})},
          },
        }),
      ).to.not.throw();
    });

    it('should validate model and duplicate model resources', function () {
      const app = new Application();
      app.defineDatasource({name: 'db', adapter: 'memory'});
      app.defineModel({name: 'user', datasource: 'db'});
      expect(() => app.defineResource({model: 10})).to.throw(
        InvalidArgumentError,
      );
      expect(() => app.defineResource({model: ''})).to.throw(
        InvalidArgumentError,
      );
      app.defineResource({model: 'user'});
      expect(() => app.defineResource({model: 'user'})).to.throw(
        InvalidArgumentError,
      );
    });

    it('should require non-empty operations for a model-less resource', function () {
      const app = new Application();
      expect(() => app.defineResource({path: '/health'})).to.throw(
        InvalidArgumentError,
      );
      expect(() =>
        app.defineResource({path: '/health', operations: {}}),
      ).to.throw(InvalidArgumentError);
      expect(() =>
        app.defineResource({path: '/health', operations: []}),
      ).to.throw(InvalidArgumentError);
    });

    it('should validate expose names and shape', function () {
      const app = new Application();
      app.defineDatasource({name: 'db', adapter: 'memory'});
      app.defineModel({name: 'user', datasource: 'db'});
      expect(() =>
        app.defineResource({model: 'user', expose: 'find'}),
      ).to.throw(InvalidArgumentError);
      expect(() =>
        app.defineResource({model: 'user', expose: ['unknown']}),
      ).to.throw(InvalidArgumentError);
      expect(() => app.defineResource({model: 'user', expose: [10]})).to.throw(
        InvalidArgumentError,
      );
      expect(() =>
        app.defineResource({
          path: '/health',
          expose: ['find'],
          operations: {
            check: {method: 'GET', path: '/', handler: () => ({})},
          },
        }),
      ).to.throw(InvalidArgumentError);
      expect(() =>
        app.defineResource({model: 'user', expose: []}),
      ).to.not.throw();
    });

    it('should validate operation declarations locally', function () {
      const define = operationDef => {
        const app = new Application();
        app.defineDatasource({name: 'db', adapter: 'memory'});
        app.defineModel({name: 'user', datasource: 'db'});
        return app.defineResource({
          model: 'user',
          operations: {activate: operationDef},
        });
      };
      expect(() => define(null)).to.throw(InvalidArgumentError);
      expect(() =>
        define({method: 'POST', path: '/activate', handler: () => {}}),
      ).to.not.throw(InvalidArgumentError);
      expect(() =>
        define({method: 'UNKNOWN', path: '/', handler: () => {}}),
      ).to.throw(InvalidArgumentError);
      expect(() =>
        define({method: 'POST', path: '/', handler: 'handler'}),
      ).to.throw(InvalidArgumentError);
      expect(() =>
        define({method: 'POST', path: '/', status: 99, handler: () => {}}),
      ).to.throw(InvalidArgumentError);
      expect(() =>
        define({
          method: 'GET',
          path: '/',
          status: 204,
          returns: 'user',
          handler: () => {},
        }),
      ).to.throw(InvalidArgumentError);
      expect(() =>
        define({method: 'GET', path: '/:id', handler: () => {}}),
      ).to.throw(InvalidArgumentError);
      expect(() =>
        define({
          method: 'GET',
          path: '/',
          preHandler: 'hook',
          handler: () => {},
        }),
      ).to.throw(InvalidArgumentError);
      expect(() =>
        define({
          method: 'GET',
          path: '/',
          body: 10,
          handler: () => {},
        }),
      ).to.throw(InvalidArgumentError);
      expect(() =>
        define({
          method: 'GET',
          path: '/',
          query: [],
          handler: () => {},
        }),
      ).to.throw(InvalidArgumentError);
    });

    it('should validate the resource hooks', function () {
      const createApp = () => {
        const app = new Application();
        app.defineResource({
          path: '/health',
          operations: {
            check: {method: 'GET', path: '/', handler: () => ({ok: true})},
          },
        });
        return app;
      };
      expect(() =>
        createApp().defineResource({
          path: '/health/other',
          preHandler: 'hook',
          operations: {
            check: {method: 'GET', path: '/', handler: () => ({ok: true})},
          },
        }),
      ).to.throw(InvalidArgumentError);
      expect(() =>
        createApp().defineResource({
          path: '/health/other',
          postHandler: [() => {}, 'hook'],
          operations: {
            check: {method: 'GET', path: '/', handler: () => ({ok: true})},
          },
        }),
      ).to.throw(InvalidArgumentError);
      expect(() =>
        createApp().defineResource({
          path: '/health/other',
          preHandler: () => {},
          postHandler: [() => {}],
          operations: {
            check: {method: 'GET', path: '/', handler: () => ({ok: true})},
          },
        }),
      ).to.not.throw(InvalidArgumentError);
    });

    it('should validate operation overrides', function () {
      const createApp = () => {
        const app = new Application();
        app.defineDatasource({name: 'db', adapter: 'memory'});
        app.defineModel({name: 'user', datasource: 'db'});
        return app;
      };
      expect(() =>
        createApp().defineResource({model: 'user', overrides: []}),
      ).to.throw(InvalidArgumentError);
      expect(() =>
        createApp().defineResource({model: 'user', overrides: 'bad'}),
      ).to.throw(InvalidArgumentError);
      expect(() =>
        createApp().defineResource({
          model: 'user',
          overrides: {unknown: {handler: () => {}}},
        }),
      ).to.throw(InvalidArgumentError);
      expect(() =>
        createApp().defineResource({
          model: 'user',
          overrides: {create: null},
        }),
      ).to.throw(InvalidArgumentError);
      expect(() =>
        createApp().defineResource({
          model: 'user',
          overrides: {create: {method: 'FETCH'}},
        }),
      ).to.throw(InvalidArgumentError);
      expect(() =>
        createApp().defineResource({
          model: 'user',
          overrides: {create: {handler: 'handler'}},
        }),
      ).to.throw(InvalidArgumentError);
      expect(() =>
        createApp().defineResource({
          model: 'user',
          overrides: {create: {unknown: true}},
        }),
      ).to.throw(InvalidArgumentError);
      expect(() =>
        createApp().defineResource({
          model: 'user',
          overrides: {create: {handler: () => {}, status: 201}},
        }),
      ).to.not.throw(InvalidArgumentError);
      expect(() =>
        createApp().defineResource({
          path: '/health',
          operations: {
            check: {method: 'GET', path: '/', handler: () => ({ok: true})},
          },
          overrides: {find: {handler: () => ({ok: true})}},
        }),
      ).to.throw(InvalidArgumentError);
      expect(() =>
        createApp().defineResource({
          path: '/health',
          operations: {
            check: {method: 'GET', path: '/', handler: () => ({ok: true})},
          },
          overrides: {check: {handler: () => ({ok: true})}},
        }),
      ).to.not.throw(InvalidArgumentError);
    });

    it('should reject unsupported resource options', function () {
      const app = new Application();
      expect(() =>
        app.defineResource({path: '/health', expos: ['list']}),
      ).to.throw(
        InvalidArgumentError,
        'Option "expos" is not supported in the resource definition.',
      );
    });

    it('should reject unsupported operation options', function () {
      const app = new Application();
      const valid = {
        method: 'GET',
        path: '/',
        handler: () => ({ok: true}),
      };
      ['description', 'xxx', 'statuss', 'retuns'].forEach(optionName => {
        expect(() =>
          app.defineResource({
            path: '/health',
            operations: {check: {...valid, [optionName]: 'value'}},
          }),
        ).to.throw(
          InvalidArgumentError,
          `Option "${optionName}" is not supported in the operation "check".`,
        );
      });
    });

    it('should snapshot the resource declaration', function () {
      const app = new Application();
      app.defineDatasource({name: 'db', adapter: 'memory'});
      app.defineModel({name: 'user', datasource: 'db'});
      const preHandler = () => {};
      const postHandler = () => {};
      const overrideHandler = () => ({overridden: true});
      const operationDef = {
        method: 'GET',
        path: '/activate',
        handler: () => ({ok: true}),
      };
      const resourceDef = {
        model: 'user',
        path: '/users',
        expose: ['find'],
        operations: {activate: operationDef},
        overrides: {find: {handler: overrideHandler}},
        preHandler,
        postHandler,
      };
      app.defineResource(resourceDef);
      resourceDef.path = '/changed';
      resourceDef.expose.push('create');
      operationDef.handler = () => ({changed: true});
      resourceDef.overrides.find.handler = () => ({changed: true});
      resourceDef.preHandler = () => {};
      const registry = app.getService(ResourceRegistry);
      const resource = registry.getModelResource('user');
      expect(resource.path).to.equal('/users');
      expect(resource.expose).to.eql(['find']);
      expect(resource.operations.activate.handler()).to.eql({ok: true});
      expect(resource.overrides.find.handler).to.equal(overrideHandler);
      expect(resource.preHandler).to.equal(preHandler);
      expect(resource.postHandler).to.equal(postHandler);
    });
  });

  describe('build validation', function () {
    it('should reject a resource for an unknown model', async function () {
      const app = new Application();
      app.defineResource({model: 'user'});
      await expect(app.build()).to.be.rejectedWith(InvalidArgumentError);
    });

    it('should reject a resource for a model without a datasource', async function () {
      const app = new Application();
      app.defineModel({name: 'user', properties: {name: DataType.STRING}});
      app.defineResource({model: 'user'});
      await expect(app.build()).to.be.rejectedWith(InvalidArgumentError);
    });

    it('should reject unknown model references in properties and relations', async function () {
      const appWithPropertyRef = new Application();
      appWithPropertyRef.defineModel({
        name: 'user',
        properties: {
          city: {type: DataType.OBJECT, model: 'city'},
        },
      });
      await expect(appWithPropertyRef.build()).to.be.rejectedWith(
        InvalidArgumentError,
      );

      const appWithRelationRef = new Application();
      appWithRelationRef.defineModel({
        name: 'user',
        relations: {
          city: {type: 'belongsTo', model: 'city'},
        },
      });
      await expect(appWithRelationRef.build()).to.be.rejectedWith(
        InvalidArgumentError,
      );
    });

    it('should reject component name conflicts', async function () {
      const app = new Application();
      app.defineModel({name: 'user', properties: {name: DataType.STRING}});
      app.defineModel({
        name: 'userPartial',
        properties: {name: DataType.STRING},
      });
      await expect(app.build()).to.be.rejectedWith(InvalidArgumentError);
    });

    it('should reject duplicate method and path before mutations', async function () {
      const app = new Application({openApi: true});
      app.defineDatasource({name: 'db', adapter: 'memory'});
      app.defineModel({name: 'user', datasource: 'db'});
      app.defineModel({name: 'order', datasource: 'db'});
      app.defineResource({
        model: 'user',
        path: '/items',
        expose: ['find'],
      });
      app.defineResource({
        model: 'order',
        path: '/items',
        expose: ['find'],
      });
      await expect(app.build()).to.be.rejectedWith(
        InvalidArgumentError,
        /expose/,
      );
      const builder = app.getService(OADocumentBuilder);
      expect(builder.getDocumentObjectRef().components).to.equal(undefined);
    });

    it('should reject a custom operation route conflicting with a built-in route', async function () {
      const app = new Application();
      app.defineDatasource({name: 'db', adapter: 'memory'});
      app.defineModel({name: 'user', datasource: 'db'});
      app.defineResource({
        model: 'user',
        path: '/users',
        expose: ['find', 'list'],
        operations: {
          list: {
            method: 'GET',
            path: '/',
            handler: () => [],
          },
        },
      });
      await expect(app.build()).to.be.rejectedWith(InvalidArgumentError);
    });
  });

  describe('built-in operations', function () {
    it('should export the operations map', function () {
      expect(Object.keys(operations)).to.have.members([
        'find',
        'findById',
        'count',
        'create',
        'patchById',
        'replaceById',
        'deleteById',
      ]);
    });

    it('should export built-in clause model name constants', function () {
      expect(FILTER_CLAUSE_MODEL_NAME).to.equal('filterClause');
      expect(WHERE_CLAUSE_MODEL_NAME).to.equal('whereClause');
    });

    it('should handle find, findById and create', async function () {
      const app = createBasicUserApp(
        {},
        {model: 'user', expose: ['find', 'findById', 'create']},
      );
      await app.build();
      await withServer(app, async base => {
        let response = await fetch(`${base}/users`, {
          method: 'POST',
          headers: {'content-type': 'application/json'},
          body: JSON.stringify({name: 'Alice', email: 'alice@example.com'}),
        });
        expect(response.status).to.equal(201);
        const created = await response.json();
        expect(created).to.eql({
          id: 1,
          name: 'Alice',
          email: 'alice@example.com',
        });

        response = await fetch(`${base}/users`);
        expect(response.status).to.equal(200);
        expect(await response.json()).to.eql([created]);

        response = await fetch(`${base}/users/1`);
        expect(response.status).to.equal(200);
        expect(await response.json()).to.eql(created);

        response = await fetch(`${base}/users/999`);
        expect(response.status).to.equal(404);
        const missing = await response.json();
        expect(missing.error.message).to.include('not found');

        response = await fetch(`${base}/users/abc`);
        expect(response.status).to.equal(400);
      });
    });

    it('should validate request body and params', async function () {
      const app = createBasicUserApp(
        {},
        {model: 'user', expose: ['find', 'findById', 'create']},
      );
      await app.build();
      await withServer(app, async base => {
        const response = await fetch(`${base}/users`, {
          method: 'POST',
          headers: {'content-type': 'application/json'},
          body: JSON.stringify({email: 'alice@example.com'}),
        });
        expect(response.status).to.equal(400);
        const body = await response.json();
        expect(body.error.message).to.include('validation failed');
      });
    });

    it('should parse and validate the filter query as JSON', async function () {
      const app = createBasicUserApp(
        {},
        {model: 'user', expose: ['find', 'create']},
      );
      await app.build();
      await withServer(app, async base => {
        for (const name of ['Alice', 'Bob']) {
          const response = await fetch(`${base}/users`, {
            method: 'POST',
            headers: {'content-type': 'application/json'},
            body: JSON.stringify({name}),
          });
          expect(response.status).to.equal(201);
        }
        const filter = encodeURIComponent(
          JSON.stringify({where: {name: 'Bob'}}),
        );
        let response = await fetch(`${base}/users?filter=${filter}`);
        expect(response.status).to.equal(200);
        const body = await response.json();
        expect(body).to.have.length(1);
        expect(body[0].name).to.equal('Bob');

        response = await fetch(`${base}/users?filter=not-json`);
        expect(response.status).to.equal(400);

        const invalidLimit = encodeURIComponent(
          JSON.stringify({limit: 'many'}),
        );
        response = await fetch(`${base}/users?filter=${invalidLimit}`);
        expect(response.status).to.equal(400);
      });
    });

    it('should accept include clause forms in filter', async function () {
      const app = new Application();
      app.defineDatasource({
        name: 'db',
        adapter: 'memory',
      });
      app.defineModel({
        name: 'city',
        datasource: 'db',
        properties: {
          name: DataType.STRING,
        },
      });
      app.defineModel({
        name: 'user',
        datasource: 'db',
        properties: {
          name: DataType.STRING,
          cityId: DataType.NUMBER,
        },
        relations: {
          city: {
            type: RelationType.BELONGS_TO,
            model: 'city',
            foreignKey: 'cityId',
          },
        },
      });
      app.defineResource({
        model: 'user',
        expose: ['find'],
      });
      const city = await app.getRepository('city').create({name: 'Paris'});
      await app.getRepository('user').create({
        name: 'Alice',
        cityId: city.id,
      });
      await app.build();
      await withServer(app, async base => {
        const includeClauses = [
          'city',
          ['city'],
          {relation: 'city'},
          [{relation: 'city'}],
          {city: []},
        ];
        for (const include of includeClauses) {
          const filter = encodeURIComponent(JSON.stringify({include}));
          const response = await fetch(`${base}/users?filter=${filter}`);
          expect(response.status).to.equal(200);
          const body = await response.json();
          expect(body).to.have.length(1);
          expect(body[0].city).to.have.property('name', 'Paris');
        }
        const limitedFilter = encodeURIComponent(JSON.stringify({limit: 1}));
        const response = await fetch(`${base}/users?filter=${limitedFilter}`);
        expect(response.status).to.equal(200);
      });
    });

    it('should publish all built-in operations when expose is omitted', async function () {
      const app = createBasicUserApp({openApi: true});
      await app.build();
      const builder = app.getService(OADocumentBuilder);
      const paths = builder.getDocumentObjectRef().paths;
      expect(paths['/users']).to.have.all.keys('get', 'post');
      expect(paths['/users/count']).to.have.all.keys('get');
      expect(paths['/users/{id}']).to.have.all.keys(
        'get',
        'patch',
        'put',
        'delete',
      );
    });

    it('should count records with where and not conflict with findById', async function () {
      const app = createBasicUserApp();
      await app.build();
      await withServer(app, async base => {
        for (const name of ['Alice', 'Bob']) {
          const response = await fetch(`${base}/users`, {
            method: 'POST',
            headers: {'content-type': 'application/json'},
            body: JSON.stringify({name}),
          });
          expect(response.status).to.equal(201);
        }

        let response = await fetch(`${base}/users/count`);
        expect(response.status).to.equal(200);
        expect(await response.json()).to.eql({count: 2});

        const where = encodeURIComponent(JSON.stringify({name: 'Bob'}));
        response = await fetch(`${base}/users/count?where=${where}`);
        expect(response.status).to.equal(200);
        expect(await response.json()).to.eql({count: 1});

        response = await fetch(`${base}/users/count?where=not-json`);
        expect(response.status).to.equal(400);

        response = await fetch(
          `${base}/users/count?where=${encodeURIComponent('[]')}`,
        );
        expect(response.status).to.equal(400);
      });
    });

    it('should handle patchById, replaceById and deleteById', async function () {
      const app = createBasicUserApp();
      await app.build();
      await withServer(app, async base => {
        let response = await fetch(`${base}/users`, {
          method: 'POST',
          headers: {'content-type': 'application/json'},
          body: JSON.stringify({name: 'Alice', email: 'a@example.com'}),
        });
        expect(response.status).to.equal(201);

        response = await fetch(`${base}/users/1`, {
          method: 'PATCH',
          headers: {'content-type': 'application/json'},
          body: JSON.stringify({name: 'Bob'}),
        });
        expect(response.status).to.equal(200);
        expect(await response.json()).to.eql({
          id: 1,
          name: 'Bob',
          email: 'a@example.com',
        });

        response = await fetch(`${base}/users/1`, {
          method: 'PUT',
          headers: {'content-type': 'application/json'},
          body: JSON.stringify({name: 'Carol', email: 'c@example.com'}),
        });
        expect(response.status).to.equal(200);
        expect(await response.json()).to.eql({
          id: 1,
          name: 'Carol',
          email: 'c@example.com',
        });

        response = await fetch(`${base}/users/1`, {method: 'DELETE'});
        expect(response.status).to.equal(204);
        expect(await response.text()).to.equal('');

        response = await fetch(`${base}/users/1`);
        expect(response.status).to.equal(404);
      });
    });
  });

  describe('hidden fields in included relations', function () {
    const createRelationApp = () => {
      const app = new Application();
      app.defineDatasource({name: 'db', adapter: 'memory'});
      app.defineModel({
        name: 'user',
        datasource: 'db',
        properties: {
          name: DataType.STRING,
          password: DataType.STRING,
          roleId: DataType.NUMBER,
        },
        hidden: ['password'],
      });
      app.defineModel({
        name: 'role',
        datasource: 'db',
        properties: {name: DataType.STRING},
        relations: {
          users: {
            type: RelationType.HAS_MANY,
            model: 'user',
            foreignKey: 'roleId',
          },
        },
      });
      app.defineModel({
        name: 'category',
        datasource: 'db',
        properties: {
          name: DataType.STRING,
          secret: DataType.STRING,
        },
        hidden: ['secret'],
      });
      app.defineModel({
        name: 'order',
        datasource: 'db',
        properties: {
          title: DataType.STRING,
          userId: DataType.NUMBER,
        },
        relations: {
          user: {
            type: RelationType.BELONGS_TO,
            model: 'user',
            foreignKey: 'userId',
          },
        },
      });
      app.defineModel({
        name: 'article',
        datasource: 'db',
        properties: {
          title: DataType.STRING,
          categoryIds: {type: DataType.ARRAY, itemType: DataType.NUMBER},
        },
        relations: {
          categories: {
            type: RelationType.REFERENCES_MANY,
            model: 'category',
            foreignKey: 'categoryIds',
          },
        },
      });
      app.defineModel({
        name: 'letter',
        datasource: 'db',
        properties: {
          title: DataType.STRING,
          secret: DataType.STRING,
        },
        hidden: ['secret'],
      });
      app.defineModel({
        name: 'file',
        datasource: 'db',
        properties: {
          name: DataType.STRING,
          referenceId: DataType.NUMBER,
          referenceType: DataType.STRING,
          targetId: DataType.NUMBER,
          targetModel: DataType.STRING,
        },
        relations: {
          reference: {
            type: RelationType.BELONGS_TO,
            polymorphic: true,
            foreignKey: 'referenceId',
          },
          target: {
            type: RelationType.BELONGS_TO,
            polymorphic: true,
            foreignKey: 'targetId',
            discriminator: 'targetModel',
          },
        },
      });
      app.defineResource({
        model: 'order',
        path: '/orders',
        expose: ['find', 'findById', 'withUser', 'withUserExplicit'],
        operations: {
          withUser: {
            method: 'GET',
            path: '/with-user',
            returns: 'order',
            handler: async () => {
              const items = await app
                .getRepository('order')
                .find({include: 'user'});
              return items[0];
            },
          },
          withUserExplicit: {
            method: 'GET',
            path: '/with-user-explicit',
            returns: {
              title: DataType.STRING,
              user: {type: DataType.OBJECT, model: 'user'},
            },
            handler: async () => {
              const items = await app
                .getRepository('order')
                .find({include: 'user'});
              return items[0];
            },
          },
        },
      });
      app.defineResource({model: 'role', path: '/roles', expose: ['find']});
      app.defineResource({
        model: 'article',
        path: '/articles',
        expose: ['find'],
      });
      app.defineResource({model: 'file', path: '/files', expose: ['find']});
      return app;
    };

    it('should strip hidden fields from included belongsTo relations', async function () {
      const app = createRelationApp();
      await app.build();
      const user = await app.getRepository('user').create({
        name: 'Alice',
        password: 'secret',
      });
      await app.getRepository('order').create({title: 'One', userId: user.id});
      const filter = encodeURIComponent(JSON.stringify({include: 'user'}));
      await withServer(app, async base => {
        for (const url of [
          `${base}/orders?filter=${filter}`,
          `${base}/orders/1?filter=${filter}`,
        ]) {
          const response = await fetch(url);
          expect(response.status).to.equal(200);
          const body = await response.json();
          const order = Array.isArray(body) ? body[0] : body;
          expect(order).to.eql({
            id: 1,
            title: 'One',
            userId: 1,
            user: {id: 1, name: 'Alice'},
          });
        }
      });
    });

    it('should strip hidden fields from included array relations', async function () {
      const app = createRelationApp();
      await app.build();
      const role = await app.getRepository('role').create({name: 'admin'});
      await app.getRepository('user').create({
        name: 'Alice',
        password: 'secret',
        roleId: role.id,
      });
      await app.getRepository('user').create({
        name: 'Bob',
        password: 'secret',
        roleId: role.id,
      });
      const news = await app
        .getRepository('category')
        .create({name: 'news', secret: 'secret'});
      const tech = await app
        .getRepository('category')
        .create({name: 'tech', secret: 'secret'});
      await app.getRepository('article').create({
        title: 'Post',
        categoryIds: [news.id, tech.id],
      });
      await withServer(app, async base => {
        let response = await fetch(
          `${base}/roles?filter=${encodeURIComponent(
            JSON.stringify({include: 'users'}),
          )}`,
        );
        expect(response.status).to.equal(200);
        let body = await response.json();
        expect(body).to.have.length(1);
        expect(body[0].users).to.eql([
          {id: 1, name: 'Alice', roleId: 1},
          {id: 2, name: 'Bob', roleId: 1},
        ]);

        response = await fetch(
          `${base}/articles?filter=${encodeURIComponent(
            JSON.stringify({include: 'categories'}),
          )}`,
        );
        expect(response.status).to.equal(200);
        body = await response.json();
        expect(body).to.have.length(1);
        expect(body[0].categories).to.eql([
          {id: 1, name: 'news'},
          {id: 2, name: 'tech'},
        ]);
      });
    });

    it('should strip hidden fields in custom operations', async function () {
      const app = createRelationApp();
      await app.build();
      const user = await app.getRepository('user').create({
        name: 'Alice',
        password: 'secret',
      });
      await app.getRepository('order').create({title: 'One', userId: user.id});
      await withServer(app, async base => {
        for (const path of [
          '/orders/with-user',
          '/orders/with-user-explicit',
        ]) {
          const response = await fetch(`${base}${path}`);
          expect(response.status).to.equal(200);
          expect(await response.json()).to.eql({
            id: 1,
            title: 'One',
            userId: 1,
            user: {id: 1, name: 'Alice'},
          });
        }
      });
    });

    it('should strip hidden fields from included polymorphic belongsTo relations', async function () {
      const app = createRelationApp();
      await app.build();
      const letter = await app.getRepository('letter').create({
        title: 'Hello',
        secret: 'top-secret',
      });
      await app.getRepository('file').create({
        name: 'file.txt',
        referenceId: letter.id,
        referenceType: 'letter',
        targetId: letter.id,
        targetModel: 'letter',
      });
      const filter = encodeURIComponent(
        JSON.stringify({include: ['reference', 'target']}),
      );
      await withServer(app, async base => {
        const response = await fetch(`${base}/files?filter=${filter}`);
        expect(response.status).to.equal(200);
        const body = await response.json();
        expect(body).to.have.length(1);
        expect(body[0].reference).to.eql({id: 1, title: 'Hello'});
        expect(body[0].target).to.eql({id: 1, title: 'Hello'});
      });
    });
  });

  describe('OpenAPI and projections', function () {
    it('should build model projections with hidden/readOnly exclusions', async function () {
      const app = new Application({openApi: true});
      app.defineDatasource({name: 'db', adapter: 'memory'});
      app.defineModel({
        name: 'user',
        datasource: 'db',
        properties: {
          name: {type: DataType.STRING, required: true},
          email: {type: DataType.STRING, required: true},
          password: {type: DataType.STRING, required: true},
          createdAt: {type: DataType.STRING, default: () => 'now'},
        },
        hidden: ['password'],
        readOnly: ['createdAt'],
      });
      await app.build();
      const builder = app.getService(OADocumentBuilder);
      const schemas = builder.getDocumentObjectRef().components.schemas;
      expect(schemas.user.properties).to.have.all.keys(
        'id',
        'name',
        'email',
        'createdAt',
      );
      expect(schemas.user.required).to.eql(['name', 'email']);
      expect(schemas.user.properties.createdAt.default).to.equal('now');
      expect(schemas.user.properties.createdAt.examples).to.eql(['now']);
      expect(schemas.user.properties.id.examples).to.eql([0]);

      expect(schemas.userInput.properties).to.have.all.keys('name', 'email');
      expect(schemas.userInput.required).to.eql(['name', 'email']);
      expect(schemas.userPartialInput.properties).to.have.all.keys(
        'name',
        'email',
      );
      expect(schemas.userPartialInput).to.not.have.property('required');
      expect(builder.getDocumentObjectRef().paths).to.eql({});
    });

    it('should build projections for a data-only model without a resource', async function () {
      const app = new Application({openApi: true});
      app.defineModel({
        name: 'city',
        properties: {
          code: {type: DataType.STRING, primaryKey: true},
          name: {type: DataType.STRING, required: true},
        },
      });
      await app.build();
      const builder = app.getService(OADocumentBuilder);
      const document = builder.getDocumentObjectRef();
      const schemas = document.components.schemas;
      expect(schemas.city.properties).to.have.all.keys('code', 'name');
      expect(schemas.cityInput.properties).to.have.all.keys('name');
      expect(schemas.cityPartialInput.properties).to.have.all.keys('name');
      expect(document.paths).to.eql({});
    });

    it('should snapshot hidden/readOnly arrays after defineModel', async function () {
      const app = new Application({openApi: true});
      app.defineDatasource({name: 'db', adapter: 'memory'});
      const hidden = ['password'];
      const modelDef = {
        name: 'user',
        datasource: 'db',
        properties: {
          name: DataType.STRING,
          password: DataType.STRING,
        },
        hidden,
      };
      app.defineModel(modelDef);
      hidden.push('name');
      await app.build();
      const builder = app.getService(OADocumentBuilder);
      const schema = builder.getDocumentObjectRef().components.schemas.user;
      expect(schema.properties).to.have.property('name');
      expect(schema.properties).to.not.have.property('password');
    });

    it('should expose filter as a JSON media type query parameter', async function () {
      const app = createBasicUserApp({openApi: true});
      await app.build();
      const builder = app.getService(OADocumentBuilder);
      const document = builder.getDocumentObjectRef();
      const findOp = document.paths['/users'].get;
      const filterParam = findOp.parameters.find(p => p.name === 'filter');
      expect(filterParam).to.not.have.property('schema');
      expect(filterParam.content).to.have.property('application/json');
      const filterSchema = filterParam.content['application/json'].schema;
      expect(filterSchema).to.have.property(
        '$ref',
        '#/components/schemas/filterClauseInput',
      );
      const filterClauseSchema = document.components.schemas.filterClauseInput;
      expect(filterClauseSchema.type).to.equal('object');
      expect(filterClauseSchema.properties).to.have.all.keys(
        'where',
        'include',
        'fields',
        'order',
        'limit',
        'skip',
      );
      expect(filterClauseSchema.properties.where).to.have.property(
        'type',
        'object',
      );
      expect(filterClauseSchema.properties.include.anyOf).to.eql([
        {type: 'string'},
        {
          type: 'array',
          items: {type: 'string'},
        },
        {type: 'object'},
        {
          type: 'array',
          items: {type: 'object'},
        },
      ]);
      expect(filterClauseSchema.properties.fields.anyOf).to.eql([
        {type: 'string'},
        {
          type: 'array',
          items: {type: 'string'},
        },
      ]);
      expect(filterClauseSchema.properties.order.anyOf).to.eql([
        {type: 'string'},
        {
          type: 'array',
          items: {type: 'string'},
        },
      ]);
      expect(filterClauseSchema.properties.limit).to.have.property(
        'type',
        'number',
      );
      expect(filterClauseSchema.properties.skip).to.have.property(
        'type',
        'number',
      );

      const createOp = document.paths['/users'].post;
      expect(createOp.requestBody).to.eql({
        required: true,
        content: {
          'application/json': {
            schema: {$ref: '#/components/schemas/userInput'},
          },
        },
      });
      expect(createOp.responses['201']).to.eql({
        description: 'Created',
        content: {
          'application/json': {
            schema: {$ref: '#/components/schemas/user'},
          },
        },
      });
      const findByIdOp = document.paths['/users/{id}'].get;
      const idParam = findByIdOp.parameters.find(p => p.name === 'id');
      expect(idParam).to.have.property('schema');
      expect(idParam.schema).to.eql({type: 'number', examples: [0]});
      expect(findByIdOp.responses).to.have.all.keys('200');
    });

    it('should document count with where and object response', async function () {
      const app = createBasicUserApp({openApi: true});
      await app.build();
      const builder = app.getService(OADocumentBuilder);
      const document = builder.getDocumentObjectRef();
      const countOp = document.paths['/users/count'].get;
      expect(countOp.parameters).to.have.length(1);
      const whereParam = countOp.parameters[0];
      expect(whereParam).to.have.property('name', 'where');
      expect(whereParam).to.have.property('in', 'query');
      expect(whereParam).to.not.have.property('schema');
      expect(whereParam.content).to.have.property('application/json');
      expect(whereParam.content['application/json'].schema).to.have.property(
        '$ref',
        '#/components/schemas/whereClauseInput',
      );
      expect(document.components.schemas.whereClauseInput).to.have.property(
        'type',
        'object',
      );
      expect(countOp.responses).to.have.all.keys('200');
      const responseSchema =
        countOp.responses['200'].content['application/json'].schema;
      expect(responseSchema).to.have.property('type', 'object');
      expect(responseSchema.required).to.include('count');
      expect(responseSchema.properties.count).to.have.property(
        'type',
        'integer',
      );
    });

    it('should reference the model input projections in built-in operations', async function () {
      const app = new Application({openApi: true});
      app.defineDatasource({name: 'db', adapter: 'memory'});
      app.defineModel({
        name: 'city',
        datasource: 'db',
        properties: {name: {type: DataType.STRING, required: true}},
      });
      app.defineResource({model: 'city'});
      await app.build();
      const builder = app.getService(OADocumentBuilder);
      const document = builder.getDocumentObjectRef();
      expect(
        document.paths['/cities'].post.requestBody.content['application/json']
          .schema,
      ).to.eql({$ref: '#/components/schemas/cityInput'});
      expect(
        document.paths['/cities/{id}'].patch.requestBody.content[
          'application/json'
        ].schema,
      ).to.eql({$ref: '#/components/schemas/cityPartialInput'});

      await withServer(app, async base => {
        const response = await fetch(`${base}/cities`, {
          method: 'POST',
          headers: {'content-type': 'application/json'},
          body: JSON.stringify({name: 'Moscow'}),
        });
        expect(response.status).to.equal(201);
      });
    });

    it('should preserve model $refs and compute examples for nested models', async function () {
      const app = new Application({openApi: true});
      app.defineDatasource({name: 'db', adapter: 'memory'});
      app.defineModel({
        name: 'city',
        datasource: 'db',
        properties: {name: DataType.STRING},
      });
      app.defineModel({
        name: 'user',
        datasource: 'db',
        properties: {
          name: DataType.STRING,
          city: {type: DataType.OBJECT, model: 'city'},
        },
      });
      await app.build();
      const builder = app.getService(OADocumentBuilder);
      const schemas = builder.getDocumentObjectRef().components.schemas;
      expect(schemas.user.properties.city).to.have.property(
        '$ref',
        '#/components/schemas/city',
      );
      expect(schemas.user.properties.city.examples).to.eql([{id: 0, name: ''}]);
      expect(schemas.userInput.properties.city).to.have.property(
        '$ref',
        '#/components/schemas/cityInput',
      );
      expect(schemas.userInput.properties.city.examples).to.eql([{name: ''}]);
    });
  });

  describe('OpenAPI document route', function () {
    it('should not create the document route when openApi is disabled', async function () {
      const app = createBasicUserApp();
      await app.build();
      expect(app.hasService(TrieRouterOpenApi)).to.be.false;
      expect(app.hasService(OADocumentBuilder)).to.be.false;
      await withServer(app, async base => {
        const response = await fetch(`${base}/openapi.json`);
        expect(response.status).to.equal(404);
      });
    });

    it('should serve the document at /openapi.json without basePath', async function () {
      const app = createBasicUserApp({basePath: '/api', openApi: true});
      await app.build();
      await withServer(app, async base => {
        let response = await fetch(`${base}/openapi.json`);
        expect(response.status).to.equal(200);
        const document = await response.json();
        expect(document.info).to.eql({
          title: 'API Documentation',
          version: '0.0.1',
        });
        expect(document.paths).to.have.property('/api/users');
        expect(document.paths).to.not.have.property('/openapi.json');

        response = await fetch(`${base}/api/openapi.json`);
        expect(response.status).to.equal(404);
      });
    });

    it('should use a custom document path and info', async function () {
      const app = createBasicUserApp({
        basePath: '/api',
        openApi: {
          path: '/docs.json',
          info: {title: 'My API', version: '1.0.0'},
        },
      });
      await app.build();
      await withServer(app, async base => {
        const response = await fetch(`${base}/docs.json`);
        expect(response.status).to.equal(200);
        const document = await response.json();
        expect(document.info).to.eql({
          title: 'My API',
          version: '1.0.0',
        });
        expect(document.paths).to.have.property('/api/users');
        expect(document.paths).to.not.have.property('/docs.json');
        expect(document.paths).to.not.have.property('/api/docs.json');
      });
    });

    it('should merge custom OpenAPI fields into the document', async function () {
      const app = createBasicUserApp({
        basePath: '/api',
        openApi: {
          path: '/docs.json',
          info: {title: 'My API', version: '1.0.0'},
          components: {
            securitySchemes: {
              bearerAuth: {
                type: 'http',
                scheme: 'bearer',
              },
            },
          },
          security: [{bearerAuth: []}],
          servers: [{url: '/api'}],
        },
      });
      await app.build();
      await withServer(app, async base => {
        const response = await fetch(`${base}/docs.json`);
        expect(response.status).to.equal(200);
        const document = await response.json();
        expect(document.info).to.eql({
          title: 'My API',
          version: '1.0.0',
        });
        expect(document.components.securitySchemes.bearerAuth).to.eql({
          type: 'http',
          scheme: 'bearer',
        });
        expect(document.components.schemas).to.have.property('user');
        expect(document.security).to.eql([{bearerAuth: []}]);
        expect(document.servers).to.eql([{url: '/api'}]);
        expect(document).to.not.have.property('path');
        expect(document.paths).to.have.property('/api/users');
      });
    });
  });

  describe('openApi declaration option', function () {
    /**
     * Получить OpenAPI-документ приложения.
     *
     * @param {Application} app
     * @returns {Promise<object>}
     */
    async function fetchDocument(app) {
      await app.build();
      let document;
      await withServer(app, async base => {
        const response = await fetch(`${base}/openapi.json`);
        expect(response.status).to.equal(200);
        document = await response.json();
      });
      return document;
    }

    it('should document a route with openApi: true', async function () {
      const app = createBasicUserApp({openApi: true});
      app.defineRoute({
        method: 'POST',
        path: '/files/:id/content',
        params: {id: {type: DataType.NUMBER, required: true}},
        body: {file: {type: DataType.STRING, required: true}},
        openApi: true,
        handler: () => ({ok: true}),
      });
      const document = await fetchDocument(app);
      expect(document.paths).to.have.property('/files/{id}/content');
      const operation = document.paths['/files/{id}/content'].post;
      expect(operation.summary).to.equal('POST /files/:id/content');
      expect(operation.responses).to.eql({200: {description: 'OK'}});
      expect(operation).to.not.have.property('tags');
      expect(operation.parameters).to.eql([
        {
          name: 'id',
          in: 'path',
          required: true,
          schema: {type: 'number', examples: [0]},
        },
      ]);
      expect(operation.requestBody).to.have.property('required', true);
      const bodySchema =
        operation.requestBody.content['application/json'].schema;
      expect(bodySchema.properties).to.have.property('file');
      expect(bodySchema.required).to.eql(['file']);
    });

    it('should merge user fields over a generated route operation', async function () {
      const app = createBasicUserApp({openApi: true});
      app.defineRoute({
        method: 'POST',
        path: '/files/:id/content',
        params: {id: {type: DataType.NUMBER, required: true}},
        openApi: {
          summary: 'Загрузка содержимого файла',
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  properties: {file: {type: 'string', format: 'binary'}},
                  required: ['file'],
                },
              },
            },
          },
        },
        handler: () => ({ok: true}),
      });
      const document = await fetchDocument(app);
      const operation = document.paths['/files/{id}/content'].post;
      expect(operation.summary).to.equal('Загрузка содержимого файла');
      expect(operation.responses).to.eql({200: {description: 'OK'}});
      expect(operation.parameters).to.eql([
        {
          name: 'id',
          in: 'path',
          required: true,
          schema: {type: 'number', examples: [0]},
        },
      ]);
      expect(operation.requestBody.content).to.eql({
        'multipart/form-data': {
          schema: {
            type: 'object',
            properties: {file: {type: 'string', format: 'binary'}},
            required: ['file'],
          },
        },
      });
    });

    it('should not document a route without openApi or with openApi: false', async function () {
      const app = createBasicUserApp({openApi: true});
      app.defineRoute({
        method: 'GET',
        path: '/ping',
        handler: () => 'pong',
      });
      app.defineRoute({
        method: 'GET',
        path: '/health',
        openApi: false,
        handler: () => 'ok',
      });
      const document = await fetchDocument(app);
      expect(document.paths).to.not.have.property('/ping');
      expect(document.paths).to.not.have.property('/health');
    });

    it('should merge user fields over a generated resource operation', async function () {
      const app = createBasicUserApp(
        {basePath: '/api', openApi: true},
        {
          model: 'user',
          operations: {
            uploadAvatar: {
              method: 'POST',
              path: '/:id/avatar',
              params: {id: {type: DataType.NUMBER, required: true}},
              openApi: {
                summary: 'Загрузка аватара',
                requestBody: {
                  required: true,
                  content: {
                    'multipart/form-data': {
                      schema: {
                        type: 'object',
                        properties: {file: {type: 'string', format: 'binary'}},
                        required: ['file'],
                      },
                    },
                  },
                },
              },
              handler: () => ({ok: true}),
            },
          },
        },
      );
      const document = await fetchDocument(app);
      const operation = document.paths['/api/users/{id}/avatar'].post;
      expect(operation.tags).to.eql(['user']);
      expect(operation.summary).to.equal('Загрузка аватара');
      expect(operation.responses).to.eql({200: {description: 'OK'}});
      expect(operation.parameters).to.eql([
        {
          name: 'id',
          in: 'path',
          required: true,
          schema: {type: 'number', examples: [0]},
        },
      ]);
      expect(operation.requestBody.content).to.eql({
        'multipart/form-data': {
          schema: {
            type: 'object',
            properties: {file: {type: 'string', format: 'binary'}},
            required: ['file'],
          },
        },
      });
    });

    it('should exclude a resource operation with openApi: false', async function () {
      const app = createBasicUserApp(
        {basePath: '/api', openApi: true},
        {
          model: 'user',
          operations: {
            ping: {
              method: 'GET',
              path: '/ping',
              openApi: false,
              handler: () => ({pong: true}),
            },
          },
        },
      );
      const document = await fetchDocument(app);
      expect(document.paths).to.not.have.property('/api/users/ping');
      await withServer(app, async base => {
        const response = await fetch(`${base}/api/users/ping`);
        expect(response.status).to.equal(200);
        expect(await response.json()).to.eql({pong: true});
      });
    });

    it('should apply the openApi option of an operation override', async function () {
      const app = createBasicUserApp(
        {basePath: '/api', openApi: true},
        {
          model: 'user',
          overrides: {
            create: {
              openApi: {
                summary: 'Создать пользователя',
                description: 'Создает пользователя и возвращает его.',
              },
            },
          },
        },
      );
      const document = await fetchDocument(app);
      const operation = document.paths['/api/users'].post;
      expect(operation.summary).to.equal('Создать пользователя');
      expect(operation.description).to.equal(
        'Создает пользователя и возвращает его.',
      );
      expect(operation.tags).to.eql(['user']);
      expect(operation.responses).to.have.property('201');
      expect(operation.requestBody.content).to.have.property(
        'application/json',
      );
    });

    it('should treat openApi: true of an operation as the default description', async function () {
      const plainApp = createBasicUserApp({basePath: '/api', openApi: true});
      const explicitApp = createBasicUserApp(
        {basePath: '/api', openApi: true},
        {model: 'user', overrides: {create: {openApi: true}}},
      );
      const plainDocument = await fetchDocument(plainApp);
      const explicitDocument = await fetchDocument(explicitApp);
      expect(explicitDocument.paths).to.eql(plainDocument.paths);
    });

    it('should reject an invalid openApi option', function () {
      const app = createBasicUserApp();
      const route = {method: 'GET', path: '/ping', handler: () => 'pong'};
      ['yes', 10, []].forEach(openApi => {
        expect(() => app.defineRoute({...route, openApi})).to.throw(
          InvalidArgumentError,
          /openApi/,
        );
        expect(() =>
          createBasicUserApp(
            {},
            {model: 'user', operations: {ping: {...route, openApi}}},
          ),
        ).to.throw(InvalidArgumentError, /openApi/);
        expect(() =>
          createBasicUserApp(
            {},
            {model: 'user', overrides: {create: {openApi}}},
          ),
        ).to.throw(InvalidArgumentError, /openApi/);
      });
    });

    it('should validate user OpenAPI fields on build', async function () {
      const app = createBasicUserApp(
        {basePath: '/api', openApi: true},
        {
          model: 'user',
          overrides: {create: {openApi: {responses: 10}}},
        },
      );
      let error;
      try {
        await app.build();
      } catch (caught) {
        error = caught;
      }
      expect(error).to.be.instanceOf(Error);
      expect(error.constructor.name).to.equal(
        'OADocumentObjectValidationError',
      );
      expect(error.message).to.include('#/paths/~1api~1users/post/responses');
    });

    it('should ignore the openApi option when the document is disabled', async function () {
      const app = createBasicUserApp(
        {},
        {
          model: 'user',
          operations: {
            ping: {
              method: 'GET',
              path: '/ping',
              openApi: {summary: 'Ping'},
              handler: () => ({pong: true}),
            },
          },
        },
      );
      app.defineRoute({
        method: 'GET',
        path: '/docs',
        openApi: {summary: 'Docs'},
        handler: () => 'ok',
      });
      await app.build();
      expect(app.hasService(OADocumentBuilder)).to.be.false;
      await withServer(app, async base => {
        const response = await fetch(`${base}/users/ping`);
        expect(response.status).to.equal(200);
        expect(await response.json()).to.eql({pong: true});
        const docs = await fetch(`${base}/docs`);
        expect(docs.status).to.equal(200);
      });
    });
  });

  describe('hooks and custom operations', function () {
    it('should run global preHandler and postHandler on all routes', async function () {
      const calls = [];
      const app = new Application({
        preHandler: () => {
          calls.push('pre');
        },
        postHandler: (ctx, data) => {
          calls.push('post');
          return {...data, hooked: true};
        },
      });
      app.defineResource({
        path: '/health',
        operations: {
          check: {
            method: 'GET',
            path: '/',
            handler: () => {
              calls.push('handler');
              return {ok: true};
            },
          },
        },
      });
      await app.build();
      await withServer(app, async base => {
        const response = await fetch(`${base}/health`);
        expect(response.status).to.equal(200);
        expect(await response.json()).to.eql({ok: true, hooked: true});
      });
      expect(calls).to.eql(['pre', 'handler', 'post']);
    });

    it('should add router hooks via addHook', async function () {
      const calls = [];
      const app = new Application();
      app.defineRoute({
        method: 'GET',
        path: '/ping',
        handler: () => {
          calls.push('handler');
          return 'pong';
        },
      });
      const result = app.addHook(RouterHookType.PRE_HANDLER, ctx => {
        calls.push('pre');
        ctx.state.flag = true;
      });
      expect(result).to.equal(app);
      app.addHook(RouterHookType.POST_HANDLER, (ctx, data) => {
        calls.push('post');
        return `${data}:${ctx.state.flag}`;
      });
      await app.build();
      await withServer(app, async base => {
        const response = await fetch(`${base}/ping`);
        expect(response.status).to.equal(200);
        expect(await response.text()).to.equal('pong:true');
      });
      expect(calls).to.eql(['pre', 'handler', 'post']);
      expect(() => app.addHook('unknown', () => {})).to.throw(
        'Hook type "unknown" is not supported.',
      );
    });

    it('should support local hooks and status of a custom operation', async function () {
      const calls = [];
      const app = new Application();
      app.defineResource({
        path: '/health',
        operations: {
          check: {
            method: 'GET',
            path: '/check',
            status: 202,
            preHandler: [
              () => {
                calls.push('pre');
              },
            ],
            postHandler: [
              () => {
                calls.push('post');
              },
            ],
            handler: () => {
              calls.push('handler');
              return {ok: true};
            },
          },
        },
      });
      await app.build();
      await withServer(app, async base => {
        const response = await fetch(`${base}/health/check`);
        expect(response.status).to.equal(202);
        expect(await response.json()).to.eql({ok: true});
      });
      expect(calls).to.eql(['pre', 'handler', 'post']);
    });

    it('should replace a built-in operation by name and allow calling operations.create', async function () {
      const app = createBasicUserApp(
        {},
        {
          model: 'user',
          operations: {
            create: {
              method: 'POST',
              path: '/register',
              status: 201,
              body: 'user',
              returns: 'user',
              handler: async ctx => {
                const user = await operations.create(ctx);
                return {...user, registered: true};
              },
            },
          },
        },
      );
      await app.build();
      await withServer(app, async base => {
        let response = await fetch(`${base}/users/register`, {
          method: 'POST',
          headers: {'content-type': 'application/json'},
          body: JSON.stringify({name: 'Alice'}),
        });
        expect(response.status).to.equal(201);
        expect(await response.json()).to.eql({
          id: 1,
          name: 'Alice',
          registered: true,
        });

        response = await fetch(`${base}/users`, {method: 'POST'});
        expect(response.status).to.equal(404);
      });
    });

    it('should override only the handler of a built-in operation', async function () {
      const app = createBasicUserApp(
        {},
        {
          model: 'user',
          expose: ['create'],
          overrides: {
            create: {
              handler: async ctx => {
                ctx.body = {...ctx.body, email: 'override@example.com'};
                return operations.create(ctx);
              },
            },
          },
        },
      );
      await app.build();
      await withServer(app, async base => {
        let response = await fetch(`${base}/users`, {
          method: 'POST',
          headers: {'content-type': 'application/json'},
          body: JSON.stringify({name: 'Alice'}),
        });
        expect(response.status).to.equal(201);
        expect(await response.json()).to.eql({
          id: 1,
          name: 'Alice',
          email: 'override@example.com',
        });

        response = await fetch(`${base}/users`, {
          method: 'POST',
          headers: {'content-type': 'application/json'},
          body: JSON.stringify({}),
        });
        expect(response.status).to.equal(400);
      });
    });

    it('should override path, method, status, hooks and handler of an operation', async function () {
      const calls = [];
      const app = new Application();
      app.defineResource({
        path: '/health',
        operations: {
          check: {
            method: 'GET',
            path: '/check',
            handler: () => ({source: 'base'}),
          },
        },
        overrides: {
          check: {
            method: 'POST',
            path: '/run',
            status: 202,
            preHandler: () => {
              calls.push('pre');
            },
            postHandler: () => {
              calls.push('post');
            },
            handler: () => {
              calls.push('handler');
              return {source: 'override'};
            },
          },
        },
      });
      await app.build();
      await withServer(app, async base => {
        let response = await fetch(`${base}/health/check`);
        expect(response.status).to.equal(404);
        response = await fetch(`${base}/health/run`, {method: 'POST'});
        expect(response.status).to.equal(202);
        expect(await response.json()).to.eql({source: 'override'});
      });
      expect(calls).to.eql(['pre', 'handler', 'post']);
    });

    it('should run resource hooks around operation hooks and global hooks', async function () {
      const calls = [];
      const app = createBasicUserApp(
        {
          preHandler: () => {
            calls.push('global-pre');
          },
          postHandler: (ctx, data) => {
            calls.push('global-post');
            return data;
          },
        },
        {
          model: 'user',
          expose: ['find'],
          preHandler: () => {
            calls.push('resource-pre');
          },
          postHandler: () => {
            calls.push('resource-post');
          },
          overrides: {
            find: {
              preHandler: [
                () => {
                  calls.push('operation-pre');
                },
              ],
              postHandler: [
                () => {
                  calls.push('operation-post');
                },
              ],
            },
          },
        },
      );
      await app.build();
      await withServer(app, async base => {
        const response = await fetch(`${base}/users`);
        expect(response.status).to.equal(200);
        expect(await response.json()).to.eql([]);
      });
      expect(calls).to.eql([
        'global-pre',
        'resource-pre',
        'operation-pre',
        'operation-post',
        'resource-post',
        'global-post',
      ]);
    });

    it('should validate the merged override declaration at build time', async function () {
      const app = createBasicUserApp(
        {},
        {
          model: 'user',
          expose: ['create'],
          overrides: {create: {status: 204}},
        },
      );
      await expect(app.build()).to.be.rejectedWith(InvalidArgumentError);
    });

    it('should apply basePath to a model-less resource', async function () {
      const app = new Application({basePath: '/api'});
      app.defineResource({
        path: '/health',
        operations: {
          check: {
            method: 'GET',
            path: '/',
            handler: () => ({ok: true}),
          },
        },
      });
      await app.build();
      await withServer(app, async base => {
        const response = await fetch(`${base}/api/health`);
        expect(response.status).to.equal(200);
        expect(await response.json()).to.eql({ok: true});
      });
    });
  });

  describe('autoload', function () {
    it('should load boot, datasources, models, resources and routes with arguments', async function () {
      const root = await fs.mkdtemp(
        path.join(os.tmpdir(), 'js-backend-autoload-'),
      );
      try {
        await fs.mkdir(path.join(root, 'boot'));
        await fs.writeFile(
          path.join(root, 'boot', 'main.js'),
          "import assert from 'node:assert/strict';\n" +
            'export default async (...args) => {\n' +
            '  assert.equal(args.length, 1);\n' +
            '  const app = args[0];\n' +
            "  assert.equal(typeof app.defineDatasource, 'function');\n" +
            "  assert.equal(typeof app.defineModel, 'function');\n" +
            "  assert.equal(typeof app.defineResource, 'function');\n" +
            "  assert.equal(typeof app.defineRoute, 'function');\n" +
            "  assert.equal(typeof app.getRepository, 'function');\n" +
            '  await Promise.resolve();\n' +
            '};\n',
        );
        await fs.mkdir(path.join(root, 'datasources'));
        await fs.mkdir(path.join(root, 'models'));
        await fs.mkdir(path.join(root, 'resources'));
        await fs.mkdir(path.join(root, 'routes'));
        await fs.writeFile(
          path.join(root, 'datasources', 'db.js'),
          "import assert from 'node:assert/strict';\n" +
            'export default (...args) => {\n' +
            '  assert.equal(args.length, 1);\n' +
            '  const app = args[0];\n' +
            "  assert.equal(typeof app.defineModel, 'function');\n" +
            "  assert.equal(typeof app.defineDatasource, 'function');\n" +
            "  assert.equal(typeof app.defineRoute, 'function');\n" +
            "  app.defineDatasource({name: 'db', adapter: 'memory'});\n" +
            '};\n',
        );
        await fs.writeFile(
          path.join(root, 'models', 'user.js'),
          "import assert from 'node:assert/strict';\n" +
            'export default (...args) => {\n' +
            '  assert.equal(args.length, 1);\n' +
            '  const app = args[0];\n' +
            "  assert.equal(typeof app.defineModel, 'function');\n" +
            '  app.defineModel({\n' +
            "    name: 'user',\n" +
            "    datasource: 'db',\n" +
            "    properties: {name: {type: 'string', required: true}},\n" +
            '  });\n' +
            '};\n',
        );
        await fs.writeFile(
          path.join(root, 'resources', 'user.js'),
          "import assert from 'node:assert/strict';\n" +
            'export default (...args) => {\n' +
            '  assert.equal(args.length, 1);\n' +
            '  const app = args[0];\n' +
            "  assert.equal(typeof app.defineResource, 'function');\n" +
            "  app.defineResource({model: 'user', expose: ['find', 'create']});\n" +
            '};\n',
        );
        await fs.writeFile(
          path.join(root, 'routes', 'main.js'),
          "import assert from 'node:assert/strict';\n" +
            'export default (...args) => {\n' +
            '  assert.equal(args.length, 1);\n' +
            '  const app = args[0];\n' +
            '  assert.equal(app.getRouter, undefined);\n' +
            '  assert.equal(app.setRepositoryCtor, undefined);\n' +
            "  assert.equal(typeof app.defineRoute, 'function');\n" +
            '  app.defineRoute({\n' +
            "    method: 'GET',\n" +
            "    path: '/',\n" +
            "    handler: () => 'Hello!',\n" +
            '  });\n' +
            '};\n',
        );
        const app = new Application({autoload: root});
        await app.build();
        await withServer(app, async base => {
          const response = await fetch(`${base}/users`, {
            method: 'POST',
            headers: {'content-type': 'application/json'},
            body: JSON.stringify({name: 'Alice'}),
          });
          expect(response.status).to.equal(201);
          expect(await response.json()).to.eql({id: 1, name: 'Alice'});

          const findResponse = await fetch(`${base}/users`);
          expect(findResponse.status).to.equal(200);
          expect(await findResponse.json()).to.have.length(1);

          const routeResponse = await fetch(`${base}/`);
          expect(routeResponse.status).to.equal(200);
          expect(await routeResponse.text()).to.equal('Hello!');
        });
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should load boot declarations from a module directory', async function () {
      const root = await fs.mkdtemp(
        path.join(os.tmpdir(), 'js-backend-autoload-'),
      );
      try {
        const moduleDir = path.join(root, 'modules', 'task');
        await fs.mkdir(moduleDir, {recursive: true});
        await fs.writeFile(
          path.join(moduleDir, 'task.boot.js'),
          'export default app => {\n' +
            '  globalThis.__jsBackendModuleBoot = typeof app.defineModel;\n' +
            '};\n',
        );
        const app = new Application({autoload: root});
        await app.build();
        expect(globalThis.__jsBackendModuleBoot).to.equal('function');
      } finally {
        delete globalThis.__jsBackendModuleBoot;
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should load datasource declarations from a module directory', async function () {
      const root = await fs.mkdtemp(
        path.join(os.tmpdir(), 'js-backend-autoload-'),
      );
      try {
        const moduleDir = path.join(root, 'modules', 'task');
        await fs.mkdir(moduleDir, {recursive: true});
        await fs.writeFile(
          path.join(moduleDir, 'task.datasource.js'),
          'export default app => {\n' +
            "  app.defineDatasource({name: 'db', adapter: 'memory'});\n" +
            '};\n',
        );
        const app = new Application({autoload: root});
        await app.build();
        const registry = app.getService(DefinitionRegistry);
        expect(registry.hasDatasource('db')).to.be.true;
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should load model declarations from a module directory', async function () {
      const root = await fs.mkdtemp(
        path.join(os.tmpdir(), 'js-backend-autoload-'),
      );
      try {
        const moduleDir = path.join(root, 'modules', 'task');
        await fs.mkdir(moduleDir, {recursive: true});
        await fs.writeFile(
          path.join(moduleDir, 'task.model.js'),
          'export default app => {\n' +
            "  app.defineModel({name: 'task', properties: {title: 'string'}});\n" +
            '};\n',
        );
        const app = new Application({autoload: root});
        await app.build();
        const registry = app.getService(DefinitionRegistry);
        expect(registry.hasModel('task')).to.be.true;
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should load resource declarations from a module directory', async function () {
      const root = await fs.mkdtemp(
        path.join(os.tmpdir(), 'js-backend-autoload-'),
      );
      try {
        const moduleDir = path.join(root, 'modules', 'ping');
        await fs.mkdir(moduleDir, {recursive: true});
        await fs.writeFile(
          path.join(moduleDir, 'ping.resource.js'),
          'export default app => {\n' +
            '  app.defineResource({\n' +
            "    path: '/ping',\n" +
            '    operations: {\n' +
            "      check: {method: 'GET', path: '/', handler: () => ({ok: true})},\n" +
            '    },\n' +
            '  });\n' +
            '};\n',
        );
        const app = new Application({autoload: root});
        await app.build();
        await withServer(app, async base => {
          const response = await fetch(`${base}/ping`);
          expect(response.status).to.equal(200);
          expect(await response.json()).to.eql({ok: true});
        });
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should load routes declarations from a module directory', async function () {
      const root = await fs.mkdtemp(
        path.join(os.tmpdir(), 'js-backend-autoload-'),
      );
      try {
        const moduleDir = path.join(root, 'modules', 'health');
        await fs.mkdir(moduleDir, {recursive: true});
        await fs.writeFile(
          path.join(moduleDir, 'health.routes.js'),
          'export default app => {\n' +
            '  app.defineRoute({\n' +
            "    method: 'GET',\n" +
            "    path: '/health',\n" +
            "    handler: () => 'ok',\n" +
            '  });\n' +
            '};\n',
        );
        const app = new Application({autoload: root});
        await app.build();
        await withServer(app, async base => {
          const response = await fetch(`${base}/health`);
          expect(response.status).to.equal(200);
          expect(await response.text()).to.equal('ok');
        });
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should ignore non-declaration files and subdirectories of a module', async function () {
      const root = await fs.mkdtemp(
        path.join(os.tmpdir(), 'js-backend-autoload-'),
      );
      try {
        const moduleDir = path.join(root, 'modules', 'task');
        await fs.mkdir(moduleDir, {recursive: true});
        await fs.writeFile(
          path.join(moduleDir, 'task.model.js'),
          'export default app => {\n' +
            "  app.defineModel({name: 'task', properties: {title: 'string'}});\n" +
            '};\n',
        );
        await fs.writeFile(
          path.join(moduleDir, 'task.helpers.js'),
          "throw new Error('task.helpers.js must not be imported');\n",
        );
        await fs.writeFile(
          path.join(moduleDir, 'task.js'),
          "throw new Error('task.js must not be imported');\n",
        );
        await fs.mkdir(path.join(moduleDir, 'helpers'));
        await fs.writeFile(
          path.join(moduleDir, 'helpers', 'util.js'),
          "throw new Error('helpers/util.js must not be imported');\n",
        );
        const app = new Application({autoload: root});
        await app.build();
        const registry = app.getService(DefinitionRegistry);
        expect(registry.hasModel('task')).to.be.true;
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });
    it('should execute an afterBuild hook registered from the boot directory', async function () {
      const root = await fs.mkdtemp(
        path.join(os.tmpdir(), 'js-backend-autoload-'),
      );
      try {
        await fs.mkdir(path.join(root, 'boot'));
        await fs.mkdir(path.join(root, 'datasources'));
        await fs.mkdir(path.join(root, 'models'));
        await fs.writeFile(
          path.join(root, 'boot', 'bootstrap-admin.js'),
          [
            'export default app => {',
            "  app.addHook('afterBuild', async app => {",
            "    const repository = app.getRepository('user');",
            "    await repository.create({name: 'Admin'});",
            '  });',
            '};',
          ].join('\n') + '\n',
        );
        await fs.writeFile(
          path.join(root, 'datasources', 'db.js'),
          'export default app => {\n' +
            "  app.defineDatasource({name: 'db', adapter: 'memory'});\n" +
            '};\n',
        );
        await fs.writeFile(
          path.join(root, 'models', 'user.js'),
          'export default app => {\n' +
            '  app.defineModel({\n' +
            "    name: 'user',\n" +
            "    datasource: 'db',\n" +
            "    properties: {name: {type: 'string', required: true}},\n" +
            '  });\n' +
            '};\n',
        );
        const app = new Application({autoload: root});
        await app.build();
        const users = await app.getRepository('user').find();
        expect(users).to.eql([{id: 1, name: 'Admin'}]);
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should expose service locator and addHook methods on the autoload facade', async function () {
      const root = await fs.mkdtemp(
        path.join(os.tmpdir(), 'js-backend-autoload-'),
      );
      try {
        await fs.mkdir(path.join(root, 'boot'));
        await fs.writeFile(
          path.join(root, 'boot', 'services.js'),
          [
            "import assert from 'node:assert/strict';",
            'class CustomService {}',
            'class RegisteredService {}',
            'export default app => {',
            "  assert.equal(typeof app.getService, 'function');",
            "  assert.equal(typeof app.getRegisteredService, 'function');",
            "  assert.equal(typeof app.hasService, 'function');",
            "  assert.equal(typeof app.addService, 'function');",
            "  assert.equal(typeof app.useService, 'function');",
            "  assert.equal(typeof app.setService, 'function');",
            "  assert.equal(typeof app.addHook, 'function');",
            '  app.addService(CustomService);',
            '  assert.equal(app.hasService(CustomService), true);',
            '  const registered = app.getRegisteredService(CustomService);',
            '  assert.equal(app.getService(CustomService), registered);',
            "  app.setService(CustomService, {kind: 'replacement'});",
            '  app.useService(RegisteredService);',
            '  assert.equal(app.hasService(RegisteredService), true);',
            "  app.addHook('preHandler', ctx => {",
            '    ctx.state.hooked = true;',
            '  });',
            '  app.defineRoute({',
            "    method: 'GET',",
            "    path: '/service',",
            '    handler: ctx => ({',
            '      kind: ctx.container.get(CustomService).kind,',
            '      hooked: ctx.state.hooked,',
            '    }),',
            '  });',
            '};',
          ].join('\n') + '\n',
        );
        const app = new Application({autoload: root});
        await app.build();
        await withServer(app, async base => {
          const response = await fetch(`${base}/service`);
          expect(response.status).to.equal(200);
          expect(await response.json()).to.eql({
            kind: 'replacement',
            hooked: true,
          });
        });
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should skip missing standard subdirs', async function () {
      const root = await fs.mkdtemp(
        path.join(os.tmpdir(), 'js-backend-autoload-'),
      );
      try {
        await fs.mkdir(path.join(root, 'models'));
        await fs.writeFile(
          path.join(root, 'models', 'city.js'),
          "export default app => { app.defineModel({name: 'city', properties: {name: 'string'}}); };\n",
        );
        const app = new Application({autoload: root, openApi: true});
        await app.build();
        const builder = app.getService(OADocumentBuilder);
        const document = builder.getDocumentObjectRef();
        expect(document.components.schemas).to.have.property('city');
        expect(document.paths).to.eql({});
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should load boot before declaration directories', async function () {
      const root = await fs.mkdtemp(
        path.join(os.tmpdir(), 'js-backend-autoload-'),
      );
      try {
        await fs.mkdir(path.join(root, 'boot'));
        await fs.mkdir(path.join(root, 'datasources'));
        await fs.writeFile(
          path.join(root, 'boot', 'main.js'),
          'export default async () => {\n' +
            "  globalThis.__jsBackendAutoloadOrder = ['boot:start'];\n" +
            '  await new Promise(resolve => setTimeout(resolve, 10));\n' +
            "  globalThis.__jsBackendAutoloadOrder.push('boot:end');\n" +
            '};\n',
        );
        await fs.writeFile(
          path.join(root, 'datasources', 'db.js'),
          'export default app => {\n' +
            "  globalThis.__jsBackendAutoloadOrder.push('datasources');\n" +
            "  app.defineDatasource({name: 'db', adapter: 'memory'});\n" +
            '};\n',
        );
        const app = new Application({autoload: root});
        await app.build();
        expect(globalThis.__jsBackendAutoloadOrder).to.eql([
          'boot:start',
          'boot:end',
          'datasources',
        ]);
      } finally {
        delete globalThis.__jsBackendAutoloadOrder;
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should load explicit directories in fixed order', async function () {
      const root = await fs.mkdtemp(
        path.join(os.tmpdir(), 'js-backend-autoload-'),
      );
      try {
        const bootDir = path.join(root, 'b');
        const modelsDir = path.join(root, 'm');
        const resourcesDir = path.join(root, 'r');
        const routesDir = path.join(root, 'rt');
        await fs.mkdir(bootDir);
        await fs.mkdir(modelsDir);
        await fs.mkdir(resourcesDir);
        await fs.mkdir(routesDir);
        await fs.writeFile(
          path.join(bootDir, 'setup.js'),
          "export default async app => { await Promise.resolve(); app.defineDatasource({name: 'db', adapter: 'memory'}); };\n",
        );
        await fs.writeFile(
          path.join(resourcesDir, 'user.js'),
          "export default app => { app.defineResource({model: 'user', expose: ['find']}); };\n",
        );
        await fs.writeFile(
          path.join(modelsDir, 'user.js'),
          "export default app => { app.defineModel({name: 'user', datasource: 'db'}); };\n",
        );
        await fs.writeFile(
          path.join(routesDir, 'main.js'),
          "export default app => { app.defineRoute({method: 'GET', path: '/', handler: () => 'OK'}); };\n",
        );
        const app = new Application({
          autoload: {
            boot: bootDir,
            models: modelsDir,
            resources: resourcesDir,
            routes: routesDir,
          },
        });
        await app.build();
        expect(app.hasService(OADocumentBuilder)).to.be.false;
        await withServer(app, async base => {
          const response = await fetch(`${base}/`);
          expect(response.status).to.equal(200);
          expect(await response.text()).to.equal('OK');
        });
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should load static routes from the routes directory', async function () {
      const root = await fs.mkdtemp(
        path.join(os.tmpdir(), 'js-backend-autoload-'),
      );
      try {
        await fs.mkdir(path.join(root, 'routes'));
        await fs.mkdir(path.join(root, 'public'));
        await fs.writeFile(
          path.join(root, 'public', 'index.html'),
          'static page',
        );
        await fs.writeFile(
          path.join(root, 'routes', 'docs.js'),
          [
            'export default app => {',
            '  app.defineStaticRoute({',
            "    urlPath: '/docs',",
            "    fsPath: 'public/index.html',",
            '  });',
            '};',
          ].join('\n') + '\n',
        );
        const app = new Application({autoload: root, staticBaseDir: root});
        await app.build();
        await withServer(app, async base => {
          const response = await fetch(`${base}/docs`);
          expect(response.status).to.equal(200);
          expect(await response.text()).to.equal('static page');
        });
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should reject a missing autoload root or explicit directory', async function () {
      const root = await fs.mkdtemp(
        path.join(os.tmpdir(), 'js-backend-autoload-'),
      );
      try {
        const missingRoot = new Application({
          autoload: path.join(root, 'missing-root'),
        });
        await expect(missingRoot.build()).to.be.rejectedWith(
          InvalidArgumentError,
        );
        const missingModels = new Application({
          autoload: {models: path.join(root, 'missing-models')},
        });
        await expect(missingModels.build()).to.be.rejectedWith(
          InvalidArgumentError,
        );
        const missingRoutes = new Application({
          autoload: {routes: path.join(root, 'missing-routes')},
        });
        await expect(missingRoutes.build()).to.be.rejectedWith(
          InvalidArgumentError,
        );
        const missingBoot = new Application({
          autoload: {boot: path.join(root, 'missing-boot')},
        });
        await expect(missingBoot.build()).to.be.rejectedWith(
          InvalidArgumentError,
        );
        const missingModules = new Application({
          autoload: {modules: path.join(root, 'missing-modules')},
        });
        await expect(missingModules.build()).to.be.rejectedWith(
          InvalidArgumentError,
        );
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should propagate autoload file errors and not mark build as completed', async function () {
      const root = await fs.mkdtemp(
        path.join(os.tmpdir(), 'js-backend-autoload-'),
      );
      try {
        await fs.mkdir(path.join(root, 'models'));
        await fs.writeFile(
          path.join(root, 'models', 'bad.js'),
          "export default () => { throw new Error('boom'); };\n",
        );
        const app = new Application({autoload: root});
        await expect(app.build()).to.be.rejectedWith('boom');
        await withServer(app, async base => {
          const response = await fetch(`${base}/`);
          expect(response.status).to.equal(500);
        });
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should propagate async boot errors and not mark build as completed', async function () {
      const root = await fs.mkdtemp(
        path.join(os.tmpdir(), 'js-backend-autoload-'),
      );
      try {
        await fs.mkdir(path.join(root, 'boot'));
        await fs.writeFile(
          path.join(root, 'boot', 'bad.js'),
          "export default async () => { await Promise.resolve(); throw new Error('boot boom'); };\n",
        );
        const app = new Application({autoload: root});
        await expect(app.build()).to.be.rejectedWith('boot boom');
        await withServer(app, async base => {
          const response = await fetch(`${base}/`);
          expect(response.status).to.equal(500);
        });
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });
  });

  describe('defineRoute', function () {
    it('should define a custom route and return the application', async function () {
      const app = new Application();
      const result = app.defineRoute({
        method: 'GET',
        path: '/ping',
        handler: () => 'pong',
      });
      expect(result).to.equal(app);
      await app.build();
      await withServer(app, async base => {
        const response = await fetch(`${base}/ping`);
        expect(response.status).to.equal(200);
        expect(await response.text()).to.equal('pong');
      });
    });

    it('should validate params, query and body', async function () {
      const app = new Application();
      app.defineRoute({
        method: 'POST',
        path: '/items/:id',
        params: {id: {type: DataType.NUMBER}},
        query: {dryRun: DataType.BOOLEAN},
        body: {
          name: {type: DataType.STRING, required: true},
          count: DataType.NUMBER,
        },
        handler: ctx => ({
          id: ctx.params.id,
          query: ctx.query,
          body: ctx.body,
        }),
      });
      await app.build();
      await withServer(app, async base => {
        const send = (url, body) =>
          fetch(`${base}${url}`, {
            method: 'POST',
            headers: {'content-type': 'application/json'},
            body: JSON.stringify(body),
          });
        let response = await send('/items/42?dryRun=true', {
          name: 'Pen',
          count: 2,
        });
        expect(response.status).to.equal(200);
        expect(await response.json()).to.eql({
          id: 42,
          query: {dryRun: true},
          body: {name: 'Pen', count: 2},
        });
        response = await send('/items/abc?dryRun=true', {name: 'Pen'});
        expect(response.status).to.equal(400);
        response = await send('/items/42?dryRun=maybe', {name: 'Pen'});
        expect(response.status).to.equal(400);
        response = await send('/items/42', {count: 2});
        expect(response.status).to.equal(400);
      });
    });

    it('should resolve model references and remove readOnly fields', async function () {
      const app = new Application();
      app.defineDatasource({name: 'db', adapter: 'memory'});
      app.defineModel({
        name: 'city',
        datasource: 'db',
        properties: {
          name: DataType.STRING,
          secret: DataType.STRING,
          createdAt: DataType.STRING,
        },
        hidden: ['secret'],
        readOnly: ['createdAt'],
      });
      app.defineModel({
        name: 'user',
        datasource: 'db',
        properties: {
          name: {type: DataType.STRING, required: true},
          createdAt: {type: DataType.STRING, default: () => 'now'},
          city: {type: DataType.OBJECT, model: 'city'},
        },
        readOnly: ['createdAt'],
      });
      app.defineRoute({
        method: 'POST',
        path: '/users/check',
        query: {city: {type: DataType.OBJECT, model: 'city'}},
        body: 'userPartial',
        handler: ctx => ({body: ctx.body, query: ctx.query}),
      });
      app.defineRoute({
        method: 'POST',
        path: '/users/full',
        body: 'user',
        handler: ctx => ({body: ctx.body}),
      });
      await app.build();
      await withServer(app, async base => {
        const query = new URLSearchParams({
          city: JSON.stringify({
            name: 'Paris',
            secret: 'query-secret',
            createdAt: 'now',
          }),
        });
        const response = await fetch(
          `${base}/users/check?${query.toString()}`,
          {
            method: 'POST',
            headers: {'content-type': 'application/json'},
            body: JSON.stringify({
              name: 'Alice',
              createdAt: 'now',
              city: {
                name: 'Paris',
                secret: 'body-secret',
                createdAt: 'now',
              },
            }),
          },
        );
        expect(response.status).to.equal(200);
        expect(await response.json()).to.eql({
          body: {
            name: 'Alice',
            city: {name: 'Paris', secret: 'body-secret'},
          },
          query: {city: {name: 'Paris', secret: 'query-secret'}},
        });

        const fullResponse = await fetch(`${base}/users/full`, {
          method: 'POST',
          headers: {'content-type': 'application/json'},
          body: JSON.stringify({name: 'Bob', createdAt: 'now'}),
        });
        expect(fullResponse.status).to.equal(200);
        expect(await fullResponse.json()).to.eql({body: {name: 'Bob'}});
      });
    });

    it('should reject unknown model references at build time', async function () {
      const app = new Application();
      app.defineRoute({
        method: 'POST',
        path: '/users',
        body: 'unknown',
        handler: () => ({}),
      });
      await expect(app.build()).to.be.rejectedWith(InvalidArgumentError);
    });

    it('should validate the route definition', function () {
      const app = new Application();
      const valid = {
        method: 'GET',
        path: '/items/:id',
        params: {id: DataType.NUMBER},
        handler: () => 'ok',
      };
      expect(() => app.defineRoute(null)).to.throw(InvalidArgumentError);
      expect(() => app.defineRoute([])).to.throw(InvalidArgumentError);
      expect(() => app.defineRoute('route')).to.throw(InvalidArgumentError);
      expect(() => app.defineRoute({...valid, method: 10})).to.throw(
        InvalidArgumentError,
      );
      expect(() => app.defineRoute({...valid, method: 'FETCH'})).to.throw(
        InvalidArgumentError,
      );
      expect(() => app.defineRoute({...valid, path: undefined})).to.throw(
        InvalidArgumentError,
      );
      expect(() => app.defineRoute({...valid, path: 'items'})).to.throw(
        InvalidArgumentError,
      );
      expect(() => app.defineRoute({...valid, handler: 'handler'})).to.throw(
        InvalidArgumentError,
      );
      expect(() => app.defineRoute({...valid, preHandler: 'hook'})).to.throw(
        InvalidArgumentError,
      );
      expect(() =>
        app.defineRoute({...valid, postHandler: [() => {}, 'hook']}),
      ).to.throw(InvalidArgumentError);
      expect(() => app.defineRoute({...valid, params: 10})).to.throw(
        InvalidArgumentError,
      );
      expect(() => app.defineRoute({...valid, query: []})).to.throw(
        InvalidArgumentError,
      );
      expect(() =>
        app.defineRoute({
          ...valid,
          params: {id: {type: DataType.OBJECT, model: 'city'}},
        }),
      ).to.throw(InvalidArgumentError);
      expect(() =>
        app.defineRoute({
          ...valid,
          body: {id: {type: DataType.NUMBER, primaryKey: true}},
        }),
      ).to.throw(InvalidArgumentError);
      expect(() => app.defineRoute({...valid, body: []})).to.throw(
        InvalidArgumentError,
      );
      expect(() => app.defineRoute({...valid, body: ''})).to.throw(
        InvalidArgumentError,
      );
      expect(() =>
        app.defineRoute({...valid, path: '/items/:id', params: {}}),
      ).to.throw(InvalidArgumentError);
    });

    it('should reject unsupported route options', function () {
      const app = new Application();
      const baseRoute = {
        method: 'GET',
        path: '/ping',
        handler: () => 'pong',
      };
      const unsupported = ['returns', 'status', 'description', 'xxx'];
      unsupported.forEach(optionName => {
        expect(() =>
          app.defineRoute({...baseRoute, [optionName]: 'value'}),
        ).to.throw(InvalidArgumentError, /not supported/);
      });
    });

    it('should run route preHandler and postHandler', async function () {
      const calls = [];
      const app = new Application();
      app.defineRoute({
        method: 'GET',
        path: '/ping',
        preHandler: [
          () => {
            calls.push('pre');
          },
        ],
        postHandler: [
          () => {
            calls.push('post');
          },
        ],
        handler: () => {
          calls.push('handler');
          return 'pong';
        },
      });
      await app.build();
      await withServer(app, async base => {
        const response = await fetch(`${base}/ping`);
        expect(response.status).to.equal(200);
        expect(await response.text()).to.equal('pong');
      });
      expect(calls).to.eql(['pre', 'handler', 'post']);
    });

    it('should reject defineRoute after build has been started', async function () {
      const app = new Application();
      await app.build();
      expect(() =>
        app.defineRoute({
          method: 'GET',
          path: '/ping',
          handler: () => 'pong',
        }),
      ).to.throw(InvalidArgumentError);
    });

    it('should reject conflicts with resource routes and other routes', async function () {
      const appWithResource = createBasicUserApp();
      appWithResource.defineRoute({
        method: 'GET',
        path: '/users',
        handler: () => 'custom',
      });
      await expect(appWithResource.build()).to.be.rejectedWith(
        InvalidArgumentError,
        /conflicts/,
      );

      const appWithRoutes = new Application();
      appWithRoutes.defineRoute({
        method: 'GET',
        path: '/ping',
        handler: () => 'first',
      });
      appWithRoutes.defineRoute({
        method: 'GET',
        path: '/ping',
        handler: () => 'second',
      });
      await expect(appWithRoutes.build()).to.be.rejectedWith(
        InvalidArgumentError,
        /conflicts/,
      );

      const appWithOpenApi = new Application({openApi: true});
      appWithOpenApi.defineRoute({
        method: 'GET',
        path: '/openapi.json',
        handler: () => ({}),
      });
      await expect(appWithOpenApi.build()).to.be.rejectedWith(
        InvalidArgumentError,
        /conflicts/,
      );
    });

    it('should not apply basePath to custom routes', async function () {
      const app = createBasicUserApp({basePath: '/api'});
      app.defineRoute({
        method: 'GET',
        path: '/ping',
        handler: () => 'pong',
      });
      await app.build();
      await withServer(app, async base => {
        const direct = await fetch(`${base}/ping`);
        expect(direct.status).to.equal(200);
        expect(await direct.text()).to.equal('pong');

        const prefixed = await fetch(`${base}/api/ping`);
        expect(prefixed.status).to.equal(404);

        const resource = await fetch(`${base}/api/users`);
        expect(resource.status).to.equal(200);
      });
    });

    it('should not include custom routes in the OpenAPI document', async function () {
      const app = createBasicUserApp({openApi: true});
      app.defineRoute({
        method: 'GET',
        path: '/ping',
        handler: () => 'pong',
      });
      await app.build();
      const builder = app.getService(OADocumentBuilder);
      const document = builder.getDocumentObjectRef();
      expect(document.paths).to.not.have.property('/ping');
      expect(document.paths).to.have.property('/users');
    });

    it('should clone the route definition at define time', async function () {
      const app = new Application();
      const routeDefinition = {
        method: 'GET',
        path: '/ping/:id',
        params: {id: DataType.NUMBER},
        handler: ctx => ctx.params,
      };
      app.defineRoute(routeDefinition);
      routeDefinition.method = 'POST';
      routeDefinition.path = '/other';
      routeDefinition.params.id = DataType.STRING;
      await app.build();
      await withServer(app, async base => {
        const response = await fetch(`${base}/ping/5`);
        expect(response.status).to.equal(200);
        expect(await response.json()).to.eql({id: 5});
      });
    });
  });

  describe('defineStaticRoute', function () {
    it('should serve static routes before TrieRouter and fall back to it', async function () {
      const root = await fs.mkdtemp(
        path.join(os.tmpdir(), 'js-backend-static-'),
      );
      try {
        const publicDir = path.join(root, 'public');
        await fs.mkdir(path.join(publicDir, 'nested'), {recursive: true});
        await fs.writeFile(path.join(publicDir, 'index.html'), '<h1>Docs</h1>');
        await fs.writeFile(
          path.join(publicDir, 'nested', 'page.txt'),
          'nested page',
        );
        const app = new Application({staticBaseDir: root});
        const result = app.defineStaticRoute({
          urlPath: '/docs',
          fsPath: 'public/index.html',
        });
        expect(result).to.equal(app);
        app.defineStaticRoute({
          urlPath: '/assets',
          fsPath: 'public',
        });
        app.defineRoute({
          method: 'GET',
          path: '/docs',
          handler: () => 'route docs',
        });
        app.defineRoute({
          method: 'GET',
          path: '/assets/health',
          handler: () => 'route health',
        });
        await app.build();
        await withServer(app, async base => {
          let response = await fetch(`${base}/docs`);
          expect(response.status).to.equal(200);
          expect(await response.text()).to.equal('<h1>Docs</h1>');
          response = await fetch(`${base}/assets/nested/page.txt`);
          expect(response.status).to.equal(200);
          expect(await response.text()).to.equal('nested page');
          response = await fetch(`${base}/assets/health`);
          expect(response.status).to.equal(200);
          expect(await response.text()).to.equal('route health');
        });
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should keep the build guard before serving static routes', async function () {
      const root = await fs.mkdtemp(
        path.join(os.tmpdir(), 'js-backend-static-'),
      );
      try {
        await fs.mkdir(path.join(root, 'public'));
        await fs.writeFile(
          path.join(root, 'public', 'index.html'),
          'static page',
        );
        const app = new Application({staticBaseDir: root});
        app.defineStaticRoute({
          urlPath: '/docs',
          fsPath: 'public/index.html',
        });
        await withServer(app, async base => {
          const response = await fetch(`${base}/docs`);
          expect(response.status).to.equal(500);
          const body = await response.json();
          expect(body.error.message).to.include('not built');
        });
      } finally {
        await fs.rm(root, {recursive: true, force: true});
      }
    });

    it('should validate static routes via HttpStaticRouter', function () {
      const app = new Application();
      expect(() => app.defineStaticRoute(null)).to.throw(/routeDef/);
      expect(() => app.defineStaticRoute({fsPath: '/tmp'})).to.throw(/urlPath/);
      expect(() =>
        app.defineStaticRoute({urlPath: 'docs', fsPath: '/tmp'}),
      ).to.throw(/urlPath/);
      expect(() =>
        app.defineStaticRoute({urlPath: '/docs', fsPath: 10}),
      ).to.throw(/fsPath/);
      expect(() =>
        app.defineStaticRoute({urlPath: '/docs', fsPath: 'relative/path'}),
      ).to.throw(/absolute path/);
    });

    it('should reject unsupported static route options', function () {
      const app = new Application();
      expect(() =>
        app.defineStaticRoute({urlPath: '/docs', fsPath: '/tmp', xxx: 1}),
      ).to.throw(
        InvalidArgumentError,
        'Option "xxx" is not supported in the static route definition.',
      );
    });

    it('should reject defineStaticRoute after build has been started', async function () {
      const app = new Application();
      await app.build();
      expect(() =>
        app.defineStaticRoute({urlPath: '/docs', fsPath: '/tmp'}),
      ).to.throw(InvalidArgumentError);
    });
  });

  describe('operation references validation', function () {
    const createApp = operationDef => {
      const app = new Application();
      app.defineDatasource({name: 'db', adapter: 'memory'});
      app.defineModel({
        name: 'user',
        datasource: 'db',
        properties: {name: DataType.STRING},
      });
      app.defineResource({
        model: 'user',
        operations: {activate: operationDef},
      });
      return app;
    };

    it('should accept valid model and partial references', async function () {
      const app = createApp({
        method: 'POST',
        path: '/activate',
        body: 'userPartial',
        returns: 'user',
        query: {
          filter: {type: DataType.STRING},
        },
        handler: () => ({}),
      });
      await app.build();
    });

    it('should reject unknown model references', async function () {
      const app = createApp({
        method: 'POST',
        path: '/activate',
        body: 'unknown',
        handler: () => ({}),
      });
      await expect(app.build()).to.be.rejectedWith(InvalidArgumentError);
    });

    it('should reject Partial references in returns and query', async function () {
      const invalidReturns = createApp({
        method: 'POST',
        path: '/activate',
        returns: 'userPartial',
        handler: () => ({}),
      });
      await expect(invalidReturns.build()).to.be.rejectedWith(
        InvalidArgumentError,
      );
      const invalidQuery = createApp({
        method: 'GET',
        path: '/activate',
        query: {
          user: {type: DataType.OBJECT, model: 'userPartial'},
        },
        handler: () => ({}),
      });
      await expect(invalidQuery.build()).to.be.rejectedWith(
        InvalidArgumentError,
      );
    });
  });

  describe('custom operation schemas', function () {
    const createOperationApp = (options = {}) => {
      const app = new Application(options);
      app.defineDatasource({name: 'db', adapter: 'memory'});
      app.defineModel({
        name: 'city',
        datasource: 'db',
        properties: {
          name: DataType.STRING,
          secret: DataType.STRING,
          createdAt: DataType.STRING,
        },
        hidden: ['secret'],
        readOnly: ['createdAt'],
      });
      app.defineModel({
        name: 'user',
        datasource: 'db',
        properties: {
          name: {type: DataType.STRING, required: true},
          password: DataType.STRING,
          createdAt: {type: DataType.STRING, default: () => 'now'},
          city: {type: DataType.OBJECT, model: 'city'},
        },
        hidden: ['password'],
        readOnly: ['createdAt'],
      });
      app.defineResource({
        model: 'user',
        path: '/users',
        expose: ['activate', 'bulk'],
        operations: {
          activate: {
            method: 'POST',
            path: '/:id/activate',
            openApi: {description: 'Activates a user'},
            params: {id: {type: DataType.NUMBER}},
            query: {
              filter: {
                type: DataType.OBJECT,
                model: FILTER_CLAUSE_MODEL_NAME,
              },
              tags: {type: DataType.ARRAY, itemType: DataType.STRING},
              city: {type: DataType.OBJECT, model: 'city'},
              dryRun: DataType.BOOLEAN,
            },
            body: {
              name: {type: DataType.STRING, required: true},
              city: {type: DataType.OBJECT, model: 'city'},
            },
            returns: 'user',
            handler: ctx => ({
              id: ctx.params.id,
              name: ctx.body.name,
              password: 'secret-password',
              createdAt: 'handler-created-at',
              city: ctx.body.city,
              query: ctx.query,
            }),
          },
          bulk: {
            method: 'PUT',
            path: '/bulk',
            body: 'userPartial',
            returns: ['user'],
            handler: () => [],
          },
        },
      });
      return app;
    };

    it('should compile operation schemas into OpenAPI metadata', async function () {
      const app = createOperationApp({openApi: true});
      await app.build();
      const builder = app.getService(OADocumentBuilder);
      const document = builder.getDocumentObjectRef();

      const postOp = document.paths['/users/{id}/activate'].post;
      expect(postOp.tags).to.eql(['user']);
      expect(postOp.summary).to.equal('POST /users/:id/activate');
      expect(postOp.description).to.equal('Activates a user');

      const idParam = postOp.parameters.find(p => p.name === 'id');
      expect(idParam).to.eql({
        name: 'id',
        in: 'path',
        required: true,
        schema: {type: 'number', examples: [0]},
      });

      const filterParam = postOp.parameters.find(p => p.name === 'filter');
      expect(filterParam).to.not.have.property('schema');
      expect(filterParam.content['application/json'].schema).to.have.property(
        '$ref',
        '#/components/schemas/filterClauseInput',
      );

      const tagsParam = postOp.parameters.find(p => p.name === 'tags');
      const tagsSchema = tagsParam.content['application/json'].schema;
      expect(tagsSchema).to.have.property('type', 'array');
      expect(tagsSchema.items).to.have.property('type', 'string');

      const cityParam = postOp.parameters.find(p => p.name === 'city');
      expect(cityParam.content['application/json'].schema).to.have.property(
        '$ref',
        '#/components/schemas/cityInput',
      );

      const dryRunParam = postOp.parameters.find(p => p.name === 'dryRun');
      expect(dryRunParam.schema).to.have.property('type', 'boolean');

      const bodySchema = postOp.requestBody.content['application/json'].schema;
      expect(postOp.requestBody.required).to.be.true;
      expect(bodySchema.required).to.eql(['name']);
      expect(bodySchema.properties.city).to.have.property(
        '$ref',
        '#/components/schemas/cityInput',
      );

      expect(postOp.responses).to.have.all.keys('200');
      expect(postOp.responses['200'].content['application/json'].schema).to.eql(
        {$ref: '#/components/schemas/user'},
      );

      const bulkOp = document.paths['/users/bulk'].put;
      expect(bulkOp.requestBody.content['application/json'].schema).to.eql({
        $ref: '#/components/schemas/userPartialInput',
      });
      expect(bulkOp.responses['200'].content['application/json'].schema).to.eql(
        {
          type: 'array',
          items: {$ref: '#/components/schemas/user'},
        },
      );
    });

    it('should enforce hidden/readOnly and parse JSON query parameters', async function () {
      const app = createOperationApp();
      await app.build();
      await withServer(app, async base => {
        const query = new URLSearchParams({
          dryRun: 'true',
          tags: JSON.stringify(['news', 'updates']),
          city: JSON.stringify({
            name: 'Paris',
            secret: 'secret-query',
            createdAt: 'now',
          }),
        });
        const response = await fetch(
          `${base}/users/7/activate?${query.toString()}`,
          {
            method: 'POST',
            headers: {'content-type': 'application/json'},
            body: JSON.stringify({
              name: 'Alice',
              city: {
                name: 'Paris',
                createdAt: 'now',
                secret: 'secret-city',
              },
            }),
          },
        );
        expect(response.status).to.equal(200);
        expect(await response.json()).to.eql({
          id: 7,
          name: 'Alice',
          createdAt: 'handler-created-at',
          city: {name: 'Paris'},
          query: {
            dryRun: true,
            tags: ['news', 'updates'],
            city: {name: 'Paris', secret: 'secret-query'},
          },
        });
      });
    });

    it('should validate custom operation params, body and JSON query', async function () {
      const app = createOperationApp();
      await app.build();
      await withServer(app, async base => {
        let response = await fetch(`${base}/users/abc/activate`, {
          method: 'POST',
          headers: {'content-type': 'application/json'},
          body: JSON.stringify({name: 'Alice'}),
        });
        expect(response.status).to.equal(400);

        response = await fetch(`${base}/users/7/activate`, {
          method: 'POST',
          headers: {'content-type': 'application/json'},
          body: JSON.stringify({}),
        });
        expect(response.status).to.equal(400);

        response = await fetch(`${base}/users/7/activate?tags=not-json`, {
          method: 'POST',
          headers: {'content-type': 'application/json'},
          body: JSON.stringify({name: 'Alice'}),
        });
        expect(response.status).to.equal(400);
      });
    });

    it('should apply the declared status and document a 204 response', async function () {
      const app = new Application({openApi: true});
      app.defineResource({
        path: '/health',
        expose: ['ping'],
        operations: {
          ping: {
            method: 'POST',
            path: '/ping',
            status: 204,
            handler: () => ({ignored: true}),
          },
        },
      });
      await app.build();
      const builder = app.getService(OADocumentBuilder);
      const document = builder.getDocumentObjectRef();
      const operation = document.paths['/health/ping'].post;
      expect(operation.responses).to.eql({
        204: {description: 'No Content'},
      });
      await withServer(app, async base => {
        const response = await fetch(`${base}/health/ping`, {method: 'POST'});
        expect(response.status).to.equal(204);
        expect(await response.text()).to.equal('');
      });
    });

    it('should reject duplicate custom operation routes', async function () {
      const app = new Application();
      app.defineResource({
        path: '/health',
        expose: ['first', 'second'],
        operations: {
          first: {
            method: 'GET',
            path: '/check',
            handler: () => 'first',
          },
          second: {
            method: 'GET',
            path: '/check',
            handler: () => 'second',
          },
        },
      });
      await expect(app.build()).to.be.rejectedWith(
        InvalidArgumentError,
        /conflicts/,
      );
    });
  });

  describe('primary and foreign key types', function () {
    it('should resolve implicit PK and FK types from a preloaded memory adapter', async function () {
      const app = new Application({openApi: true});
      app.defineDatasource({name: 'db', adapter: 'memory'});
      app.defineModel({
        name: 'city',
        datasource: 'db',
        properties: {name: DataType.STRING},
      });
      app.defineModel({
        name: 'tag',
        datasource: 'db',
        properties: {title: DataType.STRING},
      });
      app.defineModel({
        name: 'user',
        datasource: 'db',
        relations: {
          city: {type: RelationType.BELONGS_TO, model: 'city'},
          tags: {type: RelationType.REFERENCES_MANY, model: 'tag'},
        },
      });
      app.defineResource({model: 'user', expose: ['findById']});
      await app.build();

      const builder = app.getService(OADocumentBuilder);
      const document = builder.getDocumentObjectRef();
      const userSchema = document.components.schemas.user;
      expect(userSchema.properties.id).to.eql({type: 'number', examples: [0]});
      expect(userSchema.properties.cityId).to.eql({
        type: 'number',
        examples: [0],
      });
      expect(userSchema.properties.tagIds).to.eql({
        type: 'array',
        items: {type: 'number'},
        examples: [[]],
      });
      const idParam = document.paths['/users/{id}'].get.parameters.find(
        p => p.name === 'id',
      );
      expect(idParam.schema).to.eql({type: 'number', examples: [0]});
    });

    it('should resolve implicit PK and FK types from a custom string-PK adapter', async function () {
      class StringPkAdapter extends Adapter {
        static defaultPrimaryKeyType = DataType.STRING;

        async findById(modelName, id) {
          return {id};
        }
      }
      const app = new Application({openApi: true});
      app.getService(AdapterLoader).registerCtor('string-pk', StringPkAdapter);
      app.defineDatasource({name: 'db', adapter: 'string-pk'});
      app.defineModel({
        name: 'city',
        datasource: 'db',
        properties: {name: DataType.STRING},
      });
      app.defineModel({
        name: 'tag',
        datasource: 'db',
        properties: {title: DataType.STRING},
      });
      app.defineModel({
        name: 'user',
        datasource: 'db',
        relations: {
          city: {type: RelationType.BELONGS_TO, model: 'city'},
          tags: {type: RelationType.REFERENCES_MANY, model: 'tag'},
        },
      });
      app.defineResource({model: 'user', expose: ['findById']});
      await app.build();

      const builder = app.getService(OADocumentBuilder);
      const document = builder.getDocumentObjectRef();
      const userSchema = document.components.schemas.user;
      expect(userSchema.properties.id).to.eql({type: 'string', examples: ['']});
      expect(userSchema.properties.cityId).to.eql({
        type: 'string',
        examples: [''],
      });
      expect(userSchema.properties.tagIds).to.eql({
        type: 'array',
        items: {type: 'string'},
        examples: [[]],
      });
      const idParam = document.paths['/users/{id}'].get.parameters.find(
        p => p.name === 'id',
      );
      expect(idParam.schema).to.eql({type: 'string', examples: ['']});

      await withServer(app, async base => {
        const response = await fetch(`${base}/users/abc`);
        expect(response.status).to.equal(200);
        expect(await response.json()).to.eql({id: 'abc'});
      });
    });

    it('should keep an empty schema for implicit PK of an ANY-PK adapter', async function () {
      class AnyPkAdapter extends Adapter {
        static defaultPrimaryKeyType = DataType.ANY;

        async findById(modelName, id) {
          return {id};
        }
      }
      const app = new Application({openApi: true});
      app.getService(AdapterLoader).registerCtor('any-pk', AnyPkAdapter);
      app.defineDatasource({name: 'db', adapter: 'any-pk'});
      app.defineModel({name: 'item', datasource: 'db'});
      app.defineResource({model: 'item', expose: ['findById']});
      await app.build();

      const builder = app.getService(OADocumentBuilder);
      const document = builder.getDocumentObjectRef();
      expect(document.components.schemas.item.properties.id).to.eql({
        examples: [''],
      });
      const idParam = document.paths['/items/{id}'].get.parameters.find(
        p => p.name === 'id',
      );
      expect(idParam.schema).to.eql({examples: ['']});

      await withServer(app, async base => {
        const response = await fetch(`${base}/items/abc`);
        expect(response.status).to.equal(200);
        expect(await response.json()).to.eql({id: 'abc'});
      });
    });

    it('should preserve an explicit ANY PK even with a memory adapter', async function () {
      const app = new Application({openApi: true});
      app.defineDatasource({name: 'db', adapter: 'memory'});
      app.defineModel({
        name: 'item',
        datasource: 'db',
        properties: {
          id: {type: DataType.ANY, primaryKey: true},
        },
      });
      app.defineModel({
        name: 'order',
        datasource: 'db',
        relations: {
          item: {type: RelationType.BELONGS_TO, model: 'item'},
        },
      });
      app.defineResource({model: 'item', expose: ['findById']});
      await app.build();

      const builder = app.getService(OADocumentBuilder);
      const document = builder.getDocumentObjectRef();
      expect(document.components.schemas.item.properties.id).to.eql({
        examples: [''],
      });
      expect(document.components.schemas.order.properties.itemId).to.eql({
        examples: [''],
      });
      const idParam = document.paths['/items/{id}'].get.parameters.find(
        p => p.name === 'id',
      );
      expect(idParam.schema).to.eql({examples: ['']});
    });

    it('should reject an unknown adapter during build() before mutating OpenAPI', async function () {
      const app = new Application({openApi: true});
      app.defineDatasource({name: 'db', adapter: 'unknown-adapter'});
      app.defineModel({name: 'user', datasource: 'db'});
      await expect(app.build()).to.be.rejectedWith(
        'Adapter "unknown-adapter" is not found.',
      );
      const builder = app.getService(OADocumentBuilder);
      expect(builder.getDocumentObjectRef().components).to.equal(undefined);
    });
  });
});
