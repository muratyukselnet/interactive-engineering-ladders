// Tiny static server for public/ that applies the /* headers from public/_headers,
// so local tests run under the same CSP as Cloudflare Pages.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../public/', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain' };

async function globalHeaders() {
  const text = await readFile(join(ROOT, '_headers'), 'utf8');
  const out = {};
  let inAll = false;
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    if (!/^\s/.test(line)) { inAll = line.trim() === '/*'; continue; }
    if (inAll) { const i = line.indexOf(':'); out[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
  }
  return out;
}

export async function serve(port = 0) {
  const headers = await globalHeaders();
  const server = createServer(async (req, res) => {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path.endsWith('/')) path += 'index.html';
    const file = normalize(join(ROOT, path));
    let status = 200, body;
    try {
      if (!file.startsWith(ROOT) || !(await stat(file)).isFile()) throw new Error('nf');
      body = await readFile(file);
    } catch {
      status = 404; body = await readFile(join(ROOT, '404.html'));
    }
    const type = status === 404 ? TYPES['.html'] : (TYPES[extname(file)] || 'application/octet-stream');
    res.writeHead(status, { ...headers, 'Content-Type': type, 'Cache-Control': 'no-store' });
    res.end(body);
  });
  await new Promise(r => server.listen(port, '127.0.0.1', r));
  return { server, url: `http://127.0.0.1:${server.address().port}` };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { url } = await serve(+process.env.PORT || 8790);
  console.log('serving', url);
}
