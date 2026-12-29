const FX = [],
  ringG = new THREE.RingGeometry(0.8, 1, 24);
ringG.rotateX(-Math.PI / 2);
function fx(x, z, drops) {
  for (let i = 0; i < (drops ? 14 : 1); i++) {
    const m = new THREE.Mesh(
      drops ? ball : ringG,
      new THREE.MeshBasicMaterial({ color: 0xe6fbff, transparent: true, side: 2 }),
    );
    at(x, z, -0.3, m.position);
    sc.add(m);
    FX.push({ m, t: 0, drop: drops, vx: Math.cos(i * 0.45) * 1.4, vz: Math.sin(i * 0.45) * 1.4, vy: 2.5 + (i % 3) });
  }
}
const wet = [0, 0],
  ripple = [0, 0],
  wetI = [];
function pose(m, i, st, x, v, now) {
  const u = m.userData,
    t = now / 1000,
    p = v.P[i];
  u.body.position.x = 0;
  if (st == 2) {
    if (!wet[i]) {
      fx(p[0], p[2], true);
      fx(p[0], p[2]);
    }
    if (t - ripple[i] > 0.3) {
      ripple[i] = t;
      fx(p[0], p[2]);
    }
    u.body.position.y = -0.12 + Math.sin(t * 9) * 0.14;
    u.body.rotation.z = 0.5 + Math.sin(t * 7) * 0.25;
    u.body.rotation.y = Math.sin(t * 5) * 0.5;
    u.arms.forEach((a, n) => (a.rotation.z = 2.4 + Math.sin(t * 18 + n * 3.14)));
    u.head.rotation.z = 0.45;
    u.eyes.forEach((e) => (e.scale.y = 0.02));
  } else if (st == 1) {
    m.rotation.y = -TH(x) + (v.P[1 - i][0] >= x ? 0 : Math.PI);
    u.body.rotation.set(0, 0, 1.05);
    u.body.position.set(0.4, 0, 0);
    u.feet.forEach((f, n) => {
      f.rotation.z = -0.6 + Math.sin(t * 7 + n * 3.14) * 0.5;
      f.position.y = 0.16 + Math.max(0, Math.sin(t * 7 + n * 3.14)) * 0.1;
    });
    u.arms.forEach((a) => (a.rotation.z = 2.5));
    u.head.rotation.z = -0.3;
  }
  if (st == 3) {
    u.body.rotation.z = -0.55;
    u.head.rotation.z = Math.sin(now / 45) * 0.3;
    u.arms.forEach((a) => (a.rotation.z = 1.5));
    if (t - ripple[i] > 0.18) {
      ripple[i] = t;
      const c = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: 0xe8c58a, transparent: true }));
      c.position.copy(m.position);
      c.position.y += 0.5;
      sc.add(c);
      FX.push({ m: c, t: 0.3, drop: true, vx: Math.random() * 2 - 1, vz: Math.random() * 2 - 1, vy: 2 });
    }
  }
  if (st == 4) {
    u.body.rotation.z = -0.3;
    u.feet.forEach((f, n) => (f.rotation.z = Math.sin(t * 20 + n * 3.14)));
    u.arms.forEach((a, n) => (a.rotation.z = 1.2 + Math.sin(t * 20 + n * 3.14) * 0.8));
    u.body.position.y = Math.abs(Math.sin(t * 20)) * 0.08;
  }
  if (st != 1) u.feet.forEach((f) => (f.position.y = 0.16));
  wet[i] = st == 2;
}
