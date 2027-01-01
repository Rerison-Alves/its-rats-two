// Junta o HTML, o CSS e os módulos em dist/index.html (os módulos compartilham o mesmo escopo)
const fs = require('fs'),
  path = require('path'),
  root = path.join(__dirname, '..'),
  web = path.join(root, 'src/web');
const read = (p) => fs.readFileSync(path.join(web, p), 'utf8');
const game = JSON.parse(read('js/modules.json'))
  .map((f) => `// ---- ${f} ----\n` + read('js/' + f))
  .join('\n');
const html = read('index.template.html')
  .replace('/*@CSS*/', () => read('styles.css'))
  .replace('/*@SHIM*/', () => read('js/network/lan-room.js'))
  .replace('/*@GAME*/', () => game);
new (require('vm').Script)(game); // falha cedo se houver erro de sintaxe
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/index.html'), html);
fs.copyFileSync(path.join(web, 'vendor/three.min.js'), path.join(root, 'dist/three.js'));
fs.copyFileSync(path.join(web, 'vendor/MeshoptDecoder.js'), path.join(root, 'dist/MeshoptDecoder.js'));
fs.copyFileSync(path.join(web, 'vendor/GLTFLoader.js'), path.join(root, 'dist/GLTFLoader.js'));
for (const m of ['Nino.glb', 'Lila.glb', 'Coruja.glb'])
  fs.copyFileSync(path.join(web, 'models', m), path.join(root, 'dist', m));
console.log('dist/index.html gerado');
