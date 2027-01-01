// Serve o jogo no navegador em http://localhost:3000 (emula a sala /p?id= do app Android)
const http = require('http'),
  fs = require('fs'),
  path = require('path');
const root = path.join(__dirname, '..', 'dist'),
  src = path.join(__dirname, '..', 'src', 'web'),
  port = +(process.env.PORT || 3000);
const data = new Map();
const send = (res, code, body, type = 'text/plain; charset=utf-8') => {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
};
http
  .createServer((req, res) => {
    const u = new URL(req.url, 'http://localhost'),
      p = u.pathname;
    if (p == '/p' && req.method == 'POST') {
      let body = '';
      req.on('data', (c) => (body += c));
      req.on('end', () => {
        const id = (u.searchParams.get('id') || '').replace(/[^a-z0-9]/g, ''),
          now = Date.now();
        for (const [k, v] of data) if (now - v.at > 3000) data.delete(k);
        if (id && body.length < 8000 && (data.size < 8 || data.has(id))) {
          try {
            JSON.parse(body);
            data.set(id, { presence: body, at: now });
          } catch (e) {}
        }
        const peers = [...data].map(([k, v]) => ({ peer: k, presence: JSON.parse(v.presence) }));
        send(res, 200, JSON.stringify({ ip: '', rooms: [], peers }), 'application/json');
      });
      return;
    }
    if (p == '/who') {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
      res.end('');
      return;
    }
    const file =
      p == '/three.js'
        ? 'three.js'
        : p == '/MeshoptDecoder.js'
          ? 'MeshoptDecoder.js'
        : p == '/GLTFLoader.js'
          ? 'GLTFLoader.js'
          : /^\/(Nino|Lila|Coruja)\.glb$/.test(p)
            ? p.slice(1)
            : p == '/' || p == '/index.html'
              ? 'index.html'
              : null;
    if (!file) return send(res, 404, 'Não encontrado');
    fs.readFile(path.join(root, file), (e, buf) =>
      e
        ? send(res, 404, 'Rode npm run build primeiro')
        : send(
            res,
            200,
            buf,
            file.endsWith('.js')
              ? 'application/javascript; charset=utf-8'
              : file.endsWith('.glb')
                ? 'model/gltf-binary'
                : 'text/html; charset=utf-8',
          ),
    );
  })
  .listen(port, '127.0.0.1', () => console.log(`Its Rats Two no navegador: http://localhost:${port} (Ctrl+C para sair)`));
let building = false,
  pending = false;
const rebuild = () => {
  if (building) return (pending = true);
  building = true;
  require('child_process').execFile(process.execPath, [path.join(__dirname, 'build-web.js')], (error) => {
    building = false;
    if (error) console.error('Build falhou:', error.message);
    else console.log('Reconstruído:', new Date().toLocaleTimeString());
    if (pending) {
      pending = false;
      rebuild();
    }
  });
};
fs.watch(src, { recursive: true }, (event, file) => {
  if (file && /\.(js|html|css|json|glb)$/.test(file)) rebuild();
});
