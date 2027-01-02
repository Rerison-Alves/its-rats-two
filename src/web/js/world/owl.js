// ===== coruja: poleiro num galho, sono/vigia e mergulho =====
// Os tempos do ciclo (OWL_*) vêm de gameplay/physics.js: o que a coruja mostra é o que ela pega.
const OWL_SCALE = 3.2,
  OWL_REST_YAW = Math.PI / 2 + 0.45; // de frente para a trilha, virada para quem chega

// galho que afina da base à ponta, com a mesma casca e o mesmo sombreado das árvores
function owlBranch(points, r0, r1) {
  const N = 14,
    S = 8,
    curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))),
    g = new THREE.TubeGeometry(curve, N, 1, S, false),
    p = g.attributes.position,
    n = g.attributes.normal,
    uv = g.attributes.uv,
    sunDir = new THREE.Vector3(0.45, 0.75, -0.5).normalize(),
    color = [],
    c = new THREE.Vector3(),
    v = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    curve.getPointAt(i / N, c);
    for (let j = 0; j <= S; j++) {
      const k = i * (S + 1) + j,
        l = 0.72 + 0.42 * Math.max(0, Math.min(1, v.fromBufferAttribute(n, k).dot(sunDir) * 0.5 + 0.5));
      v.fromBufferAttribute(p, k)
        .sub(c)
        .multiplyScalar(r0 + ((r1 - r0) * i) / N)
        .add(c);
      p.setXYZ(k, v.x, v.y, v.z);
      uv.setXY(k, j / S, (i / N) * 0.6);
      color.push(l * 0.92, l * 0.8, l * 0.68);
    }
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  const o = new THREE.Mesh(g, TREE.woodM);
  o.castShadow = o.receiveShadow = true;
  return o;
}

