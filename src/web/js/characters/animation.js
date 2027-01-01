function setAnim(u, name, fade = 0.15) {
  if (!u.mixer || !u.clips[name] || u.cur === name) return;
  const next = u.actions[name] || (u.actions[name] = u.mixer.clipAction(u.clips[name])),
    prev = u.cur && u.actions[u.cur],
    once = name == 'Jump_Start' || name == 'Land';
  next.reset();
  next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
  next.clampWhenFinished = once;
  if (prev) next.crossFadeFrom(prev, fade, false);
  else next.setEffectiveWeight(1);
  next.play();
  u.cur = name;
}
function animate(m, i, now, dt, speed, ground, dy, win, state = 0) {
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
  u.dt = dt;
  if (ground && !u.g) u.sq = -0.3;
  if (!ground && u.g && dy > 0) u.sq = 0.28;
  u.g = ground;
  u.sq *= Math.exp(-9 * dt);
  const run = ground ? Math.min(speed / SPEED, 1) : 0;
  u.walk += dt * 16 * run;
  if (!u.mixer) return;
  const loc = u.actions.Locomotion;
  if (loc) loc.timeScale = Math.max(0.35, run);
  if (u.clips.Blink) {
    const b = u.actions.Blink || (u.actions.Blink = u.mixer.clipAction(u.clips.Blink));
    if (t % 3.2 < 0.12) {
      if (!u.blinking) {
        b.reset();
        b.setLoop(THREE.LoopOnce, 1);
        b.clampWhenFinished = true;
        b.play();
        u.blinking = true;
      }
      b.time = t % 3.2;
    } else if (u.blinking) {
      b.stop();
      u.blinking = false;
    }
  }
  let want;
  if (state == 2) want = 'Drown';
  else if (state == 1) want = 'Rope_Hang';
  else if (state == 3) want = 'Gnaw_Tree';
  else if (state == 4) want = 'Push_Wheel';
  else if (fly && (solo || window.RATOS_WEB)) want = 'Fly_Hover';
  else if (win) want = 'Victory';
  else if (!ground)
    want =
      dy > 0 &&
      (u.cur != 'Jump_Start' || (u.actions.Jump_Start?.time || 0) < u.clips.Jump_Start.duration)
        ? 'Jump_Start'
        : 'Fall';
  else if (u.sq < -0.06) want = 'Land';
  else want = run > 0.05 ? 'Locomotion' : started || solo ? 'Idle' : 'Lobby_Idle';
  setAnim(u, want, want == 'Jump_Start' || want == 'Land' ? 0.06 : 0.15);
  u.mixer.update(dt);
}
