function mouse(i) {
  const g = new THREE.Group(),
    body = new THREE.Group(),
    head = new THREE.Group(),
    coat = i ? 0xd99545 : 0x8d684c,
    fur = mat(coat),
    cream = mat(0xfff1dc),
    pink = mat(0xee9c98),
    dark = mat(0x120a0a),
    b = (par, m, x, y, z, a, c = a, d = a, f) => {
      const o = mesh(par, ball, m, x, y, z, a, c, d);
      o.userData.fur = f;
      return o;
    },
    grp = (par, x, y, z) => {
      const o = new THREE.Group();
      o.position.set(x, y, z);
      par.add(o);
      return o;
    };
  g.add(body);
  body.add(head);
  head.position.set(0.1, 0.6, 0);
  b(body, fur, -0.04, 0.31, 0, 0.29, 0.3, 0.25, 1);
  b(body, cream, 0.09, 0.29, 0, 0.2, 0.25, 0.19, 1);
  b(head, fur, 0.03, 0.1, 0, 0.27, 0.24, 0.26, 1);
  const sn = mesh(head, new THREE.ConeGeometry(0.15, 0.28, 14), fur, 0.3, 0.04, 0);
  sn.rotation.z = -Math.PI / 2;
  for (const s of [-1, 1]) b(head, cream, 0.22, 0, s * 0.08, 0.13, 0.09, 0.1);
  b(head, pink, 0.44, 0.04, 0, 0.045);
  const eyes = [],
    ears = [],
    feet = [],
    arms = [],
    wm = new THREE.LineBasicMaterial({ color: 0xf5ead8 });
  for (const s of [-1, 1]) {
    const e = grp(head, -0.06, 0.26, s * 0.19);
    b(e, fur, 0, 0.11, s * 0.07, 0.05, 0.2, 0.19).rotation.y = -s * 0.35;
    b(e, pink, 0.04, 0.11, s * 0.075, 0.03, 0.15, 0.14).rotation.y = -s * 0.35;
    ears.push(e);
    eyes.push(b(head, dark, 0.22, 0.14, s * 0.16, 0.06, 0.07, 0.055));
    b(head, mat(0xffffff, 0.9), 0.27, 0.17, s * 0.18, 0.017);
    for (const d of [-0.04, 0.03, 0.09])
      head.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0.34, 0.02, s * 0.08),
            new THREE.Vector3(0.3, d, s * 0.42),
          ]),
          wm,
        ),
      );
    const f = grp(body, 0, 0.16, s * 0.15);
    b(f, pink, 0.09, -0.11, 0, 0.17, 0.05, 0.075);
    feet.push(f);
    const a = grp(body, 0.12, 0.43, s * 0.23);
    b(a, fur, 0, -0.09, 0, 0.065, 0.12, 0.065, 1);
    b(a, pink, 0.02, -0.21, 0, 0.055, 0.04, 0.055);
    arms.push(a);
  }
  const bag = mat(i ? 0x2f8f86 : 0xb4472f),
    leather = mat(0x6b4020);
  b(body, bag, -0.34, 0.37, 0, 0.15, 0.22, 0.2);
  b(body, leather, -0.39, 0.49, 0, 0.13, 0.09, 0.19);
  mesh(body, cyl, mat(0xd9c28a), -0.32, 0.63, 0, 0.075, 0.4, 0.075).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    const st = mesh(body, new THREE.TorusGeometry(0.25, 0.022, 6, 20), leather, -0.04, 0.34, s * 0.11);
    st.rotation.x = s * 0.12;
  }
  const tail = grp(body, -0.25, 0.14, 0);
  mesh(
    tail,
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(
        [
          [0, 0, 0],
          [-0.35, -0.09, 0.08],
          [-0.66, 0, -0.05],
          [-0.78, 0.34, 0],
        ].map((a) => new THREE.Vector3(...a)),
      ),
      24,
      0.028,
      6,
    ),
    pink,
    0,
    0,
    0,
  );
  if (i) {
    for (let j = 0; j < 5; j++)
      b(
        head,
        mat(0xfdfdfd),
        -0.02 + Math.cos(j * 1.26) * 0.06,
        0.37,
        0.1 + Math.sin(j * 1.26) * 0.06,
        0.04,
        0.025,
        0.04,
      );
    b(head, mat(0xffc52e), -0.02, 0.39, 0.1, 0.035);
  } else {
    mesh(head, new THREE.TorusGeometry(0.19, 0.05, 8, 20), mat(0x4f8f3a), 0, -0.1, 0).rotation.x = Math.PI / 2;
  }
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const tx = new THREE.CanvasTexture(c),
    tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false }));
  tag.scale.set(1.2, 0.3, 1);
  tag.position.y = 1.4;
  g.add(tag);
  g.userData = { body, head, eyes, ears, feet, arms, tail, c, tx, name: null, walk: 0, sq: 0, g: 1, vy: 0 };
  sc.add(g);
  return g;
}
const mice = [mouse(0), mouse(1)];
