function build(n) {
  const l = LV[n];
  if (level) sc.remove(level);
  level = new THREE.Group();
  sc.add(level);
  shown = n;
  seed = n + 7;
  treeN = n * 1000;
  const end = l.s.reduce((t, s) => t + s[0], 0),
    top = l.s[l.s.length - 1][1],
    segs = [[20, 0], ...l.s, [30, top]];
  RIV = [];
  WALLS = [];
  {
    let t = 0;
    for (const [w, h] of l.s) {
      if (h < 0) RIV.push([t, t + w]);
      t += w;
    }
  }
  const sm = (t) => {
      t = Math.max(0, Math.min(1, t));
      return t * t * (3 - 2 * t);
    },
    land = (x, z, h, u, w, b) =>
      h + (b ? b * Math.sin((Math.PI * u) / w) ** 2 : 0) + hill(x, Math.max(-14, Math.min(20, z)));
  const Z = [];
  for (let z = -17; z <= 23; z += 0.7) Z.push(z);
  const mesh_ = (P_, m, nx) => {
    const pos = [],
      uv = [],
      col = [],
      idx = [],
      N = Z.length;
    P_.forEach((row, i) =>
      row.forEach((q, j) => {
        const p = at(q.x, q.z);
        pos.push(p.x, q.y, p.z);
        uv.push(q.u, q.v);
        col.push(...q.c);
        if (i && j < row.length - 1) {
          const A = (i - 1) * N + j,
            C = i * N + j;
          idx.push(A, A + 1, C, C, A + 1, C + 1);
        }
      }),
    );
    const g = new THREE.BufferGeometry();
    for (const [n_, d, sz] of [
      ['position', pos, 3],
      ['uv', uv, 2],
      ['color', col, 3],
    ])
      g.setAttribute(n_, new THREE.Float32BufferAttribute(d, sz));
    g.setIndex(idx);
    g.computeVertexNormals();
    const o = new THREE.Mesh(g, m);
    o.receiveShadow = true;
    level.add(o);
  };
  const toon = paint(128, (x, n) => {
    x.fillStyle = '#fff';
    x.fillRect(0, 0, n, n);
    for (let i = 0; i < 60; i++) {
      x.fillStyle = i % 2 ? '#eef8d8' : '#ffffe8';
      x.beginPath();
      x.arc(rnd() * n, rnd() * n, 4 + rnd() * 14, 0, 7);
      x.fill();
    }
  });
  const gmat = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      map: toon,
      vertexColors: true,
      side: 2,
      emissive: 0x16260a,
    }),
    rockM = new THREE.MeshLambertMaterial({ map: stone.map, vertexColors: true, side: 2, emissive: 0x141008 });
  const GREEN = [0.55, 0.81, 0.27],
    SAND = [0.93, 0.82, 0.52],
    MUD = [0.42, 0.36, 0.24],
    DIRT = [0.95, 0.82, 0.66];
  let a = -20;
  segs.forEach(([w, h, b], n) => {
    const prev = segs[n - 1],
      next = segs[n + 1],
      rows = [],
      steps = Math.ceil(w / (h < 0 ? 0.3 : 0.7));
    for (let i = 0; i <= steps; i++) {
      const u = (w * i) / steps,
        x = a + u;
      rows.push(
        Z.map((z) => {
          let y, c;
          if (h < 0) {
            const L_ = prev ? land(a, z, prev[1], 0, 1, 0) : 0,
              R_ = next ? land(a + w, z, next[1], 0, 1, 0) : 0,
              edge = u < w / 2 ? L_ : R_,
              t = sm(Math.min(u, w - u) / 1.7);
            y = edge + (-2.4 - edge) * t;
            c = y > -0.75 ? SAND : MUD;
          } else {
            y = land(x, z, h, u, w, b);
            const nr = (prev && prev[1] < 0 && u < 1.2) || (next && next[1] < 0 && w - u < 1.2);
            c = nr && (n % 3 || Math.sin(z) > 0) ? SAND : GREEN;
          }
          return { x, z, y, u: x / 3, v: z / 3, c };
        }),
      );
    }
    mesh_(rows, gmat);
    if (h < 0)
      mesh_(
        [0, 1].map((i) => Z.map((z) => ({ x: a + w * i, z, y: -0.35, u: w * i, v: w, c: [1, 1, 1] }))),
        water,
      );
    if (prev && prev[1] >= 0 && h >= 0 && prev[1] != h) {
      WALLS.push({ x: a, hi: Math.max(prev[1], h) });
      const up = h > prev[1],
        lo = Math.min(h, prev[1]),
        hi = Math.max(h, prev[1]),
        wr = [];
      for (let i = 0; i <= 7; i++) {
        const t = i / 7;
        wr.push(
          Z.map((z) => {
            const off =
                0.14 * (1 - sm(t)) + (i && i < 7 ? Math.sin(z * 3 + i * 2) * 0.09 + Math.sin(z * 1.3 - i) * 0.08 : 0),
              y = lo + (hi - lo) * t + hill(a, Math.max(-14, Math.min(20, z)));
            return {
              x: a + (up ? -off : off),
              z,
              y,
              u: z / 2.2,
              v: y / 2.2,
              c: i > 5 ? GREEN.map((v) => v * 1.5) : DIRT,
            };
          }),
        );
      }
      mesh_(wr, rockM);
    }
    a += w;
  });
  const ground_ = (x, z) => {
    let t = -20;
    for (const [w, h, b] of segs) {
      if (x < t + w) return h < 0 ? -0.5 : land(x, z, h, x - t, w, b);
      t += w;
    }
    return top;
  };
  groundAt = ground_;
  // grama em blocos, para não desenhar o que está fora da tela
  const d = new THREE.Object3D();
  for (let c = -16; c < end + 20; c += 16) {
    const list = [];
    for (let i = 0; i < 3600; i++) {
      const x = c + rnd() * 16,
        z = i < 2600 ? -5 + rnd() * 16 : i % 2 ? -13 + rnd() * 8 : 11 + rnd() * 9;
      if (x < 0 || x >= end || ground(x) > -1) list.push([x, z]);
    }
    if (!list.length) continue;
    const g = tuft.clone();
    const im = new THREE.InstancedMesh(g, gm, list.length),
      mid = at(c + 8, 3);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(mid.x, 1, mid.z), 21);
    list.forEach(([x, z], i) => {
      at(x, z, z < 0 || z > 6 || x < 0 || x >= end ? ground_(x, z) : ground(x), d.position);
      d.scale.setScalar(0.7 + rnd() * 0.7);
      d.updateMatrix();
      im.setMatrixAt(i, d.matrix);
    });
    im.receiveShadow = true;
    level.add(im);
  }
  for (let x = -16; x < end + 24; x += 3.2)
    for (const s of [-1, 1]) {
      const inAl = l.al.some((q) => x > q[0] - 1 && x < q[1] + 1 && (q[2] ? 1 : -1) == s),
        base = inAl ? 8.5 : 5;
      for (const dd of [base + rnd() * 2, base + 6 + rnd() * 3]) {
        const z = 3 + s * dd,
          xx = x + rnd() * 2;
        if (ground(xx) < 0 && xx > 0) continue;
        tree(0, ground_(xx, z), 0, 0.7 + rnd() * 0.5);
        const o = level.children[level.children.length - 1];
        at(xx, z, o.position.y, o.position);
      }

      const rz = 3 + s * (inAl ? 7.8 : 3.4 + rnd() * 1.5),
        big = rnd() < 0.15;
      if (ground(x) >= 0)
        for (let j = 0; j < 1 + rnd() * 4; j++) {
          const r = j ? 0.1 + rnd() * 0.3 : big ? 1 + rnd() * 0.7 : 0.3 + rnd() * 0.5,
            qx = x + (j ? rnd() * 2 - 1 : 0),
            qz = rz + s * (j ? rnd() * 1.2 : big ? 1.2 : 0);
          const m = mesh(
            level,
            ROCK[(rnd() * 6) | 0],
            rockMat[(rnd() * 3) | 0],
            0,
            0,
            0,
            r,
            r * (0.6 + rnd() * 0.7),
            r,
          );
          at(qx, qz, ground_(qx, qz) + r * 0.2, m.position);
          m.rotation.set(rnd() * 0.5, rnd() * 7, rnd() * 0.5);
        }
    }
  for (const [a0, a1] of RIV)
    for (let i = 0; i < 26; i++) {
      const e = i % 2 ? a0 : a1,
        qx = e + (i % 2 ? -1 : 1) * (rnd() * 0.9 - 0.3),
        qz = rnd() < 0.5 ? -rnd() * 8 - 0.2 : 6.2 + rnd() * 8,
        r = 0.08 + rnd() * rnd() * 0.5;
      const m = mesh(level, ROCK[(rnd() * 6) | 0], rockMat[(rnd() * 3) | 0], 0, 0, 0, r, r * 0.7, r);
      at(qx, qz, Math.max(-0.45, ground_(qx, qz)), m.position);
      m.rotation.y = rnd() * 7;
    }
  {
    const list = [];
    for (let x = -19; x < end + 29; x += 2.3)
      for (const sd of [-1, 1])
        for (const dd of [11.5, 15, 19]) list.push([x + rnd() * 2, 3 + sd * (dd + rnd() * 1.5)]);
    for (const x of [-19, -16, end + 25, end + 29])
      for (let z = -13; z < 20; z += 2.3) list.push([x + rnd(), z + rnd()]);
    list.forEach(([x, z]) => {
      const sc_ = 0.8 + rnd() * 0.6,
        t = createTree({ seed: ++treeN, lite: true });
      at(x, z, ground_(x, z) - 0.2, t.position);
      t.rotation.y = rnd() * 7;
      t.scale.setScalar(sc_);
      t.userData.far = true;
      level.add(t);
    });
  }
  logs = l.l.map(([x, y, light]) => {
    const o = node(x, y, 3),
      r = new THREE.Group();
    o.add(r);
    r.position.y = 0.55;
    mesh(r, cyl, light ? wood : bark, 0, 0, 0, 0.55, 5.4, 0.55).rotation.x = Math.PI / 2;
    for (const z of [-2.72, 2.72])
      mesh(r, cyl, mat(light ? 0xe0c080 : 0xb8875a), 0, 0, z, 0.45, 0.04, 0.45).rotation.x = Math.PI / 2;
    return [o, r];
  });
  const rm = mat(0xc9a66b);
  pulls = l.u.map((x) => {
    const o = node(x, 0, 3);
    for (const z of [-3.3, 3.3]) mesh(o, cyl, bark, 1.1, 3.3, z, 0.18, 6.6, 0.18);
    mesh(o, cyl, bark, 1.1, 6.5, 0, 0.18, 6.8, 0.18).rotation.x = Math.PI / 2;
    for (const z of [-2, 2]) {
      mesh(o, box, wood, 1.1, 6.92, z, 2.9, 0.18, 0.18);
      mesh(o, cyl, rm, 1.1, 6.76, z, 0.04, 2.2, 0.04).rotation.z = Math.PI / 2;
      for (const px of [0, 2.2]) {
        mesh(o, ring, wood, px, 6.5, z, 0.22, 0.22, 0.3);
        mesh(o, cyl, bark, px, 6.5, z, 0.07, 0.3, 0.07).rotation.x = Math.PI / 2;
        mesh(o, box, bark, px, 6.72, z, 0.1, 0.4, 0.1);
      }
    }
    return [0, 2.2].map((px) => {
      const q = new THREE.Group();
      q.position.x = px;
      o.add(q);
      mesh(q, box, wood, 0, -0.12, 0, 2, 0.24, 5.2);
      return [q, [-2, 2].map((z) => mesh(o, cyl, rm, px, 0, z, 0.04, 1, 0.04))];
    });
  });
  saws = l.g.map((x) => {
    const o = node(x, 0, 3);
    mesh(o, cyl, stone, 0, 0.15, 0, 0.35, 5.4, 0.35).rotation.x = Math.PI / 2;
    return mesh(o, box, wood, 0, 0.36, 0, 4, 0.18, 5);
  });
  pads = l.m.map(([x, hw, f, z]) => {
    const o = node(x, 0, f ? 3 : (z ?? 3)),
      q = new THREE.Group();
    o.add(q);
    if (f) {
      for (let i = -hw + 0.3; i < hw; i += 0.6) {
        const b = mesh(q, box, wood, i, -0.1, 0, 0.45, 0.16, 5);
        b.userData = { x: i, r: rnd() - 0.5, d: Math.abs(i) * 0.09 };
      }
      q.userData.f = 1;
      for (const zz of [-2.6, 2.6])
        mesh(o, cyl, mat(0xc9a66b), 0, 0.55, zz, 0.04, hw * 2, 0.04).rotation.z = Math.PI / 2;
    } else {
      const sh = new THREE.Shape();
      for (let i = 0; i <= 40; i++) {
        const an = 0.22 + (i / 40) * 5.84,
          r = 1.15 * (1 + Math.sin(an * 9) * 0.025);
        sh[i ? 'lineTo' : 'moveTo'](Math.cos(an) * r, Math.sin(an) * r);
      }
      sh.lineTo(0, 0);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: false });
      g.rotateX(-Math.PI / 2);
      const uv = g.attributes.uv,
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2.4 + 0.5, -p.getZ(i) / 2.4 + 0.5);
      mesh(q, g, new THREE.MeshLambertMaterial({ map: lilyTex, emissive: 0x07140a }), 0, -0.08, 0).rotation.y =
        rnd() * 7;
      if (rnd() < 0.6) {
        const fl = new THREE.Group();
        fl.position.set(0.6, 0.02, 0.5);
        q.add(fl);
        for (let j = 0; j < 14; j++) {
          const an = j * 0.9,
            out = j < 8;
          const c = mesh(
            fl,
            new THREE.ConeGeometry(0.07, 0.34, 4),
            mat(out ? 0xf58fc0 : 0xffe3ef, 0.2),
            Math.cos(an) * (out ? 0.14 : 0.06),
            out ? 0.08 : 0.14,
            Math.sin(an) * (out ? 0.14 : 0.06),
            1,
            1,
            0.45,
          );
          c.rotation.set(Math.sin(an) * (out ? 1 : 0.4), 0, -Math.cos(an) * (out ? 1 : 0.4));
        }
        mesh(fl, ball, mat(0xffc52e, 0.3), 0, 0.13, 0, 0.06);
      }
    }
    return q;
  });
  // árvores para roer, rodas com portão de raízes, coruja
  X = {
    t: l.gt.map((g_) => {
      const o = node(g_.x, 0, 3),
        pv = new THREE.Group();
      pv.position.x = 0.5;
      o.add(pv);
      pv.add(createTree({ seed: 77, style: 'beam', height: 5.8, trunkRadius: 0.45 }));
      const notch = mesh(pv, cyl, mat(0xe8c58a), 0, 0.45, 0, 0.45, 0.3, 0.45);
      return { pv, notch };
    }),
    g: l.gw.map((a_) => {
      const wheels = [2.5, 9.5].map((d) => {
        const o = node(a_ + d, 0, 4.6),
          w = new THREE.Group();
        w.position.y = 1.05;
        o.add(w);
        for (const zz of [-0.4, 0.4]) mesh(w, ring, wood, 0, 0, zz, 1, 1, 0.25);
        for (let j = 0; j < 6; j++) mesh(w, box, wood, 0, 0, 0, 2, 0.08, 0.9).rotation.z = (j * Math.PI) / 6;
        mesh(o, cyl, bark, 0, 0.5, 0.65, 0.12, 1.1, 0.12);
        return w;
      });
      const gate = node(a_ + 6, 0, 3),
        bars = new THREE.Group();
      gate.add(bars);
      for (let z = -3; z <= 3; z += 0.55) {
        mesh(bars, cyl, bark, Math.sin(z * 5) * 0.12, 1.65, z, 0.14, 3.3, 0.14).rotation.x = Math.sin(z * 3) * 0.08;
        mesh(bars, new THREE.ConeGeometry(0.14, 0.35, 6), bark, Math.sin(z * 5) * 0.12, 3.45, z);
      }
      for (const z of [-3.5, 3.5]) mesh(gate, cyl, stone, 0, 2, z, 0.4, 4, 0.4);
      return { wheels, bars };
    }),
    // TODO(Coruja na árvore + partículas): objetivo era colocar a coruja GLB
    // empoleirada em um galho visível de uma árvore do jogo, com partículas Zzz
    // enquanto dorme e efeitos ao abrir os olhos. Limitações atuais: a coruja
    // ainda está no topo do tronco reto (não em galho de árvore), o posicionamento
    // e a visibilidade dependem de ajustes manuais de escala/rotação/culling, e
    // as partículas/efeitos não foram validados em celular real. Quando isso for
    // corrigido, remover este comentário e os TODOs relacionados em game-loop.js
    // e effects.js.
    o: l.ow.map((a_, index) => {
      const x = a_ + 6,
        z = 7.6,
        o = node(x, 0, z);
      mesh(o, cyl, bark, 0, 1.5, 0, 0.3, 3, 0.3);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 10), bark);
      top.position.y = 3;
      o.add(top);
      const perch = new THREE.Vector3(0, 3.08, 0);
      const owl = new THREE.Group();
      owl.position.copy(perch);
      o.add(owl);
      const q = {
        o,
        owl,
        perch,
        x,
        t: 0,
        seen: 0,
        mixer: null,
        clips: {},
        actions: {},
        cur: '',
        flight: false,
        zzz: 0,
        awake: 0,
        phase: index * 1.7,
      };
      if (THREE.GLTFLoader)
        createGLTFLoader().load(
          '/Coruja.glb',
          (gltf) => {
            if (!owl.parent) {
              disposeMouseModel(gltf.scene);
              return;
            }
            const model = gltf.scene;
            model.scale.setScalar(2.8);
            model.traverse((part) => {
              if (part.isMesh) {
                part.castShadow = true;
                part.receiveShadow = true;
                part.frustumCulled = false;
                const material = part.material;
                if (material.map) material.map.encoding = THREE.LinearEncoding;
                material.metalnessMap = null;
                material.roughnessMap = null;
                material.normalMap = null;
                material.metalness = 0;
                material.roughness = 0.9;
                material.emissiveMap = material.map;
                material.emissive.setRGB(0.3, 0.24, 0.16);
                material.emissiveIntensity = 0.55;
                material.needsUpdate = true;
              }
            });
            owl.add(model);
            q.model = model;
            q.mixer = new THREE.AnimationMixer(model);
            for (const clip of gltf.animations) q.clips[clip.name] = clip;
          },
          undefined,
          (error) => console.error('Falha ao carregar Coruja.glb', error),
        );
      return q;
    }),
  };
  {
    const pts = [];
    for (let i = 0; i < 500; i++) {
      const v_ = at(rnd() * end, rnd() * 16 - 5, 0.3 + rnd() * 2.5);
      pts.push(v_.x, v_.y, v_.z);
    }
    FF = new THREE.Points(
      new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)),
      pollen.material,
    );
    level.add(FF);
  }
  leavesW = [];
  l.w.forEach(([x, y]) => {
    for (let i = 0; i < 40; i++) {
      const m = mesh(level, plane, leaves, 0, 0, 0, 0.4, 0.4, 1);
      leavesW.push([m, x, y, rnd() * 20, 0.3 + rnd() * 2.5, rnd() * 6]);
    }
  });
  items = l.p.map(() => {
    const o = new THREE.Group();
    level.add(o);
    mesh(o, ROCK[1], rockMat[0], 0, 0.26, 0, 0.36, 0.34, 0.34);
    return o;
  });
  nuts = l.no.map(([x, z]) => {
    const o = node(x, ground(x) + 0.4, z);
    mesh(o, ball, mat(0xd9921f, 0.45), 0, 0, 0, 0.18, 0.23, 0.18);
    mesh(o, ball, mat(0x6b4020), 0, 0.17, 0, 0.21, 0.11, 0.21);
    return o;
  });
  const e = node(end + 1.3, top, 3),
    wd = mat(0x9a6234),
    dk = mat(0x4a2a14),
    gold = mat(0xffc25a, 0.9),
    moss = mat(0x4f8a2c),
    red = mat(0xc4472f),
    cream = mat(0xf4e6c8),
    V2 = (x, y) => new THREE.Vector2(x, y),
    V = (x, y, z) => new THREE.Vector3(x, y, z);
  mesh(
    e,
    new THREE.LatheGeometry([V2(2.35, 0), V2(1.85, 0.3), V2(1.62, 0.9), V2(1.52, 2), V2(1.62, 2.75), V2(1.3, 2.9)], 28),
    bark,
    0,
    0,
    0,
  );
  [
    [2.25, 1.25, 2.7],
    [1.75, 1.1, 3.45],
    [1.15, 1, 4.15],
  ].forEach(([r, hh, y], n) => {
    mesh(e, new THREE.ConeGeometry(r, hh, 28), n % 2 ? mat(0x5f9c34) : moss, 0, y + 0.2, 0);
    mesh(e, new THREE.TorusGeometry(r * 0.93, 0.11, 8, 28), moss, 0, y - hh / 2 + 0.25, 0).rotation.x = Math.PI / 2;
  });
  const door = new THREE.Group();
  door.position.set(-1.66, 0.9, 0);
  door.rotation.y = -Math.PI / 2;
  e.add(door);
  mesh(door, new THREE.CylinderGeometry(0.82, 0.82, 0.14, 28), wd, 0, 0, 0).rotation.x = Math.PI / 2;
  for (let k_ = -2; k_ < 3; k_++) mesh(door, box, dk, k_ * 0.3, 0, 0.08, 0.025, 1.5 - Math.abs(k_) * 0.22, 0.02);
  mesh(door, new THREE.TorusGeometry(0.9, 0.13, 10, 32), dk, 0, 0, 0.04);
  mesh(door, ball, gold, 0.45, -0.05, 0.14, 0.09);
  for (const y of [0.3, -0.35]) mesh(door, box, dk, -0.28, y, 0.1, 0.75, 0.09, 0.04);
  mesh(door, new THREE.CircleGeometry(0.2, 16), gold, 0, 0.38, 0.11);
  for (let k_ = 0; k_ < 11; k_++) {
    const an = -0.35 + k_ * 0.37;
    mesh(door, ROCK[k_ % 6], rockMat[k_ % 3], Math.cos(an) * 1.12, Math.sin(an) * 1.12, 0, 0.17);
  }
  for (const sd of [-1, 1]) {
    const an = sd * 0.95,
      w_ = new THREE.Group();
    w_.position.set(-Math.cos(an) * 1.58, 1.75, Math.sin(an) * 1.58);
    w_.rotation.y = -Math.PI / 2 + an;
    e.add(w_);
    mesh(w_, new THREE.CircleGeometry(0.3, 20), gold, 0, 0, 0.03);
    mesh(w_, new THREE.TorusGeometry(0.32, 0.07, 8, 24), dk, 0, 0, 0.04);
    mesh(w_, box, dk, 0, 0, 0.06, 0.62, 0.05, 0.03);
    mesh(w_, box, dk, 0, 0, 0.06, 0.05, 0.62, 0.03);
    mesh(w_, box, wd, 0, -0.4, 0.1, 0.75, 0.12, 0.2);
    for (let f = -1; f < 2; f++) mesh(w_, ball, f ? red : gold, f * 0.22, -0.29, 0.14, 0.08);
  }
  for (let k_ = 0; k_ < 7; k_++) {
    const an = k_ * 0.9 + 0.45,
      c = Math.cos(an),
      n_ = Math.sin(an);
    mesh(
      e,
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          V(c * 1.6, 0.9, n_ * 1.6),
          V(c * 2.2, 0.25, n_ * 2.2),
          V(c * 2.9, 0, n_ * 2.7 + 0.2),
        ]),
        10,
        0.17,
        7,
      ),
      bark,
      0,
      0,
      0,
    );
  }
  for (const [x, z, h_] of [
    [-2, 1.5, 0.55],
    [-2.3, 1.9, 0.35],
    [-1.9, -1.6, 0.45],
    [-0.3, 2.3, 0.7],
  ]) {
    mesh(e, cyl, cream, x, h_ / 2, z, 0.09, h_, 0.09);
    mesh(e, new THREE.SphereGeometry(1, 16, 8, 0, 7, 0, 1.57), red, x, h_, z, 0.3, 0.24, 0.3);
    for (let d_ = 0; d_ < 4; d_++)
      mesh(e, ball, cream, x + Math.cos(d_ * 1.7) * 0.18, h_ + 0.18, z + Math.sin(d_ * 1.7) * 0.18, 0.045);
  }
  mesh(e, cyl, rockMat[1], 0.6, 4, 0.9, 0.24, 1.1, 0.24);
  for (let k_ = 0; k_ < 5; k_++)
    mesh(e, ROCK[k_], rockMat[k_ % 3], -2.3 - k_ * 0.55, 0.02, Math.sin(k_ * 2) * 0.3, 0.3, 0.07, 0.34);
}
const shade = [0, 1].map(() => ao(sc, 0, 0, 0, 1, 1));
mice.forEach((m) => {
  const list = [];
  m.traverse((o) => {
    if (o.userData.fur) list.push(o);
  });
  for (const o of list)
    for (let i = 1; i < 7; i++) {
      const s = new THREE.Mesh(
        ball,
        new THREE.MeshLambertMaterial({
          color: o.material.color.clone().multiplyScalar(0.8 + i * 0.05),
          alphaMap: hair,
          alphaTest: 0.2 + i * 0.1,
        }),
      );
      s.scale.setScalar(1 + i * 0.025);
      o.add(s);
    }
});
const ropeM = mesh(sc, cyl, mat(0xe0b060), 0, 0, 0, 0.035, 1, 0.035),
  up = new THREE.Vector3(0, 1, 0);
