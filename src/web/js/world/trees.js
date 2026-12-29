// ===== árvores estilizadas "pintadas": tronco retorcido com raízes e copa de cartões de folhas =====
const TREE = (() => {
  const random = (a) => () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z),
    C = (h) => new THREE.Color(h),
    clamp = (v) => Math.max(0, Math.min(1, v));
  function canvas(draw) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    draw(c.getContext('2d'), random(7));
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  }
  const cut = (draw) => {
    const src = canvas(draw).image,
      d = src.getContext('2d').getImageData(0, 0, 256, 256).data,
      px = new Uint8Array(d.length);
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++) {
        const i = (y * 256 + x) * 4,
          o = ((255 - y) * 256 + x) * 4,
          a = d[i + 3];
        for (let j = 0; j < 3; j++) px[o + j] = a < 200 ? 225 : d[i + j];
        px[o + 3] = a;
      }
    const t = new THREE.DataTexture(px, 256, 256, THREE.RGBAFormat);
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  };
  const gl2 = !!document.createElement('canvas').getContext('webgl2');
  const gray = (v) => `rgb(${v},${v},${v})`;
  // folhas finas e pontudas, caindo (árvore redonda)
  const willowT = cut((g, r) => {
    const leaf = (x, y, a, l, v) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillStyle = gray(v);
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(l * 0.5, -l * 0.14, l, 0);
      g.quadraticCurveTo(l * 0.5, l * 0.14, 0, 0);
      g.fill();
      g.restore();
    };
    for (let i = 0; i < 70; i++)
      leaf(48 + r() * 160, 30 + r() * 130, 1.57 + (r() - 0.5) * 1.5, 50 + r() * 45, (185 + r() * 70) | 0);
    g.fillStyle = gray(215);
    g.beginPath();
    g.arc(128, 128, 22, 0, 7);
    g.fill();
  });
  // tufos de folhinhas arredondadas com borda recortada
  const puffT = cut((g, r) => {
    for (let i = 0; i < 230; i++) {
      const a = r() * 6.28,
        d = Math.sqrt(r()) * 100,
        x = 128 + Math.cos(a) * d,
        y = 128 + Math.sin(a) * d,
        v = (clamp(0.86 + (128 - y) / 600 + (r() - 0.5) * 0.22) * 255) | 0;
      g.fillStyle = gray(v);
      g.beginPath();
      g.ellipse(x, y, 9 + r() * 13, 7 + r() * 9, r() * 3, 0, 7);
      g.fill();
    }
  });
  const barkT = canvas((g, r) => {
    g.fillStyle = '#a5846a';
    g.fillRect(0, 0, 256, 256);
    for (const [col, n, w, h] of [
      ['#86665c', 46, 11, 20],
      ['#c9ac8a', 44, 12, 16],
      ['#6a4f55', 30, 7, 13],
      ['#dcc6a4', 22, 7, 8],
    ])
      for (let i = 0; i < n; i++) {
        g.fillStyle = col;
        const x = r() * 256,
          y = r() * 256;
        g.beginPath();
        for (let k = 0; k < 9; k++) {
          const a = k * 0.7,
            q = 0.5 + r() * 0.7;
          g.lineTo(x + Math.cos(a) * w * q, y + Math.sin(a) * h * q);
        }
        g.fill();
      }
  });
  barkT.wrapS = barkT.wrapT = THREE.RepeatWrapping;
  const woodM = new THREE.MeshStandardMaterial({
    map: barkT,
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.95,
    metalness: 0,
  });
  woodM.userData.kind = 'bark';
  const mats = new Map();
  const leafM = (tex, color) => {
    const k = tex.uuid + color;
    let m = mats.get(k);
    if (m) return m;
    m = wind(
      new THREE.MeshLambertMaterial({ map: tex, color, vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide }),
      0.025,
    );
    const sway = m.onBeforeCompile,
      key = m.customProgramCacheKey();
    m.onBeforeCompile = (s) => {
      sway(s);
      s.fragmentShader = s.fragmentShader
        .split('gl_FrontFacing')
        .join('true')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*.24;');
      if (gl2)
        s.fragmentShader = s.fragmentShader.replace(
          '#include <alphatest_fragment>',
          'diffuseColor.a=clamp((diffuseColor.a-.42)/max(fwidth(diffuseColor.a),.001)+.5,0.,1.);if(diffuseColor.a<.03)discard;',
        );
    };
    m.customProgramCacheKey = () => key + 'leaf';
    m.alphaToCoverage = true;
    m.userData.noGX = true;
    mats.set(k, m);
    return m;
  };
  const sun = V(0.45, 0.75, -0.5).normalize();
  function geo(p, u, c, ix, n) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    if (ix) g.setIndex(ix);
    if (n) g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    else g.computeVertexNormals();
    g.computeBoundingSphere();
    g.userData.shared = true;
    return g;
  }
  // galho: tubo que afina; na base abre em raízes
  function limb(W, pts, r0, r1, roots, sides) {
    const cu = new THREE.CatmullRomCurve3(pts.map((a) => V(...a))),
      N = roots ? [16, 8, 5][LV_] : [8, 5, 3][LV_],
      fr = cu.computeFrenetFrames(N, false),
      first = W.p.length / 3;
    for (let i = 0; i <= N; i++) {
      const t = i / N,
        c = cu.getPointAt(t);
      for (let j = 0; j <= sides; j++) {
        const a = (j / sides) * 6.2832,
          n = fr.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a)),
          f = roots ? Math.pow(Math.max(0, 1 - t * 4.5), 2) : 0;
        let rad =
          (r0 + (r1 - r0) * t) * (1 + f * (0.5 + 1.7 * Math.pow(Math.max(0, Math.cos(Math.atan2(n.z, n.x) * 5)), 3)));
        const p = c.clone().addScaledVector(n, rad);
        if (roots && i == 0) p.y = -0.05;
        const l = 0.72 + 0.42 * clamp(n.dot(sun) * 0.5 + 0.5);
        W.p.push(p.x, p.y, p.z);
        W.u.push(j / sides, p.y * 0.17);
        W.c.push(l * 0.92, l * 0.8, l * 0.68);
      }
    }
    for (let i = 0; i < N; i++)
      for (let j = 0; j < sides; j++) {
        const a = first + i * (sides + 1) + j,
          b = a + sides + 1;
        W.x.push(a, b, a + 1, b, b + 1, a + 1);
      }
  }
  // copa: cartões sobre "almofadas", cor em degradê de baixo para cima
  function canopy(puffs, r, willow, cards, size) {
    const p = [],
      u = [],
      c = [],
      nm = [],
      N_ = (x, y, z) => {
        const q = V(x, y + 0.55, z).normalize();
        nm.push(q.x, q.y, q.z);
      },
      ys = puffs.map((q) => q[1]),
      lo = Math.min(...ys) - 1.6,
      hi = Math.max(...ys) + 1.3,
      stops = (willow ? [0x2f6a2c, 0x52962f, 0x8cca3a, 0xcdee5c] : [0x285e27, 0x43892b, 0x78ba33, 0xc0e34c]).map(C),
      col = new THREE.Color(),
      shade = (t) => {
        t = clamp(t) * 2.999;
        const i = t | 0;
        return col.copy(stops[i]).lerp(stops[i + 1], t - i);
      },
      quad = new THREE.PlaneGeometry(1, 1).toNonIndexed(),
      qp = quad.attributes.position,
      qu = quad.attributes.uv,
      d = new THREE.Object3D(),
      v = V();
    for (const [x, y, z, rx, ry] of puffs) {
      const core = new THREE.IcosahedronGeometry(1, LV_ ? 0 : 1),
        cp = core.attributes.position;
      for (let i = 0; i < cp.count; i++) {
        v.fromBufferAttribute(cp, i);
        const k = shade((y + v.y * ry * 0.7 - lo) / (hi - lo) - 0.32);
        p.push(x + v.x * rx * 0.6, y + v.y * ry * 0.6, z + v.z * rx * 0.6);
        u.push(0.5, 0.5);
        c.push(k.r, k.g, k.b);
        N_(v.x, v.y, v.z);
      }
      core.dispose();
      for (let i = 0; i < cards; i++) {
        const t = 1 - (1.75 * (i + 0.5)) / cards,
          s = Math.sqrt(1 - t * t),
          a = i * 2.39996 + r(),
          n = V(Math.cos(a) * s, t, Math.sin(a) * s),
          pos = V(x + n.x * rx, y + n.y * ry, z + n.z * rx);
        d.position.copy(pos);
        d.up.set(0, 1, 0);
        d.lookAt(pos.clone().add(V(n.x, n.y * (willow ? 0.35 : 1) + (willow ? 0.15 : 0), n.z)));
        if (!willow) d.rotateZ(r() * 6.28);
        else d.rotateZ((r() - 0.5) * 0.5);
        d.scale.setScalar(size * (0.8 + r() * 0.45));
        d.updateMatrix();
        const tone =
          ((pos.y - lo) / (hi - lo)) * 0.62 + (n.y * 0.5 + 0.5) * 0.42 + (r() - 0.5) * 0.14 + n.dot(sun) * 0.08 - 0.04;
        for (let j = 0; j < 6; j++) {
          v.fromBufferAttribute(qp, j).applyMatrix4(d.matrix);
          const k = shade(tone + qp.getY(j) * 0.1);
          p.push(v.x, v.y, v.z);
          u.push(qu.getX(j), qu.getY(j));
          c.push(k.r, k.g, k.b);
          N_(n.x, n.y, n.z);
        }
      }
    }
    quad.dispose();
    return geo(p, u, c, null, nm);
  }
  const cache = new Map();
  let LV_ = 0;
  function build(style, variant, lite, radius) {
    const key = [style, variant, lite, radius].join();
    let e = cache.get(key);
    if (e) return e;
    LV_ = +lite;
    const r = random(variant * 977 + 13),
      W = { p: [], u: [], c: [], x: [] },
      S = [12, 7, 5][lite],
      j = () => (r() - 0.5) * 0.5;
    let puffs;
    if (style == 'bonsai') {
      const fork = [-0.1 + j() * 0.3, 2, 0];
      limb(W, [[0, 0, 0], [0.45, 0.8, 0], [0.2, 1.45, 0], fork], radius, radius * 0.7, true, S + 4);
      limb(W, [fork, [-0.75 + j(), 2.9, 0.1], [-1.15, 3.9 + j(), 0]], radius * 0.62, radius * 0.25, false, S);
      limb(W, [fork, [0.85 + j(), 2.6, 0], [1.1, 3.4, j()], [1.35, 4.2, 0.2]], radius * 0.68, radius * 0.25, false, S);
      limb(
        W,
        [
          [0.25, 1.3, 0],
          [-0.9, 1.85, j()],
          [-1.7, 2.05, 0],
          [-2.5, 2.75, 0.1],
        ],
        radius * 0.4,
        radius * 0.12,
        false,
        S,
      );
      puffs = [
        [-1.2, 4.35, 0, 1.45, 0.8],
        [1.4, 4.55, 0.2, 1.55, 0.85],
        [-2.7, 3.05, 0.1, 1.05, 0.65],
        [0, 5.05, -0.6, 1.35, 0.75],
        [2.45, 3.75, 0, 1.1, 0.7],
        [0.1, 4.3, 1, 1, 0.65],
      ];
    } else if (style == 'beam') {
      limb(
        W,
        [
          [0, 0, 0],
          [0, 2.4, 0],
          [0, 4.8, 0],
          [0, 7.2, 0],
        ],
        radius,
        radius * 0.75,
        true,
        S + 4,
      );
      puffs = [
        [0, 8.2, 0, 1.9, 1.4],
        [1.2, 7.3, 0.3, 1.2, 0.9],
        [-1.1, 7.5, -0.4, 1.2, 0.9],
      ];
    } else {
      limb(
        W,
        [
          [0, 0, 0],
          [0.15 + j() * 0.3, 1.1, 0],
          [-0.05, 2.7, 0],
          [0, 4.3, 0],
        ],
        radius,
        radius * 0.5,
        true,
        S + 4,
      );
      for (const a of [0.5, 2.6, 4.6])
        limb(
          W,
          [
            [0, 2.8, 0],
            [Math.cos(a) * 0.8, 3.8, Math.sin(a) * 0.8],
            [Math.cos(a) * 1.5, 4.6, Math.sin(a) * 1.5],
          ],
          radius * 0.35,
          radius * 0.12,
          false,
          S,
        );
      puffs = [[0, 5.75, 0, 2.15, 1.75]];
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + r() * 0.4;
        puffs.push([
          Math.cos(a) * 1.85,
          4.45 + (i % 3) * 0.55 + j() * 0.4,
          Math.sin(a) * 1.85,
          1.25 + r() * 0.3,
          1.15 + r() * 0.2,
        ]);
      }
    }
    const willow = style != 'bonsai';
    e = {
      wood: geo(W.p, W.u, W.c, W.x),
      leaves: canopy(puffs, r, willow, [70, 24, 9][LV_], (willow ? 1.3 : 1.08) * [1, 1.55, 2.35][LV_]),
      tex: willow ? willowT : puffT,
    };
    cache.set(key, e);
    return e;
  }
  return { geometries: [], random, build, woodM, leafM };
})();

