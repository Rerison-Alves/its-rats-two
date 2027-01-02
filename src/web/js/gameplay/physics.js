const zr = (x) => {
  const q = LV[cur].al.find((q) => x > q[0] + 0.3 && x < q[1] - 0.3);
  return q ? (q[2] ? [0.4, 10] : [-4, 5.6]) : [0.4, 5.6];
};
// coruja (física e animação usam os mesmos tempos): dorme, abre os olhos e vigia
const OWL_IDLE = 2, // Owl_Idle: olhos fechados, cabeceada
  OWL_WATCH_DUR = 5, // Owl_Watch: olhos abertos, viradas de cabeça
  OWL_CYCLE = OWL_IDLE + OWL_WATCH_DUR,
  OWL_WATCH = OWL_IDLE, // a partir daqui ela percebe quem se mexer
  OWL_WARN = 0.35; // os olhos abrem este tempo antes
  OWL_SPOT = 0.7, // segundos se mexendo à vista até a barra encher e vir o bote
  OWL_CALM = 3.5, // segundos para a barra cheia esvaziar
  OWL_GRAB = 0.55, // bote: do galho até o ratinho
  OWL_GONE = 2.8, // ela já sumiu com ele: o ratinho reaparece
  OWL_BACK = 4.4; // a coruja está de volta no galho
// o ratinho i está nas garras de alguma coruja?
const owlHolds = (st, i) => !!st?.cap.some((c) => c && c.t < OWL_GONE && c.i === i);
// alerta e captura; um item de al/cap por coruja da fase
function owlStep(dt) {
  const watch = ST.o % OWL_CYCLE > OWL_WATCH;
  L.ow.forEach((a, j) => {
    let c = ST.cap[j];
    if (c) {
      const held = c.t < OWL_GONE;
      c.t += dt;
      if (held && c.t >= OWL_GONE) {
        const p = P[c.i];
        p.x = a + 1;
        p.y = 1.6;
        p.z = 3;
        p.vy = 0;
      }
      if (c.t >= OWL_BACK) ST.cap[j] = null;
      return;
    }
    const seen = watch
      ? P.findIndex(
          (p, i) => p.x > a + 2 && p.x < a + 10 && (Math.abs(input[i].f) + Math.abs(input[i].s) > 0.1 || !p.g),
        )
      : -1;
    ST.al[j] = Math.max(0, Math.min(1, ST.al[j] + (seen >= 0 ? dt / OWL_SPOT : -dt / OWL_CALM)));
    if (seen >= 0 && ST.al[j] >= 1) {
      const p = P[seen];
      ST.cap[j] = { i: seen, t: 0, p: [p.x, p.y, p.z] };
      ST.al[j] = 0;
      tie = 0; // a corda arrebenta: senão o parceiro seria arrastado junto
    }
  });
}
// quem está preso fica onde foi pego (o voo é só desenho)
function owlPin() {
  ST.cap.forEach((c) => {
    if (!c || c.t >= OWL_GONE) return;
    const p = P[c.i];
    [p.x, p.y, p.z] = c.p;
    p.vy = p.dr = 0;
    p.g = false;
  });
}
let ST,
  fly = 0,
  remote = -1,
  KID = 0,
  kick = null,
  kickP = null,
  myK = -1,
  lastHit = 0,
  got = [],
  cur = 0,
  L,
  W = 0,
  P,
  I,
  B,
  U,
  S,
  M,
  tie = 0,
  len = 4.5,
  win = 0,
  done = false;
