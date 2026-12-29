function tex(base, n, rx, ry) {
  const S = 128,
    c = document.createElement('canvas'),
    m = document.createElement('canvas');
  c.width = c.height = m.width = m.height = S;
  const g = c.getContext('2d'),
    q = m.getContext('2d'),
    hs = new Float32Array(S * S);
  for (let i = 0; i < n; i++) {
    const x = Math.random() * S,
      y = Math.random() * S,
      r = 8 + Math.random() * 14;
    for (let v = 0; v < S * S; v++) {
      const d = Math.hypot((v % S) - x, ((v / S) | 0) - y) / r;
      if (d < 1) hs[v] = Math.max(hs[v], Math.sqrt(1 - d * d));
    }
  }
  const a = g.createImageData(S, S),
    b = q.createImageData(S, S),
    at = (x, y) => hs[((y + S) % S) * S + ((x + S) % S)];
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4,
        v = new THREE.Vector3((at(x - 1, y) - at(x + 1, y)) * 3, (at(x, y + 1) - at(x, y - 1)) * 3, 1).normalize();
      for (let j = 0; j < 3; j++) {
        a.data[i + j] = base[j] * (0.7 + 0.35 * at(x, y) + Math.random() * 0.08);
        b.data[i + j] = (v.getComponent(j) * 0.5 + 0.5) * 255;
      }
      a.data[i + 3] = b.data[i + 3] = 255;
    }
  g.putImageData(a, 0, 0);
  q.putImageData(b, 0, 0);
  const t = [c, m].map((e) => {
    const t = new THREE.CanvasTexture(e);
    t.wrapS = t.wrapT = 1000;
    t.repeat.set(rx, ry);
    return t;
  });
  return new THREE.MeshStandardMaterial({ map: t[0], normalMap: t[1], roughness: 0.85 });
}
