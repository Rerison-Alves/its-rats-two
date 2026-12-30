// Servidor estático só para o preview de remodelagem (fora do jogo)
const http = require('http'),
  fs = require('fs'),
  path = require('path');
const root = __dirname;
http
  .createServer((q, s) => {
    if (q.method == 'POST' && q.url.startsWith('/save?name=')) {
      const name = q.url.slice(11).replace(/[^a-z0-9._-]/gi, '');
      const chunks = [];
      q.on('data', (c) => chunks.push(c));
      q.on('end', () => {
        fs.writeFileSync(path.join(root, name), Buffer.concat(chunks));
        s.writeHead(200);
        s.end('ok ' + name);
      });
      return;
    }
    let n = q.url.split('?')[0];
    if (n == '/') n = '/preview.html';
    try {
      const b = fs.readFileSync(path.join(root, n));
      s.writeHead(200, {
        'Content-Type': n.endsWith('.glb')
          ? 'model/gltf-binary'
          : n.endsWith('.js')
            ? 'application/javascript'
            : 'text/html; charset=utf-8',
      });
      s.end(b);
    } catch (e) {
      s.writeHead(404);
      s.end('não encontrado');
    }
  })
  .listen(+(process.env.PORT || 3001), '127.0.0.1', () => console.log('preview em http://localhost:' + (process.env.PORT || 3001)));