const pollen = new THREE.Points(
  new THREE.BufferGeometry().setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      Array.from({ length: 600 }, (_, i) => (i % 3 == 1 ? Math.random() * 6 : Math.random() * 20 - 10)),
      3,
    ),
  ),
  new THREE.PointsMaterial({ color: 0xfff2a0, size: 0.07 }),
);
sc.add(pollen);
// arrastar o dedo gira a câmera
let cid = null,
  cx0,
  cy0;
const cv = ren.domElement;
cv.style.touchAction = 'none';
cv.onpointerdown = (e) => {
  if (window.RATOS_WEB && document.body.classList.contains('play') && document.pointerLockElement !== cv) {
    const q = cv.requestPointerLock && cv.requestPointerLock();
    q && q.catch && q.catch(() => {});
  }
  cid = e.pointerId;
  cx0 = e.clientX;
  cy0 = e.clientY;
  cv.setPointerCapture(cid);
};
cv.onpointermove = (e) => {
  if (e.pointerId != cid || document.pointerLockElement) return;
  camYaw += (e.clientX - cx0) * 0.008;
  camPitch = Math.max(0.15, Math.min(1.1, camPitch + (e.clientY - cy0) * 0.005));
  cx0 = e.clientX;
  cy0 = e.clientY;
};
cv.onpointerup = cv.onpointercancel = () => (cid = null);
document.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement !== cv) return;
  camYaw += e.movementX * 0.006;
  camPitch = Math.max(0.15, Math.min(1.1, camPitch + e.movementY * 0.004));
});
const look = new THREE.Vector3(),
  want = new THREE.Vector3(),
  tmp = new THREE.Vector3();
let prev = 0;
