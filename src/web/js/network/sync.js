const snap = () => ({
  cur,
  got,
  P: P.map((p) => [R(p.x), R(p.y), R(p.z), R(p.a), +p.g, p.dr ? 2 : p.cl > 0 ? 1 : p.act || 0]),
  I: I.map((t) => [R(t.x), R(t.y), R(t.z), t.h]),
  B: B.map((b) => [R(b.x), R(b.y)]),
  U: U.map((u) => R(u.a)),
  S: S.map((s) => s.t),
  M: M.map((m) => R(m.y)),
  T: [tie, R(len)],
  win: win > 0,
  done,
  pz: input.some((q) => q.p),
  ST,
});
function tick() {
  const now = performance.now(),
    dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  const all = (room ? room.peers() : [])
    .filter((p) => p.presence.t > 0)
    .sort((x, y) => !!y.presence.host - !!x.presence.host || x.presence.t - y.presence.t)
    .slice(0, 2);
  const two = all.length > 1 && all.every((p) => p.presence.ready) && all[0].presence.ch != all[1].presence.ch,
    pl = all,
    mine = all.some((p) => p.sameTab),
    host = two && all[0].sameTab;
  names = [];
  all.forEach((p) => {
    if (p.presence.ch != null) names[p.presence.ch] = String(p.presence.name).slice(0, 14);
  });
  if (solo) names = [];
  if (!$('lobby').hidden) {
    $('who').textContent =
      all.length < 2
        ? '⏳ Esperando o segundo jogador… (1 de 2)'
        : all.map((p) => p.presence.name + (p.presence.ready ? ' ✔ pronto' : ' escolhendo')).join('  •  ') +
          (all.every((p) => p.presence.ready) && !two ? ' — escolham ratinhos diferentes' : '');
    [0, 1].forEach((i) => {
      const b = $('ch' + i),
        t =
          (i ? 'Lila' : 'Nino') +
          '\n' +
          (all
            .filter((p) => p.presence.ch === i)
            .map((p) => p.presence.name)
            .join(' e ') || 'livre');
      if (b.innerText !== t) b.innerText = t;
      b.classList.toggle('sel', ch === i);
    });
    $('enter').textContent = ch === null ? 'Escolha um ratinho' : ready ? '✔ Pronto (tocar para mudar)' : 'Pronto!';
  }
  if (two && mine && !started && !$('lobby').hidden) {
    started = true;
    solo = false;
    load(all[0].presence.lv || 0);
    seen = {};
    $('lobby').hidden = true;
  }
  if (started && all.length < 2) {
    started = false;
    ready = false;
    $('lobby').hidden = false;
    push();
  }
  document.body.classList.toggle('play', started || solo);
  const me = ch ?? 0,
    w = k.f,
    v0 = k.s,
    c = Math.cos(yaw - TH(P[me].x)),
    s = Math.sin(yaw - TH(P[me].x));
  k.f = R(raw[0] * c - raw[1] * s);
  k.s = R(raw[0] * s + raw[1] * c);
  if (w != k.f || v0 != k.s) push();
  let v;
  if (started && !host) {
    const st = pl[0].presence.st;
    if (st && LV[st.cur]) {
      if (st.cur != cur) {
        load(st.cur);
        myK = -1;
      }
      B.forEach((b, i) => ([b.x, b.y] = st.B[i]));
      U.forEach((u, i) => (u.a = st.U[i]));
      M.forEach((m, i) => (m.y = st.M[i]));
      [tie, len] = st.T;
      ST = st.ST || ST;
      I.forEach((t, i) => ([t.x, t.y, t.z, t.h] = st.I[i]));
      P.forEach((p, i) => (p.h = I.find((t) => t.h == i) || null));
      const p = P[me],
        o = P[1 - me];
      [o.x, o.y, o.z] = st.P[1 - me];
      o.g = !!st.P[1 - me][4];
      const K = st.K;
      if (K && K.id !== myK) {
        myK = K.id;
        [p.x, p.y, p.z] = K.p;
        p.vy = K.vy;
        p.g = false;
        p.dr = 0;
        p.cp = K.cp.slice();
      }
      if (myK >= 0 && !st.win && !st.pz) {
        const cmd = { f: k.f, s: k.s, up: k.up, h: k.h, jq: k.j > seenJ };
        const go = () => (fly && window.RATOS_WEB ? flyStep(p, cmd, dt / 2) : move(p, me, cmd, dt / 2));
        if (owlHolds(ST, me)) owlPin();
        else {
          go();
          go();
          input[me].h = k.h;
          input[1 - me].h = st.h;
          const keep = [o.x, o.y, o.z];
          rope(dt);
          [o.x, o.y, o.z] = keep;
        }
      }
      const oi = { ub: U, ua: U, m2: M, g: S }[p.on];
      room.presence({
        me: {
          ep: myK,
          cur,
          x: p.x,
          y: p.y,
          z: p.z,
          a: p.a,
          g: +p.g,
          vy: p.vy,
          on: p.on,
          oi: oi ? oi.indexOf(p.q) : -1,
          dr: p.dr || 0,
          cl: p.cl || 0,
          hit: p.hit || 0,
        },
      });
      v = { ...st, P: st.P.slice() };
      v.P[me] = [p.x, p.y, p.z, p.a, +p.g, p.dr ? 2 : p.cl > 0 ? 1 : st.P[me][5]];
    }
  } else if (started || solo) {
    if (host)
      pl.forEach((p) => {
        const i = p.presence.ch,
          n = p.presence.in || {},
          o = seen[p.peer] || n,
          q = input[i];
        q.f = n.f;
        q.s = n.s;
        q.h = n.h;
        q.p = n.p;
        if (n.j > o.j) q.jq = true;
        if (n.a > o.a) q.aq = true;
        if (n.t > o.t) q.tq = true;
        if (n.c > o.c) q.cq = true;
        if (n.z > o.z) {
          if (done) load(0);
          else reset();
        }
        seen[p.peer] = n;
      });
    else {
      const q = input[me];
      q.f = k.f;
      q.s = k.s;
      q.h = k.h;
      q.up = k.up;
      q.p = k.p;
      for (const n of ['j', 'a', 't', 'c']) if (k[n] > (sent[n] || 0)) q[n + 'q'] = true;
      if (k.z > (sent.z || 0)) reset();
      sent = { ...k };
    }
    remote = host ? pl[1].presence.ch : -1;
    const mk = () => {
      const p = P[remote];
      kickP = P;
      kick = { id: ++KID, p: [p.x, p.y, p.z], vy: p.vy, cp: p.cp.slice() };
    };
    let before = null;
    if (host) {
      if (!kick || kickP !== P) {
        mk();
        lastHit = 0;
      }
      const r = pl[1].presence.me,
        p = P[remote];
      if (r && r.ep === kick.id && r.cur === cur) {
        if (p.dr && !r.dr && p.h) {
          const t = p.h;
          t.h = -1;
          [t.x, t.y, t.z] = t.s || t.o;
          p.h = null;
        }
        p.x = r.x;
        p.y = r.y;
        p.z = r.z;
        p.a = r.a;
        p.vy = r.vy;
        p.g = !!r.g;
        p.on = r.on;
        p.q = ({ ub: U, ua: U, m2: M, g: S }[r.on] || [])[r.oi];
        p.dr = r.dr;
        p.cl = r.cl;
        if (r.hit > lastHit && p.q && r.on == 'g') fire(p.q, Math.sign(p.x - p.q.x));
        lastHit = r.hit;
      }
      before = [p.x, p.y, p.z, p.vy];
    }
    if (!input.some((q) => q.p)) {
      step(dt / 2);
      step(dt / 2);
    }
    if (before) {
      const p = P[remote];
      if (kickP !== P || p.x !== before[0] || p.y !== before[1] || p.z !== before[2] || p.vy !== before[3]) mk();
    }
  }
  seenJ = k.j;
  v = v || snap();
  if (host && started) room.presence({ st: { ...snap(), K: kick, h: input[pl[0].presence.ch]?.h } });
  view = { ...v, me };
  if (started) {
    const n = v.got.filter((x) => x).length,
      sv = SAVE();
    if (v.cur > (sv.max || 0) || n > ((sv.nuts || {})[v.cur] || 0))
      put_({
        max: Math.max(sv.max || 0, v.cur),
        nuts: { ...sv.nuts, [v.cur]: Math.max(n, (sv.nuts || {})[v.cur] || 0) },
      });
  }
  $('msg').textContent =
    !started && !solo
      ? ''
      : v.pz
        ? '⏸ Pausado'
        : v.done
          ? 'Fim! 💕'
          : v.win
            ? 'Fase concluída! 🧀'
            : LV[v.cur].n +
              ' · ' +
              Math.max(1, LV[v.cur].c.filter((a) => v.P[me][0] >= a).length) +
              '/10 · 🌰 ' +
              v.got.filter((x) => x).length +
              '/' +
              v.got.length;
}
