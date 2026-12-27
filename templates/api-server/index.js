import http from 'node:http';
import path from 'node:path';
import {Application} from '@e22m4u/js-backend';
import {HttpStaticRouter} from '@e22m4u/js-http-static-router';
import getSwaggerUiPath from 'swagger-ui-dist/absolute-path.js';
import packageJson from './package.json' with {type: 'json'};

const app = new Application({
  basePath: '/api',
  openApi: {
    path: '/openapi.json',
    info: {
      title: packageJson.name,
      version: packageJson.version,
    },
  },
  autoload: path.join(import.meta.dirname, 'src'),
});

await app.build();

const staticRouter = new HttpStaticRouter();

staticRouter.defineRoute({
  remotePath: '/docs',
  resourcePath: path.join(import.meta.dirname, 'swagger/index.html'),
});

staticRouter.defineRoute({
  remotePath: '/docs/assets',
  resourcePath: getSwaggerUiPath(),
});

const server = http.createServer(async (req, res) => {
  const fileSent = await staticRouter.handleRequest(req, res);
  if (!fileSent) {
    await app.handleRequest(req, res);
  }
});

const host = process.env['HOST'] || 'localhost';
const port = Number(process.env['PORT']) || 3000;

server.listen(port, host, () => {
  const yellow = '\x1b[33m%s\x1b[0m';
  const cyan = '\x1b[36m%s\x1b[0m'; 
  console.log(cyan, 'Server listening on', `http://${host}:${port}`);
  console.log(yellow, 'Documentation:', `http://localhost:${port}/docs`);
});