// style: 'willow' (redonda) | 'bonsai' (retorcida) | 'beam' (reta, para derrubar)
function createTree(options = {}) {
  const seed = options.seed ?? 1,
    r = TREE.random((seed * 2654435761) >>> 0),
    {
      style = r() < 0.68 ? 'willow' : 'bonsai',
      height = 5.9 + r() * 0.8,
      trunkRadius = 0.6,
      crownSize = 1,
      crownColor = 0xffffff,
      lite = 0,
    } = options,
    e = TREE.build(style, options.variant ?? seed % 2, lite, trunkRadius),
    k = height / (style == 'willow' ? 6.6 : 5.8),
    tree = new THREE.Group();
  for (const [g, m, s] of [
    [e.wood, TREE.woodM, 1],
    [e.leaves, TREE.leafM(e.tex, crownColor), crownSize],
  ]) {
    const o = new THREE.Mesh(g, m);
    o.scale.set(k * s, k, k * s);
    o.castShadow = o.receiveShadow = true;
    tree.add(o);
  }
  Object.assign(tree.userData, {
    tree: true,
    style,
    variant: options.variant ?? seed % 2,
    radius: trunkRadius,
    color: crownColor,
  });
  return tree;
}

let treeN = 0;
function tree(x, y, z, s) {
  const id = ++treeN,
    t = createTree({ seed: id });
  t.position.set(x, y - 0.1, z);
  t.scale.setScalar(s);
  t.rotation.y = rnd() * 7;
  level.add(t);
}
const hill = (x, z) => {
  let lo = 0,
    hi = 6;
  for (const q of LV[cur].al) {
    const w = Math.max(0, 1 - Math.max(0, q[0] - x, x - q[1]) / 2);
    if (q[2]) hi = Math.max(hi, 6 + 4.6 * w);
    else lo = Math.min(lo, -4.6 * w);
  }
  const d = z < lo ? lo - z : z > hi ? z - hi : 0;
  return Math.min(1, d / 4) * (Math.sin(x * 0.7 + z * 0.4) * 0.6 + Math.sin(x * 0.23 - z * 0.6) * 0.7 + 0.8);
};
const ring1 = new THREE.Mesh(
  new THREE.CylinderGeometry(52, 52, 26, 48, 1, true),
  new THREE.MeshBasicMaterial({
    map: painting(1024, 256, 12, ['#2c5238', '#3b6a44', '#4a7d4c']),
    alphaTest: 0.5,
    side: 1,
    fog: false,
  }),
);
ring1.material.map.repeat.x = 4;
const bbm = new THREE.SpriteMaterial({ map: painting(128, 256, 1, ['#2f6225', '#47862c', '#6ba233']), alphaTest: 0.5 });
const U_ = { p0: { value: new THREE.Vector3() }, p1: { value: new THREE.Vector3() } };
const gm = new THREE.MeshLambertMaterial({ color: 0x8ccf45, side: 2, emissive: 0x1c3308 });
gm.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, U_, { time });
  s.vertexShader =
    'uniform float time;uniform vec3 p0,p1;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
 vec3 o=instanceMatrix[3].xyz;float H=max(position.y,0.);transformed.x+=sin(time*2.+o.x+o.z)*.18*H;
 for(int i=0;i<2;i++){vec3 p=i==0?p0:p1;vec2 d=o.xz+position.xz-p.xz;float k=max(0.,1.-length(d)/.85)*step(abs(p.y-o.y),.8);transformed.xz+=normalize(d+.001)*k*H*1.7;transformed.y*=1.-k*.65;}`,
    );
};
const tuft = (() => {
  const pos = [];
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      r = 0.04 + (i % 3) * 0.05,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r,
      hh = 0.22 + (i % 4) * 0.06;
    pos.push(x - 0.025, 0, z, x + 0.025, 0, z, x + Math.cos(a) * 0.08, hh, z + Math.sin(a) * 0.08);
  }
  const b = new THREE.BufferGeometry();
  b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  b.computeVertexNormals();
  const n = b.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return b;
})();
