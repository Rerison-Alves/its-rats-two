const CH = [];
function batch(list, geo, m, cast, kind) {
  const cells = new Map();
  for (const mx of list) {
    const k = Math.floor(mx.elements[12] / 24) + ',' + Math.floor(mx.elements[14] / 24);
    (cells.get(k) || cells.set(k, []).get(k)).push(mx);
  }
  for (const l of cells.values()) {
    const c = new THREE.Vector3();
    l.forEach((m_) => {
      c.x += m_.elements[12] / l.length;
      c.y += m_.elements[13] / l.length;
      c.z += m_.elements[14] / l.length;
    });
    const g = new THREE.BufferGeometry();
    for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
    if (geo.index) g.setIndex(geo.index);
    g.boundingSphere = new THREE.Sphere(c, 26);
    const im = new THREE.InstancedMesh(g, m, l.length);
    l.forEach((m_, i) => im.setMatrixAt(i, m_));
    im.castShadow = cast;
    im.receiveShadow = true;
    if (l[0].tint) l.forEach((m_, i) => im.setColorAt(i, m_.tint));
    level.add(im);
    CH.push({ o: im, c, kind });
  }
}
const build1 = build;
build = (n) => {
  CH.length = 0;
  build1(n);
  const parts = new Map(),
    rocks = new Map();
  for (const o of level.children.slice()) {
    if (o.userData.tree) {
      o.updateMatrix();
      const u = o.userData,
        far = !!u.far,
        h = o.children[0].scale,
        c_ = o.children[1].scale;
      for (const lv of far ? [1, 2] : [0, 1, 2]) {
        const e = TREE.build(u.style, u.variant, lv, u.radius);
        for (const [g, m, sc_] of [
          [e.wood, TREE.woodM, h],
          [e.leaves, TREE.leafM(e.tex, u.color), c_],
        ]) {
          const kind = (far ? 'F' : 'L') + lv,
            k = kind + g.uuid + m.uuid;
          (parts.get(k) || parts.set(k, { g, m, kind, l: [] }).get(k)).l.push(
            o.matrix.clone().multiply(new THREE.Matrix4().makeScale(sc_.x, sc_.y, sc_.z)),
          );
        }
      }
      level.remove(o);
    } else if (o.isInstancedMesh && !o.frustumCulled) {
      const l = [];
      for (let i = 0; i < o.count; i++) {
        const m_ = new THREE.Matrix4();
        o.getMatrixAt(i, m_);
        l.push(m_);
      }
      level.remove(o);
      batch(l, o.geometry, o.material, false, 'far');
    } else if (o.isInstancedMesh) {
      CH.push({ o, c: o.geometry.boundingSphere.center, kind: 'grass' });
    } else if (o.isMesh && ROCK.includes(o.geometry)) {
      o.updateMatrix();
      const k = ROCK.indexOf(o.geometry) % 3;
      (rocks.get(k) || rocks.set(k, { g: ROCK[k], m: rockMat[k], l: [] }).get(k)).l.push(o.matrix.clone());
      level.remove(o);
    }
  }
  for (const q of parts.values()) batch(q.l, q.g, q.m, q.kind == 'L0' || q.kind == 'L1', q.kind);
  for (const r of rocks.values()) batch(r.l, r.g, r.m, false, 'any');
};
mice.forEach((m) => {
  let n = 0;
  m.traverse((o) => {
    if (o.material && o.material.alphaMap && n++ % 2) o.visible = false;
  });
});
function OPT() {
  for (const q of CH) {
    const d = Math.hypot(cam.position.x - q.c.x, cam.position.z - q.c.z);
    q.o.visible =
      q.kind == 'L0'
        ? d < 23
        : q.kind == 'L1'
          ? d >= 23 && d < 40
          : q.kind == 'F1'
            ? d < 40
            : q.kind == 'L2' || q.kind == 'F2'
              ? d >= 40 && d < 60
              : q.kind == 'near'
                ? d < 24
                : q.kind == 'mid'
                  ? d >= 24 && d < 55
                  : q.kind == 'grass'
                    ? d < 46
                    : d < 55;
  }
  ren.shadowMap.autoUpdate = false;
  // As animações dos personagens mudam a silhueta a cada frame; atualizar
  // sombras alternadas fazia a sombra deles parecer atrasada e tremida.
  ren.shadowMap.needsUpdate = true;
}
