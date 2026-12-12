import process from 'node:process';
import { createServer } from 'vite';

const [frontendPort, backendPort] = process.argv.slice(2).map(Number);
const server = await createServer({
  server: {
    host: '127.0.0.1',
    port: frontendPort,
    strictPort: true,
    proxy: { '/api': 'http://127.0.0.1:' + backendPort },
  },
});
await server.listen();
server.printUrls();
