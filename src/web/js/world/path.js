water.transparent = false;
// trilha curva: x = distância percorrida, z = lateral
const TH = (x) => 0.95 * Math.sin(x / 19) + 0.45 * Math.sin(x / 8.5 + 1) * Math.min(1, Math.abs(x) / 20),
  PT = [];
{
  let X = 0,
    Z = 0;
  for (let i = 0; i <= 1600; i++) {
    const x = i / 4 - 40;
    PT.push([X, Z]);
    X += Math.cos(TH(x)) * 0.25;
    Z += Math.sin(TH(x)) * 0.25;
  }
}
let RIV = [];
const warp = (x, z) => {
  let d = 0;
  for (const [a, b] of RIV) {
    const f = Math.max(0, 1 - Math.max(0, a - 2 - x, x - b - 2) / 3.5);
    if (f) d += f * (Math.sin(z * 0.5 + a) * 0.95 + Math.sin(z * 1.15 + a * 2) * 0.3);
  }
  return d;
};
const at = (x, z, y = 0, v = new THREE.Vector3()) => {
  x += warp(x, z);
  const q = Math.max(0, Math.min(1599, (x + 40) * 4)),
    i = q | 0,
    f = q - i,
    a = PT[i],
    c = PT[i + 1],
    t = TH(x);
  return v.set(a[0] + (c[0] - a[0]) * f - Math.sin(t) * (z - 3), y, a[1] + (c[1] - a[1]) * f + Math.cos(t) * (z - 3));
};
const place = (o, x, y = 0, z = 3) => {
    at(x, z, y, o.position);
    o.rotation.y = -TH(x);
    return o;
  },
  node = (x, y, z) => {
    const o = place(new THREE.Group(), x, y, z);
    level.add(o);
    return o;
  };
// imagens pintadas de floresta para o fundo
const painting = (w, hh, n, col) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = hh;
  const q = c.getContext('2d');
  for (let i = 0; i < n; i++) {
    const x = ((i + rnd()) * w) / n,
      y = hh * (0.3 + rnd() * 0.4);
    q.fillStyle = '#3a2a1c';
    q.fillRect(x - 5, y, 10, hh - y);
    for (let j = 0; j < 90; j++) {
      q.fillStyle = col[j % col.length];
      q.beginPath();
      q.arc(x + (((rnd() - 0.5) * w) / n) * 1.3, y + (rnd() - 0.5) * hh * 0.38, 4 + rnd() * 13, 0, 7);
      q.fill();
    }
  }
  q.fillStyle = col[0];
  q.fillRect(0, hh * 0.86, w, hh);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = 1000;
  return t;
};
const ROCK = [0, 1, 2, 3, 4, 5].map((n) => {
  const g = new THREE.IcosahedronGeometry(1, n % 2),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      r =
        0.65 +
        0.6 *
          Math.abs(
            Math.sin(Math.round(x * 9) * 12.9 + Math.round(y * 9) * 78.2 + Math.round(z * 9) * 37.7 + n * 5) % 1,
          );
    p.setXYZ(i, x * r * (1 + (n % 3) * 0.25), y * r * (n % 3 == 2 ? 1.35 : 0.75), z * r);
  }
  g.computeVertexNormals();
  return g;
});
const rockMat = [0x9a948a, 0x7f8578, 0xab9a82].map(
  (c) => new THREE.MeshStandardMaterial({ color: c, map: stone.map, flatShading: true, roughness: 1 }),
);
const lilyTex = paint(128, (x, n) => {
  x.fillStyle = '#55b84a';
  x.fillRect(0, 0, n, n);
  x.strokeStyle = '#9be072';
  x.lineWidth = 3;
  for (let i = 0; i < 13; i++) {
    x.beginPath();
    x.moveTo(64, 64);
    x.lineTo(64 + Math.cos(i * 0.483) * 58, 64 + Math.sin(i * 0.483) * 58);
    x.stroke();
  }
  x.strokeStyle = '#2f7a35';
  x.lineWidth = 9;
  x.beginPath();
  x.arc(64, 64, 60, 0, 7);
  x.stroke();
});
const lily = new THREE.CircleGeometry(1, 28, 0.35, 5.75);
lily.rotateX(-Math.PI / 2);
let X,
  FF,
  level,
  groundAt = () => 0,
  WALLS = [],
  shown = -1,
  logs,
  pulls,
  saws,
  items,
  pads,
  nuts,
  leavesW,
  seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
