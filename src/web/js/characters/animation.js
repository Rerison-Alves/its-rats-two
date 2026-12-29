function animate(m, i, now, dt, speed, ground, dy, win) {
  const u = m.userData,
    t = now / 1000 + i * 1.7,
    name = names[i] || '';
  if (u.name !== name) {
    u.name = name;
    const q = u.c.getContext('2d');
    q.clearRect(0, 0, 256, 64);
    q.font = 'bold 34px system-ui';
    q.textAlign = 'center';
    q.lineWidth = 7;
    q.strokeStyle = '#3a1f10';
    q.fillStyle = '#fff';
    q.strokeText(name, 128, 44);
    q.fillText(name, 128, 44);
    u.tx.needsUpdate = true;
  }
  if (ground && !u.g) u.sq = -0.3;
  if (!ground && u.g && dy > 0) u.sq = 0.28;
  u.g = ground;
  u.sq *= Math.exp(-9 * dt);
  const run = ground ? Math.min(speed / SPEED, 1) : 0;
  u.walk += dt * 16 * run;
  const sw = Math.sin(u.walk) * run,
    breath = Math.sin(t * 2.5) * 0.025 * (1 - run);
  u.body.scale.set(1 - u.sq * 0.5, 1 + u.sq + breath, 1 - u.sq * 0.5);
  u.body.position.y = Math.abs(Math.cos(u.walk)) * 0.07 * run + (win ? Math.abs(Math.sin(t * 9)) * 0.4 : 0);
  u.body.rotation.y = win ? t * 7 : 0;
  u.body.rotation.z = ground ? -0.18 * run : dy > 0 ? 0.2 : -0.2;
  u.feet.forEach((f, n) => (f.rotation.z = ground ? sw * (n ? -1 : 1) * 0.9 : -0.7));
  u.arms.forEach((a, n) => {
    a.rotation.z = win ? 2.6 : ground ? -sw * (n ? -1 : 1) : 1.8;
    a.rotation.x = ground ? 0 : (n ? -1 : 1) * 0.5;
  });
  u.head.rotation.z = 0.1 * run + breath;
  u.head.rotation.y = run ? 0 : Math.sin(t * 0.7) * 0.3;
  u.ears.forEach(
    (e, n) => (e.rotation.x = Math.sin(u.walk * 2 + n) * 0.15 * run + (t % 4 < 0.2 ? Math.sin(t * 40) * 0.25 : 0)),
  );
  u.tail.rotation.y = Math.sin(t * 3 + u.walk) * 0.45;
  u.tail.rotation.z = ground ? 0 : -0.6;
  u.eyes.forEach((e) => (e.scale.y = t % 3.2 < 0.12 ? 0.008 : 0.07));
}
