import * as THREE from 'three';

// Ratinha aventureira — modelo procedural, sem GLB, imagens ou texturas externas.
// Eixo frontal: +X | Altura: +Y | Lados do personagem: +/-Z
export function createRatinha() {
  const root = new THREE.Group();
  root.name = 'Ratinha_Vector';

  const material = (color, roughness = 0.92) => new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0,
    flatShading: true,
  });

  const M = {
    fur: material(0x777b80),
    furLight: material(0xa4a3a0),
    furShadow: material(0x555b62),
    muzzle: material(0xe6d9c8),
    ear: material(0xb96855),
    earLight: material(0xd88970),
    nose: material(0xb95148),
    eye: material(0x171719, 0.28),
    eyeLight: material(0xfff4df, 0.24),
    hood: material(0x59636e),
    hoodLight: material(0x7d8790),
    hoodDark: material(0x414b56),
    dress: material(0xd8cbb6),
    dressLight: material(0xeee2cf),
    dressShade: material(0xb9aa96),
    scarf: material(0xa84f2e),
    scarfLight: material(0xc66b3e),
    scarfDark: material(0x783a29),
    leather: material(0x70452d),
    leatherLight: material(0x98613c),
    leatherDark: material(0x4b3025),
    boot: material(0x57382a),
    bootLight: material(0x805238),
    sole: material(0x30251f),
    metal: material(0xb6a17d),
    stitch: material(0xd1b48c),
    pink: material(0xc87878),
  };

  const add = (parent, geometry, mat, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) => {
    const o = new THREE.Mesh(geometry, mat);
    o.position.set(...p);
    o.scale.set(...s);
    o.rotation.set(...r);
    o.castShadow = true;
    o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  const ball = (parent, mat, p, s, seg = 12) => add(
    parent,
    new THREE.SphereGeometry(1, seg, Math.max(7, Math.floor(seg * 0.7))),
    mat, p, s,
  );
  const box = (parent, mat, p, s, r = [0, 0, 0]) => add(
    parent, new THREE.BoxGeometry(...s), mat, p, [1, 1, 1], r,
  );
  const cylinder = (parent, mat, p, radiusTop, radiusBottom, height, sides = 10, r = [0, 0, 0]) => add(
    parent,
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, sides, 1, false),
    mat, p, [1, 1, 1], r,
  );
  const link = (parent, mat, a, b, radiusA, radiusB = radiusA, sides = 8) => {
    const start = new THREE.Vector3(...a);
    const end = new THREE.Vector3(...b);
    const direction = new THREE.Vector3().subVectors(end, start);
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radiusB, radiusA, direction.length(), sides, 1, false),
      mat,
    );
    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const tube = (parent, mat, points, radius = 0.012, segments = 18, sides = 6) => {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    return add(parent, new THREE.TubeGeometry(curve, segments, radius, sides, false), mat);
  };
  const group = (parent, p = [0, 0, 0]) => {
    const g = new THREE.Group();
    g.position.set(...p);
    parent.add(g);
    return g;
  };

  // Pés, pernas e saia.
  for (const side of [-1, 1]) {
    const z = side * 0.145;
    ball(root, M.dressShade, [-0.035, 0.48, z], [0.13, 0.22, 0.115], 10);
    cylinder(root, M.dressShade, [-0.035, 0.34, z], 0.09, 0.105, 0.18, 9);
    ball(root, M.boot, [0.005, 0.145, z], [0.19, 0.12, 0.125], 10);
    ball(root, M.bootLight, [0.075, 0.19, z], [0.145, 0.105, 0.12], 9);
    box(root, M.sole, [0.035, 0.075, z], [0.34, 0.055, 0.23]);
    // Cano, língua e tiras da bota.
    cylinder(root, M.boot, [-0.045, 0.285, z], 0.088, 0.105, 0.19, 9);
    box(root, M.leatherLight, [0.015, 0.30, z + side * 0.004], [0.18, 0.035, 0.19]);
    for (let k = 0; k < 2; k++) {
      box(root, M.leather, [-0.035, 0.245 + k * 0.075, z], [0.19, 0.025, 0.19]);
      box(root, M.stitch, [0.066, 0.245 + k * 0.075, z + side * 0.096], [0.065, 0.012, 0.009]);
    }
  }

  // Vestido creme com painéis verticais para a pintura vetorial.
  cylinder(root, M.dress, [-0.025, 0.78, 0], 0.145, 0.345, 0.66, 14);
  cylinder(root, M.dressLight, [0.005, 0.465, 0], 0.34, 0.35, 0.035, 14);
  for (let n = 0; n < 10; n++) {
    const angle = (Math.PI * 2 * n) / 10;
    const z = Math.sin(angle) * 0.315;
    const x = -0.025 + Math.cos(angle) * 0.17;
    const pleat = box(root, n % 2 ? M.dressLight : M.dressShade,
      [x, 0.78, z], [0.014, 0.55, 0.035], [0, -angle, 0]);
    pleat.material = n % 2 ? M.dressLight : M.dressShade;
  }
  // Cintura e corpete.
  ball(root, M.dress, [-0.02, 1.105, 0], [0.22, 0.22, 0.205], 11);
  box(root, M.leatherLight, [0.13, 0.98, 0], [0.035, 0.065, 0.34]);
  box(root, M.metal, [0.155, 0.98, 0], [0.025, 0.075, 0.07]);

  // Capinha azul-cinza e mangas largas.
  ball(root, M.hood, [-0.01, 1.29, 0], [0.25, 0.32, 0.31], 12);
  cylinder(root, M.hood, [-0.015, 1.23, 0], 0.22, 0.365, 0.48, 12);
  cylinder(root, M.hoodDark, [-0.015, 0.995, 0], 0.36, 0.37, 0.055, 12);
  for (const side of [-1, 1]) {
    const shoulder = [0.0, 1.43, side * 0.235];
    const elbow = [0.055, 1.14, side * 0.36];
    const cuff = [0.105, 0.91, side * 0.38];
    link(root, M.hood, shoulder, elbow, 0.13, 0.115, 10);
    ball(root, M.hoodLight, elbow, [0.13, 0.16, 0.13], 10);
    link(root, M.hood, elbow, cuff, 0.115, 0.095, 10);
    cylinder(root, M.dressShade, cuff, 0.1, 0.11, 0.075, 9, [0, 0, -side * 0.12]);
    // Mãos pequenas saindo das mangas.
    ball(root, M.furLight, [0.16, 0.82, side * 0.385], [0.09, 0.13, 0.075], 10);
    for (let f = 0; f < 3; f++) {
      link(root, M.furLight,
        [0.19, 0.79, side * (0.36 + f * 0.018)],
        [0.225, 0.735, side * (0.35 + f * 0.025)], 0.022, 0.016, 6);
    }
    // Bainha clara da manga.
    cylinder(root, M.dressLight, [0.105, 0.91, side * 0.38], 0.105, 0.105, 0.045, 10);
  }
  // Painéis triangulares sobre a capa para dar silhueta de poncho.
  for (const side of [-1, 1]) {
    const panel = new THREE.Mesh(
      new THREE.ConeGeometry(0.31, 0.48, 4, 1, false), M.hoodLight,
    );
    panel.position.set(-0.015, 1.22, side * 0.205);
    panel.rotation.set(Math.PI / 2, 0, side * -0.08);
    panel.scale.set(0.7, 1, 0.75);
    panel.castShadow = true;
    root.add(panel);
  }

  // Pescoço e cachecol volumoso cor de terracota.
  cylinder(root, M.fur, [0.02, 1.48, 0], 0.105, 0.11, 0.19, 10);
  const scarfRing = add(root, new THREE.TorusGeometry(0.205, 0.075, 8, 16), M.scarf,
    [-0.005, 1.48, 0], [1, 1, 1], [0, Math.PI / 2, 0]);
  ball(root, M.scarfLight, [0.205, 1.39, 0.025], [0.075, 0.22, 0.09], 9);
  box(root, M.scarf, [0.205, 1.31, 0.035], [0.075, 0.26, 0.13], [0, 0, -0.08]);
  for (let k = 0; k < 4; k++) {
    tube(root, M.scarfDark,
      [[0.247, 1.2, -0.025 + k * 0.035], [0.25, 1.13, -0.025 + k * 0.035], [0.235, 1.08, -0.025 + k * 0.035]],
      0.006, 7, 4);
  }

  // Cabeça, focinho e capuz que emoldura o rosto.
  ball(root, M.fur, [0.035, 1.72, 0], [0.31, 0.29, 0.285], 14);
  ball(root, M.furLight, [0.245, 1.66, 0], [0.16, 0.17, 0.225], 12);
  ball(root, M.muzzle, [0.335, 1.635, 0], [0.105, 0.105, 0.17], 12);
  for (const side of [-1, 1]) {
    ball(root, M.muzzle, [0.365, 1.66, side * 0.075], [0.085, 0.072, 0.085], 10);
    ball(root, M.eye, [0.275, 1.79, side * 0.125], [0.045, 0.064, 0.043], 12);
    ball(root, M.eyeLight, [0.303, 1.818, side * 0.135], [0.014, 0.019, 0.014], 8);
    // Sobrancelha e três bigodes de cada lado.
    tube(root, M.furShadow,
      [[0.29, 1.86, side * 0.09], [0.30, 1.88, side * 0.13], [0.285, 1.87, side * 0.17]], 0.009, 6, 5);
    for (let k = 0; k < 3; k++) {
      const y = 1.62 - k * 0.035;
      tube(root, M.furLight,
        [[0.405, y, side * 0.085], [0.47, y + (k - 1) * 0.025, side * 0.19], [0.485, y + (k - 1) * 0.04, side * 0.255]],
        0.0045, 8, 4);
    }
    // Orelhas grandes, com interior rosado.
    ball(root, M.furShadow, [-0.015, 1.98, side * 0.245], [0.11, 0.19, 0.105], 10);
    ball(root, M.ear, [0.045, 2.005, side * 0.265], [0.045, 0.14, 0.075], 10);
    ball(root, M.earLight, [0.075, 2.015, side * 0.268], [0.018, 0.095, 0.052], 9);
  }
  // Nariz triangular, boca e queixo.
  const nose = add(root, new THREE.ConeGeometry(0.035, 0.075, 5), M.nose,
    [0.455, 1.665, 0], [1, 1, 0.85], [0, 0, -Math.PI / 2]);
  tube(root, M.furShadow, [[0.445, 1.61, 0], [0.448, 1.585, 0], [0.43, 1.575, -0.025]], 0.006, 6, 5);
  tube(root, M.furShadow, [[0.448, 1.585, 0], [0.43, 1.575, 0.025]], 0.006, 6, 5);

  // Capuz contornando a cabeça, com aba frontal e tecido posterior.
  add(root, new THREE.TorusGeometry(0.305, 0.065, 8, 18), M.hoodDark,
    [-0.045, 1.72, 0], [1, 1.08, 1], [0, Math.PI / 2, 0]);
  ball(root, M.hood, [-0.12, 1.78, 0], [0.19, 0.31, 0.36], 11);
  ball(root, M.hoodLight, [0.13, 1.93, 0], [0.16, 0.075, 0.28], 10);
  box(root, M.hoodDark, [0.235, 1.88, 0], [0.045, 0.045, 0.43]);

  // Mochila de couro nas costas.
  ball(root, M.leatherDark, [-0.285, 1.22, 0], [0.19, 0.31, 0.26], 10);
  box(root, M.leather, [-0.405, 1.22, 0], [0.07, 0.33, 0.34]);
  box(root, M.leatherLight, [-0.445, 1.22, 0], [0.025, 0.18, 0.26]);
  box(root, M.leather, [-0.46, 1.12, 0], [0.035, 0.12, 0.25]);
  for (const side of [-1, 1]) {
    link(root, M.leatherLight, [-0.26, 1.45, side * 0.19], [0.08, 1.08, side * 0.20], 0.025, 0.022, 7);
    ball(root, M.metal, [-0.45, 1.14, side * 0.115], [0.025, 0.025, 0.025], 8);
  }
  // Rolinho preso no alto da mochila.
  cylinder(root, M.dressShade, [-0.30, 1.57, 0], 0.09, 0.09, 0.32, 9, [Math.PI / 2, 0, 0]);
  cylinder(root, M.leather, [-0.30, 1.57, 0], 0.095, 0.095, 0.045, 9, [Math.PI / 2, 0, 0]);

  // Bolsa lateral e alça transversal.
  link(root, M.leatherDark, [-0.21, 1.40, 0.24], [0.26, 0.88, 0.29], 0.026, 0.026, 7);
  ball(root, M.leather, [0.12, 0.92, 0.33], [0.16, 0.21, 0.13], 10);
  box(root, M.leatherLight, [0.20, 1.01, 0.34], [0.045, 0.13, 0.20]);
  box(root, M.leatherDark, [0.225, 0.98, 0.34], [0.018, 0.035, 0.11]);
  ball(root, M.metal, [0.242, 0.98, 0.34], [0.016, 0.022, 0.022], 7);
  // Pequeno cantil preso à bolsa.
  cylinder(root, M.leatherLight, [0.02, 0.79, 0.37], 0.045, 0.055, 0.16, 8);
  cylinder(root, M.leatherDark, [0.02, 0.88, 0.37], 0.035, 0.035, 0.035, 8);

  // Cauda rosada saindo por trás do vestido.
  ball(root, M.fur, [-0.23, 0.48, 0], [0.09, 0.09, 0.085], 9);
  tube(root, M.pink,
    [[-0.25, 0.49, 0], [-0.48, 0.34, 0], [-0.72, 0.38, -0.015], [-0.88, 0.59, -0.02], [-0.92, 0.83, -0.015]],
    0.027, 28, 7);
  tube(root, M.ear, [[-0.25, 0.49, 0.025], [-0.49, 0.35, 0.015], [-0.72, 0.40, 0], [-0.86, 0.62, 0]], 0.006, 20, 5);

  root.userData = { type: 'ratinha', frontAxis: '+X', procedural: true };
  return root;
}

export default createRatinha;