const input = [{}, {}];
const ground = (x) => {
  let a = 0;
  if (x < 0) return 9;
  for (const [n, h, b] of L.s) {
    if (x < a + n) return h + (b ? b * Math.sin((Math.PI * (x - a)) / n) ** 2 : 0);
    a += n;
  }
  return 9;
};
const spawn = (i) => ({ x: 1.5, y: 0, z: i ? 4 : 2, vy: 0, g: false, a: 0, h: null, cp: [1.5, 0] });
function load(n) {
  cur = n;
  L = LV[n];
  W = L.s.reduce((a, s) => a + s[0], 0);
  P = [spawn(0), spawn(1)];
  got = L.no.map(() => 0);
  I = L.p.map(([x, y, q], i) => {
    const z = q ?? 2.2 + (i % 2) * 1.6;
    y = Math.max(y, ground(x));
    return { x, y, z, vy: 0, h: -1, o: [x, y, z] };
  });
  B = (L.l || []).map(([x, y, light]) => ({ x, y, vy: 0, light }));
  U = (L.u || []).map((x) => ({ x, a: 2.1 }));
  S = L.g.map((x) => ({ x, t: 0 }));
  M = L.m.map(([x, h, f, z]) => ({ x, h, f, z: z ?? 3, y: 0, t: 0 }));
  ST = { t: L.gt.map(() => [0, 0]), g: L.gw.map(() => 0), o: 0, al: L.ow.map(() => 0), cap: L.ow.map(() => null) };
  tie = 0;
  len = 4.5;
  done = false;
  win = 0;
}
// apoio mais alto sob (x,y)
function floor(x, y, r, i, z) {
  let f = [Math.max(ground(x - r), ground(x + r)), 't'];
  const up = (top, type, q) => {
    if (top > f[0] && y >= top - 0.35) f = [top, type, q];
  };
  for (const b of B) if (Math.abs(x - b.x) < 0.5 + r) up(b.y + 1.1, 'l', b);
  for (const u of U) {
    if (Math.abs(x - u.x) < 1 + r) up(4.2 - u.a, 'ub', u);
    if (Math.abs(x - u.x - 2.2) < 1 + r) up(u.a, 'ua', u);
  }
  for (const s of S) if (Math.abs(x - s.x) < 2) up(0.45, 'g', s);
  for (const m of M) if (Math.abs(x - m.x) < m.h && (m.f || Math.abs(z - m.z) < 1.15)) up(m.y, 'm2', m);
  L.gt.forEach((g, k) => {
    if (ST.t[k][1] >= 1 && x > g.e - 0.4 && x < g.e + 6.4 && Math.abs(z - 3) < 0.9) up(0.3, 'tr');
  });
  if (i >= 0) {
    const o = P[1 - i];
    if (Math.abs(x - o.x) < 0.65 && Math.abs(P[i].z - o.z) < 0.65) up(o.y + 0.9, 'm');
  }
  return f;
}
function fire(s, side) {
  P.forEach((q) => {
    if (q.on == 'g' && q.q == s && (q.x - s.x) * side < 0) {
      q.vy = 18;
      q.g = false;
      q.y += 0.4;
      s.t = side;
    }
  });
}
function move(p, i, k, dt) {
  p.cl = Math.max(0, (p.cl || 0) - dt);
  if (p.y < -3) {
    [p.x, p.y] = p.cp;
    p.vy = 0;
  } else if (ground(p.x) >= 0 && p.y < ground(p.x) - 0.4) {
    p.y = ground(p.x);
    p.vy = 0;
  }
  if (p.y <= -0.7 && ground(p.x) < 0) {
    p.y = -0.7;
    p.vy = 0;
    p.g = false;
    p.dr = (p.dr || 0) + dt;
    if (p.dr > 1.8) {
      if (p.h) {
        const t = p.h;
        t.h = -1;
        [t.x, t.y, t.z] = t.s || t.o;
        p.h = null;
      }
      [p.x, p.y] = p.cp;
      p.dr = 0;
    }
    return;
  }
  p.dr = 0;
  let f = +k.f || 0,
    s = +k.s || 0;
  const m = Math.max(1, Math.hypot(f, s));
  f /= m;
  s /= m;
  if (f || s) {
    p.a = Math.atan2(-s, f);
    const nx = p.x + f * SPEED * dt,
      e = nx + Math.sign(f) * 0.45;
    const [a0, a1] = zr(nx);
    if (
      p.z >= a0 &&
      p.z <= a1 &&
      !L.gw.some(
        (a, q) => ST.g[q] < 0.85 && Math.abs(nx - a - 6) < 0.5 && Math.abs(nx - a - 6) < Math.abs(p.x - a - 6),
      ) &&
      ground(e) <= p.y + 0.25 &&
      !B.some(
        (b) =>
          Math.abs(nx - b.x) < 0.8 && Math.abs(nx - b.x) < Math.abs(p.x - b.x) && p.y < b.y + 0.9 && p.y + 0.9 > b.y,
      )
    )
      p.x = Math.min(nx, W - 0.3);
    const [b0, b1] = zr(p.x);
    p.z = Math.max(b0, Math.min(b1, p.z + s * SPEED * dt));
  }
  if (!p.h && L.w.some(([a, b]) => p.x > a && p.x < b) && ground(p.x - 0.4) <= p.y + 0.25) p.x -= 6 * dt;
  p.coy = p.g ? 0.1 : Math.max(0, (p.coy || 0) - dt);
  if (k.jq) {
    p.buf = 0.14;
    k.jq = false;
  }
  if (p.buf > 0 && p.coy > 0) {
    p.vy = JUMP;
    p.buf = p.coy = 0;
    p.g = false;
  }
  p.buf = Math.max(0, (p.buf || 0) - dt);
  const was = p.g,
    v = Math.max(p.vy - G * dt, -16),
    ny = p.y + v * dt,
    [top, type, q] = floor(p.x, p.y, 0.4, i, p.z);
  if (v <= 0 && ny <= top + (was ? 0.12 : 0) && p.y >= top - 0.35) {
    p.y = top;
    p.vy = 0;
    p.g = true;
    p.on = type;
    p.q = q;
    if (!was && v < -7 && type == 'g') ((p.hit = (p.hit || 0) + 1), fire(q, Math.sign(p.x - q.x)));
    if (type == 't' && ground(p.x - 1) == top && ground(p.x + 1) == top) p.cp = [p.x, top];
  } else {
    p.y = ny;
    p.vy = v;
    p.g = false;
    p.on = null;
  }
}
function action(i) {
  const p = P[i],
    n = I.find((t) => t.h < 0 && Math.hypot(t.x - p.x, t.z - p.z) < 1.6 && Math.abs(t.y - p.y) < 1),
    h = p.h;
  if (h) {
    h.h = -1;
    h.x = p.x + Math.cos(p.a) * 0.9;
    h.z = p.z - Math.sin(p.a) * 0.9;
    if (ground(h.x) < 0 && p.y < 1) {
      h.x = p.x;
      h.z = p.z;
    }
    h.y = Math.max(p.y + 0.3, ground(h.x));
    h.vy = 0;
    p.h = null;
  }
  if (n) {
    n.h = i;
    p.h = n;
  }
}
function toss(i) {
  const p = P[i],
    t = p.h;
  if (!t) return;
  p.h = null;
  t.h = -1;
  t.x = p.x;
  t.z = p.z;
  t.y = p.y + 0.9;
  t.vy = 7;
  t.vx = Math.cos(p.a) * 7;
  t.vz = -Math.sin(p.a) * 7;
}
function reset() {
  const x = Math.min(P[0].cp[0], P[1].cp[0]),
    s = [...LV[cur].c].reverse().find((a) => a <= x) || 0;
  load(cur);
  P.forEach((p, i) => {
    p.x = s + 1 + i * 0.8;
    p.cp = [p.x, 0];
  });
  I.forEach((t) => {
    if (t.x < s - 1) t.y = -9;
  });
}
function rope(dt) {
  if (!tie) {
    len = 4.5;
    return;
  }
  const pull = input.findIndex((k) => k.h);
  len = Math.max(1, Math.min(4.5, len + (pull < 0 ? 3 : -2.5) * dt));
  const [a, b] = P,
    d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  if (d <= len) return;
  const heavy = (p) => (p.h ? 2 : 0),
    score = (p, i) => (p.g ? 2 : 0) + heavy(p) + (pull == i ? 1 : 0),
    sa = score(a, 0),
    sb = score(b, 1),
    move1 = (p, o, part) => {
      const f = ((d - len) / d) * part,
        nx = p.x + (o.x - p.x) * f;
      p.z += (o.z - p.z) * f;
      if (ground(nx + Math.sign(o.x - p.x) * 0.3) <= p.y + 0.25) {
        p.x = nx;
        p.y += (o.y - p.y) * f;
      } else {
        p.y += 1.6 * dt;
        p.cl = 0.3;
      }
      p.vy = 0;
    };
  if (sa > sb) move1(b, a, 1);
  else if (sb > sa) move1(a, b, 1);
  else {
    move1(a, b, 0.5);
    move1(b, a, 0.5);
  }
}
function flyStep(p, k, dt) {
  const sp = 11 * dt,
    up = (k.up ? 1 : 0) - (k.h || held.control ? 1 : 0);
  p.x = Math.max(-14, Math.min(W + 18, p.x + (+k.f || 0) * sp));
  p.z = Math.max(-14, Math.min(20, p.z + (+k.s || 0) * sp));
  p.y = Math.max(-0.3, Math.min(18, p.y + up * sp * 0.7));
  if (k.f || k.s) p.a = Math.atan2(-k.s, k.f);
  p.vy = 0;
  p.g = false;
  p.dr = 0;
  k.jq = false;
}
function step(dt) {
  if (done) return;
  if (win) {
    win -= dt;
    if (win <= 0) {
      if (cur < 4) load(cur + 1);
      else {
        done = true;
        win = 0;
      }
    }
    return;
  }
  P.forEach((p, i) => {
    const k = input[i];
    if (owlHolds(ST, i)) {
      k.aq = k.tq = k.cq = k.jq = false;
      return;
    }
    if (k.aq) action(i);
    if (k.tq) toss(i);
    if (k.cq) {
      if (tie) tie = 0;
      else if (Math.hypot(P[0].x - P[1].x, P[0].y - P[1].y, P[0].z - P[1].z) < 2) tie = 1;
    }
    k.aq = k.tq = k.cq = false;
    if (fly && (solo || window.RATOS_WEB) && i === (ch ?? 0)) flyStep(p, k, dt);
    else if (i !== remote) move(p, i, k, dt);
  });
  {
    const q = remote >= 0 && P[remote],
      keep = q && [q.x, q.y, q.z, q.vy];
    rope(dt);
    if (q) [q.x, q.y, q.z, q.vy] = keep;
  }
  for (const m of M) {
    const w = P.reduce((a, p) => a + (p.g && p.q == m ? (p.h ? 3 : 1) : 0), 0);
    if (m.y < -2) {
      m.t += dt;
      if (m.t > 3) {
        m.y = 0;
        m.t = 0;
      }
    } else if (m.f) {
      if (w > 1 || m.y < 0) m.y -= 5 * dt;
    } else if (w) m.y -= (w > 1 ? 1.2 : 0.2) * dt;
    else m.y = Math.min(0, m.y + dt);
  }
  for (const b of B) {
    const push = P.map((p, i) => {
      const d = b.x - p.x,
        f = +input[i].f || 0;
      return Math.abs(d) < 1.05 && p.y < b.y + 0.8 && p.y > b.y - 0.3 && f * d > 0.2 ? Math.sign(d) : 0;
    });
    const dir = b.light ? push[0] || push[1] : push[0] == push[1] ? push[0] : 0,
      low = Math.max(ground(b.x - 0.5), ground(b.x + 0.5));
    if (dir && b.y > -1 && ground(b.x + dir * 0.6) <= b.y + 0.3) {
      b.x += dir * 1.6 * dt;
    }
    const rest = low < 0 ? -1.1 : low;
    b.vy -= G * dt;
    b.y += b.vy * dt;
    if (b.y <= rest) {
      b.y = rest;
      b.vy = 0;
    }
    if (b.y < -0.6) {
      let a = 0;
      for (const [n, h] of L.s) {
        if (b.x >= a && b.x < a + n && h < 0) b.x += (a + n / 2 - b.x) * dt;
        a += n;
      }
    }
  }
  for (const t of I) {
    if (t.h >= 0) {
      const p = P[t.h];
      t.x = p.x;
      t.y = p.y;
      t.z = p.z;
      continue;
    }
    if (t.vx) {
      const nx = t.x + t.vx * dt;
      if (ground(nx) <= t.y) t.x = nx;
      const [c0, c1] = zr(t.x);
      t.z = Math.max(c0, Math.min(c1, t.z + t.vz * dt));
    }
    const [top, type, q] = floor(t.x, t.y, 0, -1, t.z),
      v = Math.max(t.vy - G * dt, -16),
      ny = t.y + v * dt;
    if (ny <= top && t.y >= top - 0.35) {
      if (v < -7 && type == 'g') fire(q, Math.sign(t.x - q.x));
      t.y = top;
      t.vy = t.vx = t.vz = 0;
      if (type == 't' && ground(t.x - 0.8) >= 0 && ground(t.x + 0.8) >= 0) t.s = [t.x, t.y, t.z];
    } else {
      t.y = ny;
      t.vy = v;
    }
    {
      const g_ = ground(t.x);
      if (g_ >= 0 && t.y < g_) {
        t.y = g_;
        t.vy = 0;
      }
    }
    if (t.y < -3 || (t.y < -0.9 && ground(t.x) < 0)) {
      [t.x, t.y, t.z] = t.s || t.o;
      t.vy = t.vx = t.vz = 0;
    }
  }
  for (const u of U) {
    const w = (type) =>
      P.reduce((a, p) => a + (p.g && p.on == type && p.q == u ? (p.h ? 3 : 1) : 0), 0) +
      I.reduce((a, t) => {
        if (t.h >= 0) return a;
        const f = floor(t.x, t.y, 0, -1, t.z);
        return a + (f[1] == type && f[2] == u && t.y - f[0] < 0.1 ? 2 : 0);
      }, 0);
    u.a = Math.max(0.1, Math.min(4.1, u.a + Math.sign(w('ub') - w('ua')) * 1.6 * dt));
  }
  P.forEach((p) => (p.act = 0));
  const lim = (v) => Math.max(0, Math.min(1, v));
  L.gt.forEach((g, k) => {
    const T = ST.t[k],
      n = P.filter((p, i) => input[i].h && p.g && Math.abs(p.x - g.x) < 1.5 && Math.abs(p.z - 3) < 2);
    if (T[0] < 1) {
      n.forEach((p) => (p.act = 3));
      if (n.length == 2) T[0] += dt / 2.5;
    } else T[1] = lim(T[1] + dt * (0.12 + T[1] * 1.8));
  });
  L.gw.forEach((a, k) => {
    const n = P.filter((p, i) => input[i].h && p.g && [2.5, 9.5].some((d) => Math.abs(p.x - a - d) < 1.1));
    n.forEach((p) => (p.act = 4));
    ST.g[k] = lim(ST.g[k] + (n.length ? 0.9 : -0.55) * dt);
  });
  ST.o += dt;
  owlStep(dt);
  owlPin();
  L.no.forEach(([x, z], i) => {
    if (P.some((p) => Math.hypot(p.x - x, p.z - z) < 0.8)) got[i] = 1;
  });
  if (P.every((p) => p.x > W - 2.5 && p.g && Math.abs(p.y - ground(W - 1)) < 0.2)) win = 2.5;
}
