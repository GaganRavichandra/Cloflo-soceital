import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function localApiMiddlewarePlugin() {
  return {
    name: 'bits2wave-local-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) {
          next();
          return;
        }
        try {
          const parsed = new URL(req.url, 'http://localhost');
          const query = Object.fromEntries(parsed.searchParams.entries());
          let bodyData = '';
          if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
            bodyData = await new Promise((resolve) => {
              let buf = '';
              req.on('data', (chunk) => {
                buf += chunk;
              });
              req.on('end', () => resolve(buf));
            });
          }
          let parsedBody = {};
          if (bodyData) {
            try {
              parsedBody = JSON.parse(bodyData);
            } catch {
              parsedBody = {};
            }
          }

          const mockReq = {
            method: req.method,
            headers: req.headers,
            query,
            body: parsedBody,
          };
          const mockRes = {
            statusCode: 200,
            setHeader(k, v) {
              res.setHeader(k, v);
              return this;
            },
            status(code) {
              this.statusCode = code;
              res.statusCode = code;
              return this;
            },
            json(payload) {
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(payload));
            },
            send(payload) {
              res.end(typeof payload === 'string' ? payload : JSON.stringify(payload));
            },
          };

          if (parsed.pathname === '/api/rain') {
            const mod = await import('./api/rain.ts');
            await mod.default(mockReq, mockRes);
            return;
          }
          if (parsed.pathname === '/api/reports') {
            const mod = await import('./api/reports.ts');
            await mod.default(mockReq, mockRes);
            return;
          }
          if (parsed.pathname === '/api/admin/reports') {
            const mod = await import('./api/admin/reports.ts');
            await mod.default(mockReq, mockRes);
            return;
          }
          next();
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: err?.message || 'Internal API error' }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localApiMiddlewarePlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 5173,
    host: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'lucide-react'],
          'vendor-mapbox': ['mapbox-gl'],
          'vendor-shaders': ['@paper-design/shaders'],
          'vendor-supabase': ['@supabase/supabase-js'],
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'node',
  },
});
