function paint(n, draw, o) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d');
  draw(x, n);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = 1000;
  if (o) {
    const d = x.getImageData(0, 0, n, n).data,
      m = document.createElement('canvas');
    m.width = m.height = n;
    const q = m.getContext('2d'),
      im = q.createImageData(n, n),
      at = (a, b) => d[(((b + n) % n) * n + ((a + n) % n)) * 4] / 255;
    for (let y = 0; y < n; y++)
      for (let a = 0; a < n; a++) {
        const i = (y * n + a) * 4,
          v = new THREE.Vector3((at(a - 1, y) - at(a + 1, y)) * 3, (at(a, y + 1) - at(a, y - 1)) * 3, 1).normalize();
        for (let j = 0; j < 3; j++) im.data[i + j] = v.getComponent(j) * 127 + 128;
        im.data[i + 3] = 255;
      }
    q.putImageData(im, 0, 0);
    const nm = new THREE.CanvasTexture(m);
    nm.wrapS = nm.wrapT = 1000;
    return new THREE.MeshStandardMaterial({ map: t, normalMap: nm, roughness: 0.95 });
  }
  return t;
}
const R_ = Math.random;
const bark = paint(
  128,
  (x, n) => {
    x.fillStyle = '#4a2f1c';
    x.fillRect(0, 0, n, n);
    for (let i = 0; i < 260; i++) {
      x.fillStyle = ['#6b4528', '#2e1c10', '#7d5833'][i % 3];
      x.fillRect(R_() * n, R_() * n, 2 + R_() * 4, 10 + R_() * 35);
    }
  },
  1,
);
const grass = paint(
  128,
  (x, n) => {
    x.fillStyle = '#3f6b1f';
    x.fillRect(0, 0, n, n);
    for (let i = 0; i < 700; i++) {
      x.fillStyle = ['#5a8f28', '#2f5416', '#7aa834', '#6b5a2a'][i % 4];
      x.beginPath();
      x.ellipse(R_() * n, R_() * n, 1 + R_() * 4, 1 + R_() * 2, R_() * 3, 0, 7);
      x.fill();
    }
  },
  1,
);
const stone = paint(
  128,
  (x, n) => {
    x.fillStyle = '#6d665a';
    x.fillRect(0, 0, n, n);
    for (let i = 0; i < 250; i++) {
      x.fillStyle = ['#8a8272', '#4d473e', '#5d6a42'][i % 3];
      x.beginPath();
      x.arc(R_() * n, R_() * n, 2 + R_() * 9, 0, 7);
      x.fill();
    }
  },
  1,
);
const wood = bark;
grass.map.repeat.set(1, 1);
const wind = (m, a) => {
  m.onBeforeCompile = (s) => {
    s.uniforms.time = time;
    s.vertexShader =
      'uniform float time;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 #ifdef USE_INSTANCING
 vec3 o=instanceMatrix[3].xyz;
 #else
 vec3 o=modelMatrix[3].xyz;
 #endif
 transformed.x+=sin(time*1.8+o.x+position.y*2.+position.z)*${a};`,
      );
  };
  m.customProgramCacheKey = () => 'w' + a;
  return m;
};
const leafTex = paint(128, (x, n) => {
  for (let i = 0; i < 55; i++) {
    x.save();
    x.translate(14 + R_() * 100, 14 + R_() * 100);
    x.rotate(R_() * 7);
    x.fillStyle = ['#2f6b1c', '#4f9428', '#78ad2c', '#3d7d20'][i % 4];
    x.beginPath();
    x.moveTo(-12, 0);
    x.quadraticCurveTo(0, -9, 12, 0);
    x.quadraticCurveTo(0, 9, -12, 0);
    x.fill();
    x.strokeStyle = '#a5c85a';
    x.beginPath();
    x.moveTo(-10, 0);
    x.lineTo(10, 0);
    x.stroke();
    x.restore();
  }
});
const leaves = wind(new THREE.MeshLambertMaterial({ map: leafTex, alphaTest: 0.5, side: 2, emissive: 0x14240a }), 0.07);
// copa de cartões de folhas; os 3 níveis de LOD têm o mesmo contorno redondo
const rockG = new THREE.DodecahedronGeometry(1, 1),
  blade = new THREE.ConeGeometry(0.05, 0.5, 3);
blade.translate(0, 0.25, 0);
const aom = new THREE.MeshBasicMaterial({
    map: paint(64, (x) => {
      const q = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      q.addColorStop(0, 'rgba(0,0,0,.65)');
      q.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = q;
      x.fillRect(0, 0, 64, 64);
    }),
    transparent: true,
    depthWrite: false,
  }),
  plane = new THREE.PlaneGeometry(1, 1);
const ao = (par, x, y, z, sx, sz) => {
  const m = mesh(par, plane, aom, x, y + 0.04, z, sx, sz, 1);
  m.rotation.x = -Math.PI / 2;
  m.castShadow = false;
  return m;
};
// céu com nuvens em movimento e pássaros
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(70, 32, 16),
  new THREE.ShaderMaterial({
    side: 1,
    fog: false,
    depthWrite: false,
    uniforms: { time },
    vertexShader:
      'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float time;varying vec3 d;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 v=normalize(d);vec2 p=v.xz/(abs(v.y)+.18)*1.7+vec2(time*.04,time*.015);float c=n(p)*.55+n(p*2.3)*.3+n(p*5.)*.15;vec3 s=mix(vec3(.55,.75,.85),vec3(.13,.4,.78),clamp(v.y*2.,0.,1.));s=mix(vec3(.24,.4,.2),s,smoothstep(-.06,.03,v.y));gl_FragColor=vec4(mix(s,vec3(.92,.9,.86),smoothstep(.48,.75,c)*step(0.,v.y)),1.);}`,
  }),
);
sc.add(sky);
const birdG = new THREE.BufferGeometry().setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0, 0, 0, -0.25, 0, 0.8, 0.2, 0, 0, 0, 0, 0, 0.2, 0, 0, -0.25, 0, -0.8], 3),
  ),
  birds = Array.from({ length: 7 }, () => {
    const b = new THREE.Mesh(birdG, new THREE.MeshBasicMaterial({ color: 0x222a33, side: 2, fog: false }));
    sc.add(b);
    return b;
  });
// pelos em camadas (shell texturing)
const hair = paint(128, (x, n) => {
  x.fillStyle = '#000';
  x.fillRect(0, 0, n, n);
  for (let i = 0; i < 2600; i++) {
    const v = (80 + R_() * 175) | 0;
    x.fillStyle = `rgb(${v},${v},${v})`;
    x.fillRect(R_() * n, R_() * n, 2, 2);
  }
});
hair.repeat.set(3, 2);
const furry = (m) => {
  const list = [];
  m.traverse((o) => {
    if (o.geometry == ball && o.scale.x > 0.15 && [0xa9a4b5, 0xe8d3b8].includes(o.material.color.getHex()))
      list.push(o);
  });
  for (const o of list)
    for (let i = 1; i < 7; i++) {
      const s = new THREE.Mesh(
        ball,
        new THREE.MeshLambertMaterial({
          color: o.material.color.clone().multiplyScalar(0.8 + i * 0.05),
          alphaMap: hair,
          alphaTest: 0.2 + i * 0.1,
        }),
      );
      s.scale.setScalar(1 + i * 0.028);
      o.add(s);
    }
};
