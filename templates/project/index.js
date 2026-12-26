import http from 'node:http';
import path from 'node:path';
import {Application} from '@e22m4u/js-backend';
import {HttpStaticRouter} from '@e22m4u/js-http-static-router';
import swaggerUiDist from 'swagger-ui-dist';

const app = new Application({
  basePath: '/api',
  openApi: {
    path: '/openapi.json',
    info: {title: 'My API', version: '1.0.0'},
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
  console.log(`REST:    http://localhost:${port}/api/users`);
  console.log(`OpenAPI: http://localhost:${port}/openapi.json`);
  console.log(`Swagger: http://localhost:${port}/docs`);
});
