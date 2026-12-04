import { defineConfig } from 'vite';
import { handleApiRequest } from './server/app.js';

function aetherpathApiPlugin() {
  return {
    name: 'aetherpath-api-middleware',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url && req.url.startsWith('/api/')) {
          const handled = await handleApiRequest(req, res);
          if (handled) return;
        }
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url && req.url.startsWith('/api/')) {
          const handled = await handleApiRequest(req, res);
          if (handled) return;
        }
        next();
      });
    }
  };
}

export default defineConfig({
  plugins: [aetherpathApiPlugin()],
  server: {
    port: 3000,
    open: false
  }
});
