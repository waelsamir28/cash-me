// Tiny preview server for tools/design-preview-v3.html  (node tools/preview.js)
const http = require('http'), fs = require('fs'), path = require('path');
const roots = { '/tools/tour': path.join(__dirname, '..', 'desktop', 'tour'), '/tools': path.join(__dirname), '/fonts': path.join(__dirname, '..', 'public', 'fonts'), '/public': path.join(__dirname, '..', 'public'), '/node_modules': path.join(__dirname, '..', 'node_modules') };
const mime = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.css': 'text/css' };
http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const prefix = Object.keys(roots).find((p) => url.startsWith(p));
  const file = prefix ? path.join(roots[prefix], url.slice(prefix.length)) : null;
  if (!file || !file.startsWith('/home/user/cash-me') || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); return res.end('not found');
  }
  res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(file).pipe(res);
}).listen(4600, '0.0.0.0', () => console.log('preview on 4600'));
