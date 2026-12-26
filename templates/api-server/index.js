import http from 'node:http';
import path from 'node:path';
import {Application} from '@e22m4u/js-backend';
import {HttpStaticRouter} from '@e22m4u/js-http-static-router';
import swaggerUiDist from 'swagger-ui-dist';
import packageJson from './package.json' with {type: 'json'};
import {getUptimeText} from './src/utils/uptime.js';

const app = new Application({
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

app.getRouter().defineRoute({
  method: 'GET',
  path: '/',
  handler: () => getUptimeText(),
});

const staticRouter = new HttpStaticRouter();

staticRouter.defineRoute({
  remotePath: '/docs',
  resourcePath: path.join(import.meta.dirname, 'swagger/index.html'),
});

staticRouter.defineRoute({
  remotePath: '/docs/assets',
  resourcePath: swaggerUiDist.getAbsoluteFSPath(),
});

const server = http.createServer(async (req, res) => {
  const fileSent = await staticRouter.handleRequest(req, res);
  if (!fileSent) {
    await app.handleRequest(req, res);
  }
});

const port = Number(process.env.PORT) || 3000;

server.listen(port, 'localhost', () => {
  console.log(`Main:    http://localhost:${port}/`);
  console.log(`Users:   http://localhost:${port}/api/users`);
  console.log(`Roles:   http://localhost:${port}/api/roles`);
  console.log(`OpenAPI: http://localhost:${port}/openapi.json`);
  console.log(`Swagger: http://localhost:${port}/docs`);
});
