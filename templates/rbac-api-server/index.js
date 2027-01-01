import http from 'node:http';
import path from 'node:path';
import {Application} from '@e22m4u/js-backend';
import packageJson from './package.json' with {type: 'json'};

const app = new Application({
  basePath: '/api',
  staticBaseDir: import.meta.dirname,
  openApi: {
    path: '/openapi.json',
    info: {
      title: packageJson.name,
      version: packageJson.version,
    },
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
        },
      },
    },
  },
  autoload: path.join(import.meta.dirname, 'src'),
});

await app.build();

const server = http.createServer(app.handleRequest);

const host = process.env['HOST'] || 'localhost';
const port = Number(process.env['PORT']) || 3000;

server.listen(port, host, () => {
  const yellow = '\x1b[33m%s\x1b[0m';
  const cyan = '\x1b[36m%s\x1b[0m';
  console.log(cyan, 'Server listening on', `http://${host}:${port}`);
  console.log(yellow, 'Documentation:', `http://localhost:${port}/docs`);
});
