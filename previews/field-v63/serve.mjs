import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import './build.mjs';
createServer((req, res) => {
  if (req.url !== '/') {
    res.writeHead(404);
    res.end();
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  createReadStream(new URL('dist/index.html', import.meta.url)).pipe(res);
}).listen(5163, '127.0.0.1', () => console.log('http://127.0.0.1:5163/'));
