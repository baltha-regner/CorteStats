import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, '..', 'dist');
const indexPath = path.join(distDir, 'index.html');

const HOST = '127.0.0.1';
const START_PORT = 4173;
const MAX_PORT = 4190;
const NO_OPEN = process.argv.includes('--no-open');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

if (!fs.existsSync(indexPath)) {
  console.error('No se encontró dist/index.html.');
  console.error('Ejecutá "npm run build" primero y volvé a intentar.');
  process.exit(1);
}

function openBrowser(url) {
  if (NO_OPEN) return;
  const cmd =
    process.platform === 'win32'
      ? `cmd /c start "" "${url}"`
      : process.platform === 'darwin'
        ? `open "${url}"`
        : `xdg-open "${url}"`;
  exec(cmd, () => {
    // Ignore errors if default browser cannot be launched automatically
  });
}

function isCorteStatsRunningOnPort(port) {
  return new Promise((resolve) => {
    const req = http.get(
      { host: HOST, port, path: '/', timeout: 700 },
      (res) => {
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          body += chunk;
          if (body.length > 4096) req.destroy();
        });
        res.on('end', () => resolve(body.includes('CorteStats')));
      }
    );
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
}

function createStaticServer() {
  return http.createServer((req, res) => {
    const rawUrl = (req.url || '/').split('?')[0];
    let decodedPath;
    try {
      decodedPath = decodeURIComponent(rawUrl);
    } catch {
      res.writeHead(400);
      res.end('Bad Request');
      return;
    }

    const relativePath = decodedPath.replace(/^\/+/, '');
    const candidate = path.resolve(distDir, relativePath || 'index.html');

    // Strict path traversal guard
    if (
      candidate !== distDir &&
      !candidate.startsWith(distDir + path.sep)
    ) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    let filePath = candidate;
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      // SPA fallback to index.html
      filePath = indexPath;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(filePath, (err, content) => {
      if (err) {
        res.writeHead(500);
        res.end('Error interno al leer el archivo.');
        return;
      }
      res.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control':
          ext === '.html'
            ? 'no-cache'
            : 'public, max-age=31536000, immutable',
      });
      res.end(content);
    });
  });
}

async function start() {
  for (let port = START_PORT; port <= MAX_PORT; port++) {
    const alreadyRunning = await isCorteStatsRunningOnPort(port);
    if (alreadyRunning) {
      const existingUrl = `http://localhost:${port}/`;
      console.log(`CorteStats ya está corriendo en ${existingUrl}`);
      console.log('Abriendo navegador...');
      openBrowser(existingUrl);
      process.exit(0);
    }

    const server = createStaticServer();
    const started = await new Promise((resolve) => {
      server.once('error', (err) => {
        if (err && err.code === 'EADDRINUSE') {
          resolve(false);
        } else {
          console.error('Error al iniciar el servidor local:', err);
          process.exit(1);
        }
      });
      server.listen(port, HOST, () => resolve(true));
    });

    if (started) {
      const url = `http://localhost:${port}/`;
      console.log('===============================================');
      console.log('  CorteStats · Placas Tácticas de Hockey');
      console.log(`  Disponible en: ${url}`);
      console.log('  100% local · sin depender de GitHub Pages');
      console.log('-----------------------------------------------');
      console.log('  Cerrá esta ventana o presioná Ctrl+C para detener CorteStats.');
      console.log('===============================================');
      openBrowser(url);
      return;
    }
  }

  console.error(
    `No se encontró un puerto libre entre ${START_PORT} y ${MAX_PORT}.`
  );
  process.exit(1);
}

start();
