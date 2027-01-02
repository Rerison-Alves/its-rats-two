const FX = [],
  ringG = new THREE.RingGeometry(0.8, 1, 24);
ringG.rotateX(-Math.PI / 2);
function fx(x, z, drops) {
  const count = drops ? 14 : 1;
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(
      drops ? ball : ringG,
      new THREE.MeshBasicMaterial({
        color: 0xe6fbff,
        transparent: true,
        side: 2,
        depthTest: false,
      }),
    );
    m.position.copy(at(x, z, -0.3));
    m.scale.setScalar(0.2);
    sc.add(m);
    FX.push({
      m,
      t: 0,
      drop: !!drops,
      vx: Math.cos(i * 0.45) * 1.4,
      vz: Math.sin(i * 0.45) * 1.4,
      vy: 2.5 + (i % 3),
    });
  }
}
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
function owlZ(q) {
  const s = zzzSprite();
  q.owl.getWorldPosition(s.position); // o sprite vive na cena: precisa da posição no mundo
  s.position.y += 1.35;
  s.scale.setScalar(0.42);
  sc.add(s);
  ZZZ.push({ s, t: 0, drift: Math.sin(s.position.x + ZZZ.length) * 0.3 });
}
function fxStep(dt) {
  for (let i = ZZZ.length - 1; i >= 0; i--) {
    const z = ZZZ[i];
    z.t += dt;
    z.s.position.y += dt * 0.65;
    z.s.position.x += z.drift * dt;
    z.s.scale.setScalar(0.42 + z.t * 0.16);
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
