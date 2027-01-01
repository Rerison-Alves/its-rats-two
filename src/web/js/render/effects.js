const FX = [],
  ringG = new THREE.RingGeometry(0.8, 1, 24);
ringG.rotateX(-Math.PI / 2);
function fx(x, z, drops, alert = false) {
  const atPos = x && x.isVector3 ? x : at(x, z, -0.3);
  const count = alert ? 10 : drops ? 14 : 1;
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(
      drops && !alert ? ball : ringG,
      new THREE.MeshBasicMaterial({
        color: alert ? (i % 2 ? 0xffe066 : 0xff8c3a) : 0xe6fbff,
        transparent: true,
        side: 2,
        depthTest: false,
      }),
    );
    m.position.copy(atPos);
    if (alert) m.position.y += 0.35;
    m.scale.setScalar(alert ? 0.12 : 0.2);
    sc.add(m);
    FX.push({
      m,
      t: 0,
      drop: !!drops,
      alert,
      vx: alert ? Math.cos((i * 6.2832) / count) * 2.1 : Math.cos(i * 0.45) * 1.4,
      vz: alert ? Math.sin((i * 6.2832) / count) * 2.1 : Math.sin(i * 0.45) * 1.4,
      vy: alert ? 1.6 + (i % 3) * 0.5 : 2.5 + (i % 3),
    });
  }
}
// TODO(Coruja na árvore + partículas): partículas Zzz do sono e anéis de
// despertar da coruja; posição/visibilidade ainda dependem do poleiro atual
// (topo do tronco, não galho de árvore) e não foram testadas em celular real.
// Remover este comentário junto com os TODOs em scenery.js e game-loop.js quando
// a coruja e suas partículas estiverem finalizadas.
const zzzSprite = (() => {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const q = c.getContext('2d');
  q.font = 'bold 60px system-ui, sans-serif';
  q.textAlign = 'center';
  q.textBaseline = 'middle';
  q.lineWidth = 9;
  q.strokeStyle = '#1b3a14';
  q.fillStyle = '#fff6cf';
  q.strokeText('Z', 64, 64);
  q.fillText('Z', 64, 64);
  const tex = new THREE.CanvasTexture(c);
  return () => new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
})();
const ZZZ = [];
function owlZ(q, now) {
  const s = zzzSprite();
  s.position.copy(q.owl.position);
  s.position.x += 0.35;
  s.position.y += 1.1;
  s.scale.setScalar(0.28);
  sc.add(s);
  ZZZ.push({ s, t: 0, drift: Math.sin(now / 500) * 0.35 });
}
function fxStep(dt) {
  for (let i = ZZZ.length - 1; i >= 0; i--) {
    const z = ZZZ[i];
    z.t += dt;
    z.s.position.y += dt * 0.65;
    z.s.position.x += z.drift * dt;
    z.s.scale.setScalar(0.28 + z.t * 0.12);
    z.s.material.opacity = Math.min(1, z.t * 4) * Math.max(0, 1 - z.t / 1.8);
    if (z.t > 1.8) {
      sc.remove(z.s);
      z.s.material.dispose();
      ZZZ.splice(i, 1);
    }
  }
}
const wet = [0, 0],
  ripple = [0, 0],
  wetI = [];
function pose(m, i, st, x, v, now) {
  const u = m.userData,
    t = now / 1000,
    p = v.P[i];
  if (st == 2) {
    if (!wet[i]) {
      fx(p[0], p[2], true);
      fx(p[0], p[2]);
    }
    if (t - ripple[i] > 0.3) {
      ripple[i] = t;
      fx(p[0], p[2]);
    }
  } else if (st == 1) {
    m.rotation.y = -TH(x) + (v.P[1 - i][0] >= x ? 0 : Math.PI);
  } else if (st == 3) {
    if (t - ripple[i] > 0.18) {
      ripple[i] = t;
      const c = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: 0xe8c58a, transparent: true }));
      c.position.copy(m.position);
      c.position.y += 0.5;
      sc.add(c);
      FX.push({ m: c, t: 0.3, drop: true, vx: Math.random() * 2 - 1, vz: Math.random() * 2 - 1, vy: 2 });
    }
  }
  wet[i] = st == 2;
}
