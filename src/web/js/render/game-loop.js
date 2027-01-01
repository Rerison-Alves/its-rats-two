function owlAnim(q, name, loop = true, fade = 0.12) {
  if (!q.mixer || !q.clips[name] || q.cur == name) return;
  const next = q.actions[name] || (q.actions[name] = q.mixer.clipAction(q.clips[name])),
    prev = q.cur && q.actions[q.cur];
  next.reset();
  next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
  next.clampWhenFinished = !loop;
  if (prev) next.crossFadeFrom(prev, fade, false);
  else next.setEffectiveWeight(1);
  next.play();
  q.cur = name;
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - prev) / 1000, 0.05) || 0.016;
  prev = now;
  const v = view;
  if (!v) return;
  const lob = !$('lobby').hidden || !$('menu').hidden || !$('joinscr').hidden;
  if (v.cur != shown) {
    build(v.cur);
    cam.position.copy(at(-4, 3, 3));
  }
  time.value = now / 1000;
  v.P.forEach(([x, y, z, a, gr, st], i) => {
    const m = mice[i],
      o = m.position.clone();
    m.visible = shade[i].visible = lob || !(solo && i != v.me);
    if (lob) {
      place(m, 3, 0, i ? 4.3 : 1.7);
      m.rotation.y += Math.PI + (i ? -0.3 : 0.3);
      animate(m, i, now, dt, 0, true, 0, false, 0);
      return;
    }
    at(x, z, y, want);
    if (o.distanceTo(want) > 2) m.position.copy(want);
    else m.position.lerp(want, 1 - Math.exp(-(i == v.me ? 30 : 14) * dt));
    const r = a - TH(x),
      da = Math.atan2(Math.sin(r - m.rotation.y), Math.cos(r - m.rotation.y));
    m.rotation.y += da * (1 - Math.exp(-16 * dt));
    animate(
      m,
      i,
      now,
      dt,
      Math.hypot(m.position.x - o.x, m.position.z - o.z) / dt,
      !!gr,
      m.position.y - o.y,
      v.win,
      st,
    );
    pose(m, i, st, x, v, now);
    shade[i].position.set(m.position.x, gr ? m.position.y + 0.04 : Math.max(ground(x), 0) + 0.04, m.position.z);
  });
  U_.p0.value.copy(mice[0].position);
  U_.p1.value.copy(mice[1].position);
  v.B.forEach(([x, y], i) => {
    if (!logs[i]) return;
    const [o, r] = logs[i];
    place(o, x, y, 3);
    r.rotation.z = -x / 0.55;
  });
  v.U.forEach(
    (u, i) =>
      pulls[i] &&
      pulls[i].forEach(([q, ropes], j) => {
        const hh = j ? u : 4.2 - u;
        q.position.y = hh;
        ropes.forEach((r) => {
          r.scale.y = 6.5 - hh;
          r.position.y = (6.5 + hh) / 2;
        });
      }),
  );
  v.S.forEach((t, i) => saws[i] && (saws[i].rotation.z += (-t * 0.14 - saws[i].rotation.z) * 0.2));
  v.M.forEach((y, i) => {
    const q = pads[i];
    if (!q) return;
    if (!q.userData.f) {
      q.position.y = y + Math.sin(now / 600 + i) * 0.02;
      q.rotation.z = y < -0.03 ? Math.sin(now / 90) * 0.08 : 0;
      return;
    }
    const u = q.userData;
    if (y < -0.05 && !u.t) {
      u.t = 0.001;
      const m_ = LV[v.cur].m[i];
      fx(m_[0], 3, true);
    }
    if (u.t) u.t += dt;
    if (y > -0.02 && u.t > 1) u.t = 0;
    q.children.forEach((b) => {
      const d = b.userData,
        k_ = Math.max(0, (u.t || 0) - d.d),
        fall = Math.min(3, k_ * k_ * 5);
      b.position.y = THREE.MathUtils.lerp(b.position.y, -0.1 - fall, 0.5);
      b.rotation.set(d.r * fall * 0.8, d.r * fall * 0.4, d.r * fall * 1.6);
    });
  });
  const S_ = v.ST;
  if (S_ && X) {
    S_.t.forEach(([g_, f], i) => {
      const t_ = X.t[i];
      if (!t_) return;
      t_.pv.rotation.z = (-f * f * Math.PI) / 2 + (f ? 0 : g_ ? Math.sin(now / 40) * 0.02 : 0);
      t_.pv.position.y = f * 0.1;
      t_.notch.scale.x = t_.notch.scale.z = 0.46 - g_ * 0.2;
    });
    S_.g.forEach((g_, i) => {
      const d = X.g[i];
      if (!d) return;
      d.bars.position.y = g_ * 3.2;
      d.wheels.forEach((w, j) => {
        const busy = v.P.some((p_) => p_[5] == 4 && Math.abs(p_[0] - LV[v.cur].gw[i] - [2.5, 9.5][j]) < 1.2);
        if (busy) w.rotation.z -= dt * 7;
      });
    });
    // TODO(Coruja na árvore + partículas): estados de sono/despertar e voo da
    // coruja GLB; olhos fechados e emissão de Zzz dependem do esqueleto/rig do
    // GLB atual, e o voo ainda usa a trajetória antiga do tronco. Validar em
    // celular. Remover este comentário junto com o TODO em scenery.js e effects.js
    // quando a coruja estiver de fato empoleirada num galho de árvore.
    X.o.forEach((q) => {
      const t = now / 1000 + q.phase,
        cycle = (S_.o + q.phase) % 8.5,
        watch = cycle > 3.6 && cycle < 6,
        warn = cycle > 3.1 && cycle <= 3.6,
        sleeping = !q.flight && q.t <= 0 && q.awake <= 0 && !watch && !warn;
      q.owl.rotation.y = Math.PI / 2 + (watch ? 0.12 : Math.sin(t * 0.35) * 0.08);
      if (S_.c > q.seen && Math.abs(v.P[v.me][0] - q.x) < 9) {
        q.t = 1;
        q.flight = true;
        q.awake = 1;
      }
      q.seen = S_.c;
      q.t = Math.max(0, q.t - dt);
      q.awake = Math.max(0, q.awake - dt);
      const sw = Math.sin((1 - q.t) * Math.PI) * (q.t > 0 ? 1 : 0);
      q.owl.position.copy(q.perch).add(want.set(-sw * 4, -sw * 2.4, -sw * 4.2));
      if (q.mixer) {
        let clip, loop = true;
        if (q.t > 0) {
          const elapsed = 1 - q.t;
          clip = elapsed < 0.18 ? 'Owl_Takeoff' : q.t > 0.18 ? 'Owl_Swoop' : 'Owl_Return';
          loop = clip == 'Owl_Swoop';
        } else if (q.flight) {
          clip = 'Owl_Land';
          loop = false;
          const action = q.actions.Owl_Land;
          if (action && action.time >= q.clips.Owl_Land.duration) q.flight = false;
        } else if (q.awake > 0) {
          clip = 'Owl_Watch';
        } else if (watch) {
          clip = 'Owl_Watch';
          if (q.cur != 'Owl_Watch') {
            q.alertFx = 1;
            fx(q.owl.position, 0, false, true);
          }
        } else if (warn) {
          clip = 'Owl_Alert';
          loop = false;
        } else clip = 'Owl_Idle';
        owlAnim(q, clip, loop, clip == 'Owl_Idle' || clip == 'Owl_Watch' ? 0.18 : 0.08);
        if (!sleeping && clip != 'Owl_Watch' && clip != 'Owl_Alert' && now >= (q.blinkAt || 0)) {
          const blink = q.actions.Owl_Blink || (q.actions.Owl_Blink = q.mixer.clipAction(q.clips.Owl_Blink));
          blink.reset();
          blink.setLoop(THREE.LoopOnce, 1);
          blink.clampWhenFinished = true;
          blink.play();
          q.blinkAt = now + 3200;
        }
        q.mixer.update(dt);
        if (sleeping) {
          const eyes = q.model.getObjectByName('eye_L'),
            right = q.model.getObjectByName('eye_R');
          if (eyes) eyes.scale.setScalar(0.05);
          if (right) right.scale.setScalar(0.05);
          if (now >= (q.zzz || 0)) {
            owlZ(q, now);
            q.zzz = now + 1400;
          }
        }
      }
    });
  }
  snd(v, now);
  nuts.forEach((o, i) => {
    o.visible = !v.got[i];
    o.rotation.y = now / 500;
  });
  leavesW.forEach(([m, x, y, p, hh, z]) => {
    at(y - ((now / 90 + p * 7) % (y - x)), z, hh, m.position);
    m.rotation.z = now / 100 + p;
  });
  v.I.forEach(([x, y, z, hd], i) => {
    if (!items[i]) return;
    if (hd < 0) at(x, z, y, items[i].position);
    else {
      const m = mice[hd],
        a = m.rotation.y;
      items[i].position.set(m.position.x - Math.cos(a) * 0.42, m.position.y + 0.45, m.position.z + Math.sin(a) * 0.42);
    }
  });
  ropeM.visible = !!v.T[0] && !lob;
  if (ropeM.visible) {
    const a = mice[0].position,
      d = want.copy(mice[1].position).sub(a),
      n = d.length() || 0.01;
    ropeM.position.copy(a).addScaledVector(d, 0.5);
    ropeM.position.y += 0.4;
    ropeM.scale.y = n;
    ropeM.quaternion.setFromUnitVectors(up, d.divideScalar(n));
  }
  const p = lob ? at(3, 3, 0, tmp) : mice[v.me].position,
    x = v.P[v.me][0],
    z = v.P[v.me][2],
    hh = Math.max(p.y, 0),
    k2 = 1 - Math.exp(-8 * dt);
  if (lob) {
    yaw = TH(3);
    const off = $('lobby').hidden ? -1.6 : 0;
    cam.position.copy(at(-0.6, 3 + off, 1.7));
    look.copy(at(3, 3 + off, 0.6));
  } else {
    const tg = TH(x) + camYaw;
    yaw += Math.atan2(Math.sin(tg - yaw), Math.cos(tg - yaw)) * k2;
    const dist = 4.5,
      c = Math.cos(camPitch) * dist,
      dy = Math.sin(camPitch) * dist + 0.25,
      t = TH(x),
      ca = Math.cos(yaw - t),
      sa = Math.sin(yaw - t),
      [za, zb] = zr(x);
    let cx = x - ca * c,
      cz = Math.max(za - 0.8, Math.min(zb + 0.8, z - sa * c));
    // a câmera fica sempre do mesmo lado das paredes de degrau que o ratinho
    for (const w of WALLS) {
      const side = Math.sign(x - w.x);
      if (side && (cx - w.x) * side < 0.9) cx = w.x + side * Math.min(0.9, Math.abs(x - w.x) + 0.1);
    }
    const cy = Math.max(
      hh + dy,
      groundAt(cx, cz) + 1.1,
      Math.max(ground(Math.max(0, Math.min(W, x - 4))), 0) + 1.8,
    );
    want.copy(at(cx, cz, cy));
    cam.position.lerp(want, k2);
    const ct = Math.cos(t),
      st = Math.sin(t),
      dx = cam.position.x - p.x,
      dz = cam.position.z - p.z;
    cam.position.y = Math.max(cam.position.y, groundAt(x + dx * ct + dz * st, z - dx * st + dz * ct) + 0.9);
    for (const w of WALLS) {
      const side = Math.sign(x - w.x);
      if (!side) continue;
      const wh = TH(w.x),
        wn = Math.cos(wh),
        wm = Math.sin(wh),
        q = at(w.x, z, 0, tmp),
        d = ((cam.position.x - q.x) * wn + (cam.position.z - q.z) * wm) * side;
      if (d < 0.5) {
        cam.position.x += wn * side * (0.5 - d);
        cam.position.z += wm * side * (0.5 - d);
      }
    }
    look.lerp(want.set(p.x + Math.cos(yaw) * 1.5, hh + 0.8, p.z + Math.sin(yaw) * 1.5), k2);
  }
  cam.lookAt(look);
  sun.position.set(p.x + 8, hh + 14, p.z - 7);
  sun.target.position.copy(p);
  pollen.visible = false;
  if (FF) FF.position.y = Math.sin(now / 900) * 0.15;
  sky.position.copy(cam.position);
  birds.forEach((b, i) => {
    const t = now / 5000 + i * 0.9;
    b.position.set(
      cam.position.x + Math.cos(t) * (14 + i),
      cam.position.y + 6 + i * 0.3,
      cam.position.z + Math.sin(t) * (14 + i),
    );
    b.rotation.y = -t - 1.57;
    b.scale.z = 0.4 + Math.abs(Math.sin(now / 120 + i));
  });
  for (let i = FX.length - 1; i >= 0; i--) {
    const f = FX[i];
    f.t += dt;
    if (f.alert) {
      f.m.position.x += f.vx * dt;
      f.m.position.z += f.vz * dt;
      f.m.position.y += f.vy * dt;
      f.m.scale.setScalar(0.12 + f.t * 0.85);
    } else if (f.drop) {
      f.vy -= 12 * dt;
      f.m.position.x += f.vx * dt;
      f.m.position.z += f.vz * dt;
      f.m.position.y += f.vy * dt;
      f.m.scale.setScalar(0.06);
    } else f.m.scale.setScalar(0.2 + f.t * 1.6);
    f.m.material.opacity = 1 - f.t;
    if (f.t > 1) {
      sc.remove(f.m);
      f.m.material.dispose();
      FX.splice(i, 1);
    }
  }
  fxStep(dt);
  v.I.forEach(([ix, iy, iz, hd], i) => {
    const w = hd < 0 && iy < -0.35;
    if (w && !wetI[i]) {
      fx(ix, iz, true);
      fx(ix, iz);
    }
    wetI[i] = w;
  });
  const on = (started || solo) && !v.pz,
    me = v.P[v.me],
    near = v.I.findIndex((t) => t[3] < 0 && Math.hypot(t[0] - me[0], t[2] - me[2]) < 1.6 && Math.abs(t[1] - me[1]) < 1),
    hold = v.I.some((t) => t[3] == v.me);
  const tag = (id, show, pos, dy) => {
    const b = $(id);
    b.style.display = show ? 'block' : 'none';
    if (!show) return;
    tmp.copy(pos);
    tmp.y += dy;
    tmp.project(cam);
    b.style.left = ((tmp.x + 1) * innerWidth) / 2 + 'px';
    b.style.top = ((1 - tmp.y) * innerHeight) / 2 + 'px';
  };
  tag('pick', on && near >= 0 && items[near], items[near]?.position || p, 0.9);
  tag('drop', on && near < 0 && hold, mice[v.me].position, 1.8);
  OPT();
  GX.draw(now);
}
