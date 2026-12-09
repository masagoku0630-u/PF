const http = require('node:http');
const { open, realpath } = require('node:fs/promises');
const path = require('node:path');
const { pipeline } = require('node:stream/promises');
const { createGzip } = require('node:zlib');
const { createPasswordAccess, settingsPath } = require('./portfolio-password.cjs');

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.jsonc': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.avif': 'image/avif', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.pdf': 'application/pdf',
  '.wasm': 'application/wasm', '.txt': 'text/plain; charset=utf-8'
};

function acceptsGzip(header = '') {
  const encodings = new Map(header.toLowerCase().split(',').map(entry => {
    const [name, quality = 'q=1'] = entry.trim().split(/\s*;\s*/);
    return [name, Number(quality.replace(/^q\s*=\s*/, ''))];
  }));
  return (encodings.get('gzip') ?? encodings.get('*') ?? 0) > 0;
}

function parseRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2]) || size === 0) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  return start <= end && start < size ? { start, end } : null;
}

async function createServer(root = __dirname, password = process.env.PORTFOLIO_PASSWORD) {
  root = await realpath(root);
  const passwordAccess = createPasswordAccess(root, password);
  return http.createServer(async (request, response) => {
    let file;
    try {
      const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
      if (/[\\:\0]/.test(pathname) || pathname.split('/').some(part => part.startsWith('.'))) {
        response.writeHead(404).end();
        return;
      }
      const isSettings = pathname === settingsPath;
      const methods = isSettings ? ['GET', 'HEAD', 'POST'] : ['GET', 'HEAD'];
      if (!methods.includes(request.method)) {
        response.writeHead(405, { Allow: methods.join(', ') }).end();
        return;
      }
      if (isSettings) {
        await passwordAccess.settings(request, response);
        return;
      }
      const route = pathname === '/' ? '/top.html' : pathname.replace(/\/$/, '/index.html');
      const type = types[path.extname(route).toLowerCase()];
      if (!type) {
        response.writeHead(404).end();
        return;
      }
      const actualPath = await realpath(path.resolve(root, '.' + route));
      const relative = path.relative(root, actualPath);
      if (path.isAbsolute(relative) || relative.split(path.sep).some(part => part.startsWith('.'))) {
        response.writeHead(404).end();
        return;
      }
      const isPortfolioTop = relative.toLowerCase() === 'top.html';
      if (isPortfolioTop) {
        const phase = await passwordAccess.authorize(request, response);
        if (!phase) return;
        if (phase === 'temporary') {
          response.writeHead(303, { Location: settingsPath }).end();
          return;
        }
      }
      const contentPath = isPortfolioTop ? path.join(root, '.private', 'portfolio-top.template') : actualPath;
      file = await open(contentPath, 'r');
      const stat = await file.stat({ bigint: true });
      if (!stat.isFile()) {
        response.writeHead(404).end();
        return;
      }
      const size = Number(stat.size);
      const compressible = size >= 1024 && /^(text\/|application\/(json|wasm)|image\/svg\+xml)/.test(type);
      const rangeHeader = request.method === 'GET' ? request.headers.range : undefined;
      const gzip = !rangeHeader && compressible && acceptsGzip(request.headers['accept-encoding']);
      const etag = '"' + [stat.ino, stat.size, stat.mtimeNs, stat.ctimeNs, gzip ? 'gzip' : 'raw'].join('-') + '"';
      const headers = {
        'Content-Type': type,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': isPortfolioTop ? 'private, no-store' : 'no-cache',
        'Accept-Ranges': 'bytes',
        ETag: etag
      };
      if (compressible) headers.Vary = 'Accept-Encoding';
      if (gzip) headers['Content-Encoding'] = 'gzip';
      const cached = request.headers['if-none-match']?.split(',').some(value => {
        const tag = value.trim().replace(/^W\//, '');
        return tag === '*' || tag === etag;
      });
      if (cached) {
        response.writeHead(304, headers).end();
        return;
      }
      let range;
      if (rangeHeader && (!request.headers['if-range'] || request.headers['if-range'] === etag)) {
        range = parseRange(rangeHeader, size);
        if (!range) {
          response.writeHead(416, { ...headers, 'Content-Range': 'bytes */' + size }).end();
          return;
        }
        headers['Content-Range'] = 'bytes ' + range.start + '-' + range.end + '/' + size;
      }
      if (!gzip) headers['Content-Length'] = range ? range.end - range.start + 1 : size;
      response.writeHead(range ? 206 : 200, headers);
      if (request.method === 'HEAD' || size === 0) {
        response.end();
        return;
      }
      const stream = file.createReadStream(range || { start: 0, end: size - 1 });
      if (gzip) await pipeline(stream, createGzip({ level: 1 }), response);
      else await pipeline(stream, response);
    } catch (error) {
      if (!response.headersSent && !response.destroyed) {
        const status = error instanceof URIError ? 400 :
          ['ENOENT', 'ENOTDIR', 'EACCES', 'EPERM'].includes(error.code) ? 404 : 500;
        response.writeHead(status).end();
      }
    } finally {
      await file?.close().catch(() => {});
    }
  });
}

if (require.main === module) {
  const openBrowser = process.argv.includes('--open-browser');
  const port = Number(process.env.PORT || (openBrowser ? 0 : 4173));
  createServer().then(server => {
    server.on('error', error => {
      console.error(error.message);
      process.exitCode = 1;
    });
    server.listen(port, '127.0.0.1', () => {
      const url = 'http://127.0.0.1:' + server.address().port + '/';
      console.log(url);
      if (openBrowser) {
        const { execFile } = require('node:child_process');
        console.log('If the browser does not open, copy the URL above into Edge.');
        execFile('powershell.exe', ['-NoProfile', '-Command', "Start-Process '" + url + "' -ErrorAction Stop"],
          { windowsHide: true }, error => {
            if (error) console.error('Could not open the browser: ' + error.message);
          });
      }
    });
  }).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { createServer };
