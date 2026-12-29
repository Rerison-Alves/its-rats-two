// simula dois celulares usando a página final do APK e um servidor de salas em memória
const fs = require('fs'),
  vm = require('vm'),
  THREE = require('three');
const any = () => {
  const o = {};
  return new Proxy(function () {}, {
    get: (t, k) =>
      k in o
        ? o[k]
        : k == Symbol.toPrimitive
          ? () => 0
          : (o[k] = k == 'data' ? new Uint8ClampedArray(65536 * 4) : any()),
    set: (t, k, v) => ((o[k] = v), true),
    apply: () => any(),
  });
};
const server = {},
  html = fs.readFileSync(require('path').join(__dirname, '../dist/index.html'), 'utf8'),
  src = html.split('<script src="/three.js"></script>')[1].split('<script>')[1].split('</script>')[0],
  shim = html.split('<script>')[1].split('</script>')[0];
THREE.WebGLRenderer = function () {
  return {
    capabilities: { isWebGL2: true },
    info: {},
    getDrawingBufferSize: (v) => v.set(800, 400),
    setRenderTarget() {},
    getPixelRatio: () => 1,
    setPixelRatio() {},
    setSize() {},
    render(s) {
      s.updateMatrixWorld();
    },
    shadowMap: {},
    domElement: el(),
  };
};
function el() {
  const c = new Set();
  return {
    style: {},
    dataset: {},
    classList: { toggle: (a, v) => (v ? c.add(a) : c.delete(a)), add() {}, remove() {} },
    hidden: false,
    value: '',
    textContent: '',
    innerText: '',
    append() {},
    prepend() {},
    insertBefore() {},
    getContext: () => any(),
    setPointerCapture() {},
  };
}
function phone(hostname) {
  const els = {},
    g = {
      THREE,
      console,
      Math,
      JSON,
      Date,
      performance,
      Uint8ClampedArray,
      localStorage: {},
      innerWidth: 800,
      innerHeight: 400,
      devicePixelRatio: 1,
      navigator: {},
      location: { hostname, hash: '' },
      requestAnimationFrame: (f) => (g.fr = f),
      setInterval: (f) => (g.tk = f),
      setTimeout: (f) => (g.poll = f),
      fetch: async (u, o) => {
        server[u.split('=')[1]] = JSON.parse(o.body);
        return {
          json: async () => ({
            ip: 'x',
            rooms: [],
            peers: Object.entries(server).map(([peer, presence]) => JSON.parse(JSON.stringify({ peer, presence }))),
          }),
        };
      },
      document: {
        createElement: el,
        body: el(),
        getElementById: (i) => els[i] || (els[i] = Object.assign(el(), { hidden: ['lobby', 'joinscr'].includes(i) })),
      },
    };
  g.window = g;
  g.addEventListener = () => {};
  g.document.addEventListener = () => {};
  vm.createContext(g);
  vm.runInContext(shim, g);
  vm.runInContext(src, g);
  return { g, els, run: (c) => vm.runInContext(c, g) };
}
(async () => {
  const A = phone('127.0.0.1'),
    B = phone('192.168.0.2');
  let n = 0;
  const spin = async (k) => {
    for (let i = 0; i < k; i++) {
      for (const p of [A, B]) {
        p.g.poll && p.g.poll();
        await new Promise((r) => setImmediate(r));
        p.g.tk();
        p.g.fr((n += 16));
      }
      await new Promise((r) => setTimeout(r, 2));
    }
  };
  await spin(3);
  A.els.new.onclick();
  B.els.new.onclick();
  await spin(5);
  console.log('sala:', A.els.who.textContent);
  A.els.ch0.onclick();
  B.els.ch1.onclick();
  A.els.enter.onclick();
  B.els.enter.onclick();
  await spin(8);
  console.log('começou:', A.run('started'), B.run('started'), 'controles:', A.run('$("lobby").hidden'));
  B.run('raw=[1,0]');
  await spin(150);
  console.log('B', A.run('P[1].x'), B.run('P[1].x'));
  process.exit(A.run('started') && B.run('started') ? 0 : 1);
  for (let l = 0; l < 5; l++) {
    A.run('load(' + l + ');P[0].x=RIV[0][0]+2.2;P[0].y=-1');
    await spin(4);
    console.log('fase', l + 1, 'afogando', A.run('!!P[0].dr'));
  }
  A.els.home.onclick();
  await spin(5);
  console.log('pausa', A.run('view.pz'), B.run('view.pz'));
})();
// afogamento nas fases e pausa
setTimeout(async () => {}, 0);
