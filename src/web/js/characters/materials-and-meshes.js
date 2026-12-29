const mat = (c, e = 0) =>
  new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: e, roughness: 0.7 });
function mesh(par, geo, m, x, y, z, sx = 1, sy = sx, sz = sx) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.scale.set(sx, sy, sz);
  o.castShadow = o.receiveShadow = true;
  par.add(o);
  return o;
}
const box = new THREE.BoxGeometry(1, 1, 1),
  ball = new THREE.SphereGeometry(1, 16, 12),
  cyl = new THREE.CylinderGeometry(1, 1, 1, 16),
  ring = new THREE.TorusGeometry(1, 0.3, 8, 16);