function createOwl(a, index, heightAt) {
  const x = a + 6,
    o = node(x, 0, 6),
    perch = new THREE.Vector3(0, 2.56, 0);
  // árvore atrás da trilha (z = 8,5) e um galho que sai dela até o poleiro (z = 6)
  const tree = createTree({ seed: 31, style: 'willow', height: 9, trunkRadius: 0.5 });
  at(x, 8.5, heightAt(x, 8.5) - 0.1, tree.position);
  level.add(tree);
  o.add(
    owlBranch(
      [
        [0, 1.9, 2.5],
        [0.1, 2.4, 1.4],
        [0, 2.44, 0.3],
        [-0.05, 2.52, -0.8],
      ],
      0.34,
      0.04,
    ),
    owlBranch(
      [
        [0, 2.46, -0.4],
        [-0.25, 2.62, -0.75],
        [-0.55, 2.95, -0.85],
      ],
      0.08,
      0.015,
    ),
  );
  const owl = new THREE.Group();
  owl.position.copy(perch);
  owl.rotation.y = OWL_REST_YAW;
  o.add(owl);
  const q = {
    o,
    owl,
    perch,
    x,
    level,
    model: null,
    eyes: null,
    mixer: null,
    clips: {},
    actions: {},
    cur: '',
    j: index,
    t: -1, // relógio do bote
    path: null,
    lid: 1, // 1 = olhos fechados
    zzz: 0,
    phase: index * 1.7,
  };
  if (THREE.GLTFLoader)
    createGLTFLoader().load(
      '/Coruja.glb',
      (gltf) => {
        if (q.level !== level) return disposeMouseModel(gltf.scene); // a fase já mudou
        const model = gltf.scene;
        model.scale.setScalar(OWL_SCALE);
        model.position.set(-0.061, 0.229, 0).multiplyScalar(OWL_SCALE); // a origem do GLB é o meio do corpo
        model.traverse((part) => {
          if (!part.isMesh) return;
          part.castShadow = part.receiveShadow = true;
          part.frustumCulled = false;
          if (part.morphTargetInfluences) q.eyes = part; // o único morph do GLB fecha os olhos
          const material = part.material;
          if (material.map) material.map.encoding = THREE.LinearEncoding;
          material.metalnessMap = material.roughnessMap = material.normalMap = null;
          material.metalness = 0;
          material.roughness = 0.9;
          material.emissiveMap = material.map;
          material.emissive.setRGB(0.3, 0.24, 0.16);
          material.emissiveIntensity = 0.9;
          material.needsUpdate = true;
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
}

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

const owlEase = (t) => {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
};

// trajetos do bote, no espaço do grupo da coruja: do ratinho para longe e de volta ao galho
function owlPath(q, [x, y, z]) {
  const local = (px, pz, py) => q.o.worldToLocal(at(px, pz, py)),
    grab = local(x, z, y + 0.85),
    far = local(x + 13, 3, y + 12);
  return {
    grab,
    // primeiro arrasta o ratinho rente ao chão, depois sobe e some
    away: new THREE.CatmullRomCurve3([grab, local(x + 2, z, y + 0.95), local(x + 6, (z + 3) / 2, y + 3.6), far]),
    home: new THREE.CatmullRomCurve3([far, local(q.x + 8, 5, 7), q.perch.clone()]),
  };
}

const owlFeet = new THREE.Vector3(),
  owlFoot = new THREE.Vector3();
// meio das duas patas, no mundo
function owlFeetAt(q) {
  q.owl.updateMatrixWorld(true);
  q.model.getObjectByName('foot_L').getWorldPosition(owlFeet);
  q.model.getObjectByName('foot_R').getWorldPosition(owlFoot);
  return owlFeet.add(owlFoot).multiplyScalar(0.5);
}

function stepOwl(q, v, st, dt, now) {
  const cycle = st.o % OWL_CYCLE,
    watch = cycle > OWL_WATCH,
    warn = !watch && cycle > OWL_WATCH - OWL_WARN,
    c = st.cap[q.j];
  // o relógio anda a cada quadro e se acerta pelo do anfitrião
  if (!c) {
    q.t = -1;
    q.path = null;
  } else q.t = q.t < 0 || Math.abs(q.t - c.t) > 0.15 ? c.t : q.t + (v.pz ? 0 : dt);

  let clip = watch ? 'Owl_Watch' : warn ? 'Owl_Alert' : 'Owl_Idle',
    loop = !warn,
    yaw = OWL_REST_YAW + Math.sin((now / 1000 + q.phase) * 0.35) * 0.05,
    grip = 0; // quanto as patas (e não o centro da coruja) seguem o trajeto
  q.owl.position.copy(q.perch);
  if (c) {
    const path = q.path || (q.path = owlPath(q, c.p)),
      t = q.t;
    let dir = null;
    if (t < OWL_GRAB) {
      const u = t / OWL_GRAB;
      q.owl.position.lerp(path.grab, u * u);
      q.owl.position.y += Math.sin(Math.PI * u) * 0.4;
      dir = path.grab.clone().sub(q.perch);
      grip = owlEase(u);
      clip = t < 0.2 ? 'Owl_Takeoff' : t < OWL_GRAB - 0.15 ? 'Owl_Swoop' : 'Owl_Return';
    } else if (t < OWL_GONE) {
      const u = Math.pow((t - OWL_GRAB) / (OWL_GONE - OWL_GRAB), 1.5);
      path.away.getPoint(u, q.owl.position);
      dir = path.away.getTangent(u);
      grip = 1;
      clip = 'Owl_Swoop';
    } else if (t < OWL_BACK - 0.3) {
      const u = owlEase((t - OWL_GONE) / (OWL_BACK - 0.3 - OWL_GONE));
      path.home.getPoint(u, q.owl.position);
      dir = path.home.getTangent(u);
      clip = t < OWL_BACK - 0.7 ? 'Owl_Swoop' : 'Owl_Return';
    } else clip = 'Owl_Land';
    loop = clip == 'Owl_Swoop';
    if (dir) yaw = Math.atan2(-dir.z, dir.x);
  }
  const turn = yaw - q.owl.rotation.y;
  q.owl.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 12);

  const awake = !!c || warn || watch;
  q.lid += ((awake ? 0 : 1) - q.lid) * Math.min(1, dt * (awake ? 20 : 8));

  if (!q.mixer) return;
  owlAnim(q, clip, loop, clip == 'Owl_Idle' || clip == 'Owl_Watch' ? 0.18 : 0.08);
  q.mixer.update(dt);
  if (q.eyes) q.eyes.morphTargetInfluences[0] = q.lid;
  if (grip) {
    const offset = q.o.worldToLocal(owlFeetAt(q)).sub(q.owl.position);
    q.owl.position.addScaledVector(offset, -grip);
  }
  // ratinho pendurado nas patas
  if (c && q.t >= OWL_GRAB && owlHolds(st, c.i)) {
    const m = mice[c.i],
      feet = owlFeetAt(q);
    m.position.set(feet.x, Math.max(c.p[1], feet.y - 0.85), feet.z);
    m.rotation.y = q.o.rotation.y + q.owl.rotation.y;
    shade[c.i].visible = false;
  }
  if (!awake && q.lid > 0.9 && now >= q.zzz) {
    owlZ(q);
    q.zzz = now + 1400;
  }
}

// barra de alerta sobre a coruja: enche enquanto ela vê alguém se mexer
const owlBar = (() => {
  const box = document.createElement('div'),
    eye = document.createElement('span'),
    track = document.createElement('div'),
    fill = document.createElement('div');
  box.style.cssText =
    'position:fixed;z-index:4;display:none;pointer-events:none;align-items:center;gap:5px;padding:3px 7px 3px 5px;border-radius:20px;background:#17100ae0;border:2px solid #f6d59a;font:700 14px system-ui;color:#fff';
  track.style.cssText = 'width:64px;height:8px;border-radius:8px;background:#fff3;overflow:hidden';
  fill.style.cssText = 'height:100%;width:0';
  track.append(fill);
  box.append(eye, track);
  document.body.append(box);
  return { box, eye, fill, p: new THREE.Vector3() };
})();

function owlHud(v, lob) {
  let show = false;
  if (!lob && !v.pz && X && v.ST)
    for (const q of X.o) {
      const c = v.ST.cap[q.j],
        cycle = v.ST.o % OWL_CYCLE,
        x = v.P[v.me][0],
        al = c ? 1 : v.ST.al[q.j];
      if (c ? c.t >= OWL_GRAB : !(al > 0.01 || (cycle > OWL_WATCH - OWL_WARN && x > q.x - 8 && x < q.x + 5))) continue;
      const at2d = (dy) => {
        q.owl.getWorldPosition(owlBar.p);
        owlBar.p.y += dy;
        owlBar.p.project(cam);
        return owlBar.p.z > 1 ? null : [((owlBar.p.x + 1) * innerWidth) / 2, ((1 - owlBar.p.y) * innerHeight) / 2];
      };
      let pos = at2d(1.6);
      if (!pos) continue; // atrás da câmera
      // sem espaço acima da cabeça: vai para baixo das patas, sem cobrir a coruja
      const below = pos[1] < 92;
      if (below) pos = at2d(-0.45) || pos;
      const s = owlBar.box.style;
      s.transform = below ? 'translate(-50%,0)' : 'translate(-50%,-100%)';
      // se a coruja sair da tela, a barra fica na borda
      s.left = Math.max(56, Math.min(innerWidth - 56, pos[0])) + 'px';
      s.top = Math.max(below ? 62 : 86, Math.min(innerHeight - 40, pos[1])) + 'px';
      owlBar.eye.textContent = al >= 1 ? '❗' : '👁';
      owlBar.fill.style.width = al * 100 + '%';
      owlBar.fill.style.background = al < 0.4 ? '#ffe066' : al < 0.75 ? '#ff9a36' : '#ff3b26';
      show = true;
      break;
    }
  owlBar.box.style.display = show ? 'flex' : 'none';
}
