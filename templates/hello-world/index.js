import http from 'node:http';
import path from 'node:path';
import {Application} from '@e22m4u/js-backend';

const app = new Application({
  autoload: path.join(import.meta.dirname, 'src'),
});

await app.build();

const server = http.createServer(app.handleRequest);

const host = process.env['HOST'] || 'localhost';
const port = Number(process.env['PORT']) || 3000;

server.listen(port, host, () => {
  const cyan = '\x1b[36m%s\x1b[0m'; 
  console.log(cyan, 'Server listening on', `http://${host}:${port}`);
});
