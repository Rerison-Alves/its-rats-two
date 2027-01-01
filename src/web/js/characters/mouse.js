function disposeMouseModel(o) {
  if (!o) return;
  const geometries = new Set(),
    materials = new Set(),
    textures = new Set();
  o.traverse((n) => {
    if (n.geometry) geometries.add(n.geometry);
    if (n.material) for (const mat of Array.isArray(n.material) ? n.material : [n.material]) materials.add(mat);
  });
  for (const mat of materials)
    for (const value of Object.values(mat))
      if (value && value.isTexture) textures.add(value);
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
  textures.forEach((t) => t.dispose());
}
function vividMouseTexture(source) {
  const image = source && source.image;
  if (!image || !image.width || !image.height) return source;
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height),
    data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    let r = data[i] / 255,
      g = data[i + 1] / 255,
      b = data[i + 2] / 255;
    const gray = r * 0.2126 + g * 0.7152 + b * 0.0722;
    r = Math.pow(Math.max(0, gray + (r - gray) * 1.35), 0.84) * 1.1;
    g = Math.pow(Math.max(0, gray + (g - gray) * 1.35), 0.84) * 1.1;
    b = Math.pow(Math.max(0, gray + (b - gray) * 1.35), 0.84) * 1.1;
    data[i] = Math.min(255, r * 255);
    data[i + 1] = Math.min(255, g * 255);
    data[i + 2] = Math.min(255, b * 255);
  }
  ctx.putImageData(pixels, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.encoding = THREE.LinearEncoding;
  texture.flipY = source.flipY;
  texture.wrapS = source.wrapS;
  texture.wrapT = source.wrapT;
  texture.minFilter = source.minFilter;
  texture.magFilter = source.magFilter;
  texture.anisotropy = source.anisotropy;
  texture.repeat.copy(source.repeat);
  texture.offset.copy(source.offset);
  texture.center.copy(source.center);
  texture.rotation = source.rotation;
  texture.needsUpdate = true;
  return texture;
}
function createGLTFLoader() {
  const loader = new THREE.GLTFLoader();
  if (typeof MeshoptDecoder != 'undefined') loader.setMeshoptDecoder(MeshoptDecoder);
  return loader;
}
function loadMouseModel(m, index, done) {
  const u = m.userData,
    previous = u.modelIndex,
    token = (u.loadToken || 0) + 1;
  u.loadToken = token;
  u.modelIndex = index;
  u.loading = true;
  createGLTFLoader().load(
    '/' + (index ? 'Lila' : 'Nino') + '.glb',
    (gltf) => {
      if (u.loadToken !== token) {
        disposeMouseModel(gltf.scene);
        return;
      }
      const o = gltf.scene;
      o.traverse((n) => {
        if (n.isMesh) {
          n.castShadow = true;
          n.receiveShadow = true;
          const mat = n.material;
          if (mat.map) {
            const source = mat.map;
            mat.map = vividMouseTexture(source);
            if (mat.emissiveMap === source) mat.emissiveMap = mat.map;
            source.dispose();
          }
          mat.metalnessMap = null;
          mat.roughnessMap = null;
          mat.normalMap = null;
          mat.metalness = 0;
          mat.roughness = 0.94;
          mat.color.setRGB(1, 1, 1);
          mat.emissiveMap = mat.map;
          mat.emissive.setRGB(0.42, 0.42, 0.42);
          mat.emissiveIntensity = 0.65;
          mat.needsUpdate = true;
        }
      });
      if (u.mixer) {
        u.mixer.stopAllAction();
        u.mixer.uncacheRoot(u.model);
      }
      if (u.model) {
        m.remove(u.model);
        disposeMouseModel(u.model);
      }
      m.add(o);
      u.model = o;
      u.mixer = new THREE.AnimationMixer(o);
      u.clips = {};
      u.actions = {};
      for (const c of gltf.animations) u.clips[c.name] = c;
      u.loaded = true;
      u.loading = false;
      u.cur = '';
      if (done) done(true);
    },
    undefined,
    () => {
      if (u.loadToken === token) {
        u.modelIndex = previous;
        u.loading = false;
        if (done) done(false);
      }
    },
  );
}
function mouse(i) {
  const g = new THREE.Group(),
    u = {
      c: document.createElement('canvas'),
      name: null,
      walk: 0,
      sq: 0,
      g: 1,
      vy: 0,
      mixer: null,
      clips: {},
      actions: {},
      cur: '',
      dt: 0.016,
      loaded: false,
      modelIndex: i,
    };
  u.c.width = 256;
  u.c.height = 64;
  const tx = new THREE.CanvasTexture(u.c),
    tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false }));
  tag.scale.set(1.2, 0.3, 1);
  tag.position.y = 1.4;
  g.add(tag);
  u.tx = tx;
  g.userData = u;
  sc.add(g);
  if (THREE.GLTFLoader) loadMouseModel(g, i);
  return g;
}
const mice = [mouse(0), mouse(1)];
