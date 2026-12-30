import * as THREE from 'three';

// Rato aventureiro — modelo procedural, sem GLB, imagens ou texturas externas.
// Eixo frontal: +X | Altura: +Y | Lados do personagem: +/-Z
export function createRato() {
  const root = new THREE.Group();
  root.name = 'Rato_Vector';

  const material = (color, roughness = 0.94) => new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0,
    flatShading: true,
  });
  const M = {
    fur: material(0x996d49),
    furLight: material(0xc18c60),
    furShadow: material(0x68472f),
    muzzle: material(0xe3c9a8),
    ear: material(0xb96e51),
    earLight: material(0xd18a68),
    nose: material(0xb95448),
    eye: material(0x171311, 0.25),
    eyeLight: material(0xffeed8, 0.25),
    shirt: material(0xc6b69c),
    shirtLight: material(0xe0d1b9),
    shirtShade: material(0x9c8a73),
    vest: material(0x59613a),
    vestLight: material(0x7c8050),
    vestDark: material(0x3d482e),
    scarf: material(0xb96a32),
    scarfLight: material(0xd28a45),
    scarfDark: material(0x854522),
    pants: material(0x65503d),
    pantsLight: material(0x806449),
    leather: material(0x6e432b),
    leatherLight: material(0x95613d),
    leatherDark: material(0x422b20),
    boot: material(0x513326),
    sole: material(0x2e241d),
    metal: material(0xb99b67),
    stitch: material(0xc7a679),
    pink: material(0xb97874),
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

  // Botas, caneleiras e calças bufantes.
  for (const side of [-1, 1]) {
    const z = side * 0.15;
    ball(root, M.pants, [-0.025, 0.69, z], [0.18, 0.27, 0.14], 11);
    ball(root, M.pantsLight, [0.025, 0.55, z], [0.16, 0.13, 0.135], 10);
    cylinder(root, M.pants, [-0.005, 0.43, z], 0.105, 0.105, 0.20, 10);
    ball(root, M.pantsLight, [-0.005, 0.34, z], [0.12, 0.055, 0.13], 9);
    // Bota com sola, biqueira e cano segmentado.
    box(root, M.sole, [0.06, 0.075, z], [0.37, 0.06, 0.25]);
    ball(root, M.boot, [0.065, 0.16, z], [0.19, 0.12, 0.13], 10);
    ball(root, M.leatherLight, [0.15, 0.19, z], [0.13, 0.09, 0.12], 9);
    cylinder(root, M.boot, [-0.04, 0.285, z], 0.105, 0.115, 0.22, 9);
    box(root, M.leather, [-0.04, 0.34, z], [0.23, 0.045, 0.23]);
    for (let k = 0; k < 3; k++) {
      box(root, k === 1 ? M.leatherLight : M.leatherDark,
        [-0.04, 0.235 + k * 0.065, z], [0.23, 0.024, 0.235]);
      box(root, M.stitch, [0.081, 0.235 + k * 0.065, z + side * 0.118], [0.035, 0.012, 0.008]);
    }
  }

  // Tronco: camisa de manga comprida e colete verde de explorador.
  ball(root, M.shirt, [-0.005, 1.17, 0], [0.245, 0.39, 0.285], 12);
  ball(root, M.shirtLight, [0.135, 1.18, 0], [0.13, 0.30, 0.23], 11);
  // Colete como duas abas frontais, laterais e gola.
  for (const side of [-1, 1]) {
    box(root, M.vest, [0.20, 1.16, side * 0.105], [0.075, 0.49, 0.17], [0, 0, side * -0.035]);
    box(root, M.vestLight, [0.244, 1.16, side * 0.105], [0.018, 0.43, 0.105]);
    box(root, M.vestDark, [0.256, 1.15, side * 0.018], [0.018, 0.46, 0.025]);
    // Costuras e bolsos do colete.
    box(root, M.leather, [0.27, 1.22, side * 0.105], [0.025, 0.12, 0.12]);
    box(root, M.vestLight, [0.287, 1.22, side * 0.105], [0.012, 0.09, 0.105]);
    ball(root, M.metal, [0.295, 1.17, side * 0.105], [0.012, 0.018, 0.018], 7);
  }
  box(root, M.vestDark, [0.235, 0.91, 0], [0.04, 0.055, 0.30]);
  // Fivelas frontais do colete.
  for (const side of [-1, 1]) {
    box(root, M.leatherLight, [0.27, 1.37, side * 0.105], [0.03, 0.035, 0.11]);
    box(root, M.metal, [0.291, 1.37, side * 0.105], [0.012, 0.052, 0.065]);
  }
  // Cinto e fivela.
  box(root, M.leather, [0.225, 0.91, 0], [0.05, 0.07, 0.38]);
  box(root, M.metal, [0.258, 0.91, 0], [0.025, 0.09, 0.09]);
  box(root, M.leatherDark, [0.274, 0.91, 0], [0.012, 0.04, 0.04]);

  // Braços em camisa bege, punhos e mãos.
  for (const side of [-1, 1]) {
    const shoulder = [0.005, 1.42, side * 0.235];
    const elbow = [0.035, 1.12, side * 0.34];
    const wrist = [0.13, 0.91, side * 0.365];
    link(root, M.shirt, shoulder, elbow, 0.13, 0.11, 10);
    ball(root, M.shirtLight, elbow, [0.12, 0.14, 0.115], 10);
    link(root, M.shirt, elbow, wrist, 0.105, 0.075, 10);
    cylinder(root, M.shirtShade, wrist, 0.078, 0.085, 0.07, 9, [0, 0, -side * 0.10]);
    ball(root, M.fur, [0.17, 0.80, side * 0.37], [0.075, 0.12, 0.07], 9);
    for (let f = 0; f < 3; f++) {
      link(root, M.furLight,
        [0.19, 0.77, side * (0.35 + f * 0.018)],
        [0.23, 0.715, side * (0.345 + f * 0.025)], 0.021, 0.014, 6);
    }
    cylinder(root, M.leatherLight, [0.13, 0.91, side * 0.365], 0.084, 0.084, 0.04, 9);
  }

  // Lenço mostarda/laranja em volta do pescoço e ponta caída.
  cylinder(root, M.fur, [0.015, 1.49, 0], 0.105, 0.11, 0.17, 10);
  add(root, new THREE.TorusGeometry(0.205, 0.065, 8, 16), M.scarf,
    [-0.005, 1.49, 0], [1, 1, 1], [0, Math.PI / 2, 0]);
  ball(root, M.scarfLight, [0.215, 1.42, 0.01], [0.075, 0.12, 0.10], 9);
  box(root, M.scarf, [0.22, 1.29, 0.035], [0.075, 0.31, 0.15], [0, 0, -0.045]);
  for (let k = 0; k < 5; k++) {
    tube(root, M.scarfDark,
      [[0.264, 1.16, -0.045 + k * 0.035], [0.265, 1.10, -0.045 + k * 0.035], [0.25, 1.06, -0.045 + k * 0.035]],
      0.006, 7, 4);
  }

  // Cabeça e focinho.
  ball(root, M.fur, [0.035, 1.76, 0], [0.31, 0.29, 0.28], 14);
  ball(root, M.furLight, [0.235, 1.69, 0], [0.15, 0.16, 0.22], 12);
  ball(root, M.muzzle, [0.34, 1.66, 0], [0.105, 0.095, 0.16], 12);
  for (const side of [-1, 1]) {
    ball(root, M.muzzle, [0.36, 1.68, side * 0.07], [0.085, 0.07, 0.08], 10);
    ball(root, M.eye, [0.278, 1.82, side * 0.12], [0.045, 0.062, 0.042], 12);
    ball(root, M.eyeLight, [0.306, 1.845, side * 0.13], [0.014, 0.019, 0.013], 8);
    tube(root, M.furShadow,
      [[0.29, 1.88, side * 0.09], [0.30, 1.90, side * 0.13], [0.285, 1.89, side * 0.17]], 0.009, 6, 5);
    for (let k = 0; k < 3; k++) {
      const y = 1.64 - k * 0.035;
      tube(root, M.furLight,
        [[0.405, y, side * 0.08], [0.47, y + (k - 1) * 0.023, side * 0.18], [0.485, y + (k - 1) * 0.04, side * 0.24]],
        0.0045, 8, 4);
    }
    // Orelhas redondas e rosadas.
    ball(root, M.furShadow, [-0.01, 2.015, side * 0.25], [0.12, 0.18, 0.11], 11);
    ball(root, M.ear, [0.05, 2.035, side * 0.27], [0.05, 0.135, 0.078], 10);
    ball(root, M.earLight, [0.078, 2.045, side * 0.275], [0.018, 0.09, 0.054], 9);
  }
  add(root, new THREE.ConeGeometry(0.035, 0.075, 5), M.nose,
    [0.455, 1.69, 0], [1, 1, 0.85], [0, 0, -Math.PI / 2]);
  tube(root, M.furShadow, [[0.445, 1.63, 0], [0.448, 1.605, 0], [0.43, 1.595, -0.025]], 0.006, 6, 5);
  tube(root, M.furShadow, [[0.448, 1.605, 0], [0.43, 1.595, 0.025]], 0.006, 6, 5);

  // Boné de explorador com aba frontal, copa e faixa.
  ball(root, M.leather, [-0.005, 2.005, 0], [0.27, 0.12, 0.285], 12);
  ball(root, M.leatherLight, [0.015, 2.06, 0], [0.22, 0.085, 0.25], 11);
  ball(root, M.leatherDark, [0.205, 1.99, 0], [0.19, 0.035, 0.29], 10);
  box(root, M.leather, [0.26, 1.985, 0], [0.23, 0.035, 0.32]);
  box(root, M.stitch, [0.12, 2.025, 0], [0.018, 0.015, 0.39]);
  ball(root, M.metal, [0.045, 2.105, 0], [0.035, 0.018, 0.035], 8);

  // Mochila grande nas costas, com bolso frontal e rolo superior.
  ball(root, M.leatherDark, [-0.30, 1.29, 0], [0.22, 0.36, 0.29], 11);
  box(root, M.leather, [-0.445, 1.28, 0], [0.08, 0.39, 0.37]);
  box(root, M.leatherLight, [-0.49, 1.27, 0], [0.022, 0.23, 0.30]);
  box(root, M.leatherDark, [-0.505, 1.17, 0], [0.03, 0.13, 0.28]);
  for (const side of [-1, 1]) {
    link(root, M.leatherLight, [-0.28, 1.50, side * 0.205], [0.13, 1.06, side * 0.22], 0.03, 0.026, 7);
    ball(root, M.metal, [-0.52, 1.17, side * 0.12], [0.022, 0.025, 0.025], 7);
  }
  cylinder(root, M.leatherLight, [-0.33, 1.68, 0], 0.09, 0.09, 0.34, 10, [Math.PI / 2, 0, 0]);
  cylinder(root, M.leatherDark, [-0.33, 1.68, 0], 0.095, 0.095, 0.045, 10, [Math.PI / 2, 0, 0]);
  // Bolsinho lateral da mochila.
  ball(root, M.leather, [-0.35, 1.22, 0.245], [0.11, 0.15, 0.09], 9);
  box(root, M.leatherLight, [-0.28, 1.23, 0.30], [0.025, 0.10, 0.13]);
  ball(root, M.metal, [-0.26, 1.24, 0.30], [0.015, 0.018, 0.018], 7);

  // Bolsa transversal na lateral esquerda do corpo.
  link(root, M.leatherDark, [-0.22, 1.46, 0.22], [0.25, 0.86, 0.31], 0.03, 0.03, 7);
  ball(root, M.leather, [0.17, 0.91, 0.34], [0.18, 0.22, 0.13], 10);
  box(root, M.leatherLight, [0.245, 1.00, 0.35], [0.035, 0.13, 0.20]);
  box(root, M.leatherDark, [0.268, 0.97, 0.35], [0.018, 0.035, 0.11]);
  ball(root, M.metal, [0.282, 0.97, 0.35], [0.014, 0.02, 0.02], 7);
  // Costuras e reforços da bolsa.
  tube(root, M.stitch,
    [[0.19, 0.82, 0.42], [0.29, 0.91, 0.42], [0.27, 1.08, 0.42], [0.16, 1.10, 0.42]],
    0.005, 14, 4);

  // Cauda longa, rosada, curvada para trás.
  ball(root, M.fur, [-0.24, 0.50, 0], [0.09, 0.09, 0.08], 9);
  tube(root, M.pink,
    [[-0.25, 0.50, 0], [-0.49, 0.37, 0], [-0.73, 0.40, -0.015], [-0.91, 0.61, -0.02], [-0.96, 0.92, -0.025]],
    0.03, 30, 7);
  tube(root, M.ear, [[-0.25, 0.50, 0.026], [-0.51, 0.39, 0.018], [-0.75, 0.43, 0.005], [-0.90, 0.66, 0]], 0.006, 20, 5);

  root.userData = { type: 'rato', frontAxis: '+X', procedural: true };
  return root;
}

export default createRato;
