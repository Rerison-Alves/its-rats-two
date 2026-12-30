// ===== módulo gráfico: 11 efeitos com interruptor =====
const GX = (() => {
  const KEYS = ['noise', 'normal', 'rough', 'ao', 'hdri', 'soft', 'refl', 'sss', 'part', 'vol', 'grade'],
    NAMES = [
      'Ruído procedural',
      'Normal maps',
      'Roughness PBR',
      'Oclusão de ambiente',
      'Céu HDRI / reflexos',
      'Sombras suaves',
      'Reflexo na água',
      'Luz nas folhas (SSS)',
      'Partículas e névoa',
      'Luz volumétrica',
      'Cor cinematográfica',
    ];
  const PRE = {
      Baixo: ['noise', 'grade'],
      Médio: ['noise', 'normal', 'rough', 'hdri', 'soft', 'part', 'grade'],
      Alto: ['noise', 'normal', 'rough', 'ao', 'hdri', 'soft', 'refl', 'sss', 'part', 'vol', 'grade'],
      Ultra: KEYS,
    },
    Q = {
      Baixo: [512, 8, 150, 0, 1.5],
      Médio: [1024, 8, 350, 0, 2],
      Alto: [1024, 12, 700, 0, 2],
      Ultra: [2048, 16, 1200, 0, 2.25],
    };
  let cfg;
  try {
    cfg = JSON.parse(localStorage.gfx);
  } catch (e) {}
  if (!cfg) cfg = { preset: 'Médio', on: {}, exp: 1, softR: 3, sat: 1.02 };
  const limits = [];
  const use = (name) => {
    cfg.preset = name;
    KEYS.forEach((k) => (cfg.on[k] = PRE[name].includes(k)));
  };
  if (!Object.keys(cfg.on).length) use(cfg.preset);
  const save = () => {
      try {
        localStorage.gfx = JSON.stringify(cfg);
      } catch (e) {}
    },
    V = (x, y, z) => new THREE.Vector3(x, y, z),
    sunDir = V(8, 14, -7).normalize();
  // textura procedural repetível: rgb = normal, a = altura
  const N = 128,
    H = new Float32Array(N * N);
  {
    for (let o = 0, f = 8, w = 0.55; o < 4; o++, f *= 2, w *= 0.5) {
      const L = Array.from({ length: f * f }, Math.random),
        at_ = (x, y) => L[(y % f) * f + (x % f)];
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const u = (x * f) / N,
            v = (y * f) / N,
            i = u | 0,
            j = v | 0,
            a = u - i,
            b = v - j,
            s = a * a * (3 - 2 * a),
            t = b * b * (3 - 2 * b);
          H[y * N + x] +=
            w *
            ((at_(i, j) * (1 - s) + at_(i + 1, j) * s) * (1 - t) +
              (at_(i, j + 1) * (1 - s) + at_(i + 1, j + 1) * s) * t);
        }
    }
  }
  const px = new Uint8Array(N * N * 4),
    h_ = (x, y) => H[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const n = V((h_(x - 1, y) - h_(x + 1, y)) * 5, (h_(x, y - 1) - h_(x, y + 1)) * 5, 1).normalize(),
        i = (y * N + x) * 4;
      px.set([n.x * 127 + 128, n.y * 127 + 128, n.z * 127 + 128, Math.min(255, h_(x, y) * 235)], i);
    }
  const tN = new THREE.DataTexture(px, N, N, THREE.RGBAFormat);
  tN.wrapS = tN.wrapT = THREE.RepeatWrapping;
  tN.magFilter = THREE.LinearFilter;
  tN.minFilter = THREE.LinearMipmapLinearFilter;
  tN.generateMipmaps = true;
  tN.needsUpdate = true;
  const U = {
    uN: { value: tN },
    uNoise: { value: 0 },
    uNm: { value: 0 },
    uRough: { value: 0 },
    uSSS: { value: 0 },
    uSunV: { value: V() },
  };
  // escala, força do relevo, rugosidade, folha
  const KIND = {
    ground: [0.35, 0.3, 0.92, 0],
    grass: [1.6, 0, 1, 0],
    rock: [0.45, 0.55, 0.78, 0],
    bark: [0.8, 0.6, 0.9, 0],
    wood: [0.9, 0.35, 0.62, 0],
    leaf: [1.6, 0.28, 0.7, 1],
    other: [1, 0.2, 0.75, 0],
  };
  const cache = new Map(),
    made = new Set();
  const kind = (m) =>
    m.userData.kind
      ? m.userData.kind
      : m === gm
        ? 'grass'
        : m === leaves || m.map === lilyTex || m.color.getHex() == 0x3d7328
          ? 'leaf'
          : m.map === bark.map
            ? m.color.getHex() == 0xffffff
              ? 'bark'
              : 'wood'
            : m.map === stone.map || rockMat.includes(m)
              ? 'rock'
              : m.vertexColors
                ? 'ground'
                : 'other';
  function convert(m) {
    if (made.has(m)) return m;
    let n = cache.get(m);
    if (n) return n;
    const k = kind(m),
      K = new THREE.Vector4(...KIND[k]),
      orig = m.onBeforeCompile,
      key = m.customProgramCacheKey();
    n = new THREE.MeshStandardMaterial({
      flatShading: !!m.flatShading,
      color: m.color,
      map: m.map,
      alphaTest: m.alphaTest,
      side: m.side,
      vertexColors: m.vertexColors,
      emissive: m.emissive,
      emissiveIntensity: m.emissiveIntensity,
      transparent: m.transparent,
      opacity: m.opacity,
      metalness: 0,
      roughness: 1,
    });
    n.onBeforeCompile = (s) => {
      orig.call(n, s);
      Object.assign(s.uniforms, U, { uK: { value: K } });
      s.vertexShader =
        'varying vec3 vW;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `#include <project_vertex>
 vec4 w_=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 w_=instanceMatrix*w_;
 #endif
 vW=(modelMatrix*w_).xyz;`,
        );
      s.fragmentShader =
        'varying vec3 vW;uniform sampler2D uN;uniform float uNoise,uNm,uRough,uSSS;uniform vec3 uSunV;uniform vec4 uK;float big_,fine_;\n' +
        s.fragmentShader
          .replace(
            '#include <normal_fragment_begin>',
            k == 'grass'
              ? '#include <normal_fragment_begin>\n normal=normalize(vNormal);geometryNormal=normal;'
              : '#include <normal_fragment_begin>',
          )
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
 big_=texture2D(uN,vW.xz*.047).a;fine_=texture2D(uN,(vW.xz+vW.y*.7)*uK.x*.6).a;
 diffuseColor.rgb*=mix(vec3(1.),vec3(.62)+vec3(.62,.78,.45)*big_*.85+fine_*.15-.1,uNoise);
 ${k == 'rock' || k == 'bark' ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.36,.08),uNoise*smoothstep(.45,.7,big_)*.7);' : ''}
 ${k == 'ground' ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.2,.1),uNoise*smoothstep(.62,.78,texture2D(uN,vW.xz*.11).a)*.6);' : ''}`,
          )
          .replace(
            '#include <roughnessmap_fragment>',
            `#include <roughnessmap_fragment>
 float rr=clamp(uK.z+(fine_-.5)*.5,.08,1.);float wet=1.-smoothstep(-.55,-.2,vW.y);rr=mix(rr,.14,wet);diffuseColor.rgb*=1.-.3*wet*uRough;roughnessFactor=mix(1.,rr,uRough);`,
          )
          .replace(
            '#include <normal_fragment_maps>',
            `#include <normal_fragment_maps>
 if(uNm>0.){vec3 wn=inverseTransformDirection(normal,viewMatrix),b_=abs(wn);b_/=b_.x+b_.y+b_.z;vec2 p=texture2D(uN,vW.zy*uK.x).xy*2.-1.,q=texture2D(uN,vW.xz*uK.x).xy*2.-1.,r_=texture2D(uN,vW.xy*uK.x).xy*2.-1.;
 wn+=uK.y*uNm*.8*(b_.x*vec3(0.,p.y,p.x)+b_.y*vec3(q.x,0.,q.y)+b_.z*vec3(r_.x,r_.y,0.));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`,
          )
          .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
 totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.95,.45)*uK.w*uSSS*(pow(max(dot(normalize(-vViewPosition),uSunV),0.),3.)*.9+.06);`,
          );
    };
    n.customProgramCacheKey = () => key + 'gx' + k;
    cache.set(m, n);
    made.add(n);
    return n;
  }
  // reflexo planar (nível da água y=-.35)
  let RT,
    RF,
    hasDepth = ren.capabilities && (ren.capabilities.isWebGL2 || ren.extensions.has('WEBGL_depth_texture'));
  const rcam = new THREE.PerspectiveCamera(),
    TM = new THREE.Matrix4(),
    clip = new THREE.Plane(V(0, 1, 0), 0.36),
    noClip = [],
    clips = [clip],
    size = new THREE.Vector2(),
    tgt = V(),
    dir = V();
  water.uniforms = { time, tN: { value: tN }, uRefl: { value: 1 }, uGlint: { value: 1 } };
  water.vertexShader =
    'varying vec3 p;varying vec2 q;void main(){q=uv;vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
  water.fragmentShader = `uniform float time,uRefl,uGlint;uniform sampler2D tN;varying vec3 p;varying vec2 q;
void main(){float t=time;vec2 f=vec2(q.x*.22,p.z*.07-t*.16);float a=texture2D(tN,f).a,b=texture2D(tN,f*vec2(2.3,1.6)-vec2(0.,t*.11)).a;
vec3 c=mix(vec3(.08,.46,.62),vec3(.22,.72,.78),smoothstep(.38,.62,a));
float s=texture2D(tN,vec2(q.x*.55,p.z*.05-t*.22)+b*.08).a;c=mix(c,vec3(.75,.96,.97),smoothstep(.6,.66,s)*.8);
float edge=min(q.x,q.y-q.x)-.42;float foam=1.-smoothstep(.12,.55,edge+(b-.5)*.7+sin(p.z*3.-t*4.)*.06);
vec3 e=normalize(cameraPosition-p);float fr=pow(1.-abs(e.y),2.);vec3 sky_=mix(vec3(.62,.82,.95),vec3(.16,.42,.2),smoothstep(.45,.6,texture2D(tN,vec2(p.z*.09+a*.05,q.x*.02)).a));
c=mix(c,sky_,uRefl*(.12+.45*fr));c+=uGlint*step(.72,b*a*1.6)*.25;gl_FragColor=vec4(mix(c,vec3(.97,1.,1.),foam),1.);}`;
  water.needsUpdate = true;
  // céu HDRI: mapa de ambiente gerado do próprio céu + sol
  sky.material.uniforms.uExp = { value: 1 };
  sky.material.fragmentShader =
    'uniform float uExp;' + sky.material.fragmentShader.replace(/}\s*$/, 'gl_FragColor.rgb*=uExp;}');
  sky.material.needsUpdate = true;
  let env = null;
  try {
    const es = new THREE.Scene(),
      dg = new THREE.SphereGeometry(70, 24, 16),
      dp = dg.attributes.position,
      dc = [];
    for (let i = 0; i < dp.count; i++) {
      const h = dp.getY(i) / 70;
      dc.push(...(h > 0 ? [0.6 - 0.45 * h, 0.75 - 0.33 * h, 0.85 - 0.05 * h] : [0.16, 0.24, 0.1]));
    }
    dg.setAttribute('color', new THREE.Float32BufferAttribute(dc, 3));
    es.add(new THREE.Mesh(dg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const sd = new THREE.Mesh(
      new THREE.SphereGeometry(5, 12, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.2, 3) }),
    );
    sd.position.copy(sunDir).multiplyScalar(60);
    es.add(sd);
    const pm = new THREE.PMREMGenerator(ren);
    env = pm.fromScene(es, 0, 0.1, 90).texture;
    pm.dispose();
    sd.geometry.dispose();
    sd.material.dispose();
    dg.dispose();
  } catch (e) {
    limits.push('HDRI: sem suporte a mapa de ambiente');
  }
  // partículas 100% na GPU
  const PN = 1500,
    seed_ = new Float32Array(PN * 4);
  for (let i = 0; i < PN * 4; i++) seed_[i] = Math.random();
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PN * 3), 3));
  pg.setAttribute('s', new THREE.BufferAttribute(seed_, 4));
  const PU = { time, uC: { value: V() }, uH: { value: 400 } };
  const parts = new THREE.Points(
    pg,
    new THREE.ShaderMaterial({
      uniforms: PU,
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec4 s;uniform float time,uH;uniform vec3 uC;varying float k,a,ph;
void main(){k=step(.12,s.w)+step(.9,s.w);ph=s.x*30.;vec3 box=vec3(24.,7.,24.);vec3 v=k<.5?vec3(.35,-.55,.2):vec3(.08,.03,.05);vec3 q=fract(s.xyz+v*time/box)*box;vec3 o=uC-box*.5;vec3 w=o+mod(q-o,box);
w.y=uC.y-1.+fract(s.y+v.y*time/box.y)*box.y;w.x+=sin(time*1.3+ph)*(k<.5?.6:.3);w.z+=cos(time+ph)*.4;if(k>1.5)w.y=uC.y-.6+s.y*2.+sin(time*2.+ph)*.3;
vec4 mv=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*mv;float sz=k<.5?.16:k<1.5?.025:.09;gl_PointSize=min(40.,sz*uH/-mv.z);a=smoothstep(1.,3.,-mv.z);}`,
      fragmentShader: `uniform float time;varying float k,a,ph;void main(){vec2 c=gl_PointCoord-.5;if(k<.5){float r=time*2.+ph;c=mat2(cos(r),-sin(r),sin(r),cos(r))*c;if(length(c*vec2(1.,2.3))>.45)discard;gl_FragColor=vec4(mix(vec3(.75,.55,.15),vec3(.4,.6,.15),fract(ph)),a);}
else{float d=smoothstep(.5,.0,length(c));gl_FragColor=k<1.5?vec4(1.,.95,.8,d*a*.55):vec4(.85,1.,.35,d*a*(.5+.5*sin(time*4.+ph)));}}`,
    }),
  );
  parts.frustumCulled = false;
  sc.add(parts);
  // pós-processamento: AO, névoa, raios de sol, cor
  const PP = {
    tC: { value: null },
    tD: { value: null },
    uPx: { value: new THREE.Vector2() },
    uIP: { value: new THREE.Matrix4() },
    uCW: { value: new THREE.Matrix4() },
    uSS: { value: new THREE.Vector2() },
    uSunI: { value: 0 },
    uAO: { value: 0 },
    uTap: { value: 8 },
    uMist: { value: 0 },
    uMy: { value: 0 },
    uG: { value: 0 },
    uE: { value: 1 },
    uSat: { value: 1 },
    time,
  };
  const post = new THREE.ShaderMaterial({
    uniforms: PP,
    depthTest: false,
    depthWrite: false,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `precision highp float;precision highp int;uniform sampler2D tC;uniform highp sampler2D tD;uniform vec2 uPx,uSS;uniform mat4 uIP,uCW;uniform float uSunI,uAO,uMist,uMy,uG,uE,uSat,time;uniform int uTap;varying vec2 v;
vec3 vp(vec2 u){vec4 p=uIP*vec4(vec3(u,texture2D(tD,u).x)*2.-1.,1.);return p.xyz/p.w;}
void main(){vec3 c=texture2D(tC,v).rgb;float d=texture2D(tD,v).x;
{vec3 n1=texture2D(tC,v+uPx*vec2(-.7,-.7)).rgb,n2=texture2D(tC,v+uPx*vec2(.7,-.7)).rgb,n3=texture2D(tC,v+uPx*vec2(-.7,.7)).rgb,n4=texture2D(tC,v+uPx*.7).rgb;if(length(max(max(n1,n2),max(n3,n4))-min(min(n1,n2),min(n3,n4)))>.12)c=mix(c,(n1+n2+n3+n4)*.25,.65);}
if(uAO>0.&&d<.99999){vec3 p=vp(v);float o=0.,w=0.,R=clamp(38./-p.z,2.,14.),bias=.08+(-p.z)*.012,span=.55+(-p.z)*.02;
for(int i=0;i<16;i++){if(i>=uTap)break;float fi=(float(i)+.5)/float(uTap),a=float(i)*2.39996323+.6,r=R*sqrt(fi),ww=1.-fi*.55;vec3 q=vp(v+vec2(cos(a),sin(a))*r*uPx);float dz=q.z-p.z;o+=ww*smoothstep(bias,bias+span,dz)*(1.-smoothstep(.8,2.2,dz));w+=ww;}
c*=1.-clamp(o/max(w,1e-4)*1.15,0.,.32)*uAO;}
if(uMist>0.&&d<.99999){vec3 p=vp(v),w=(uCW*vec4(p,1.)).xyz;float m=(1.-smoothstep(-.3,1.6,w.y-uMy))*smoothstep(7.,30.,-p.z)*(.75+.25*sin(w.x*.6+time*.3)*sin(w.z*.5-time*.2));c=mix(c,vec3(.72,.8,.72),m*.55*uMist);}
if(uSunI>0.){vec2 st=(uSS-v)/24.,u=v;float acc=0.,wg=1.;for(int i=0;i<24;i++){u+=st;acc+=step(.99999,texture2D(tD,clamp(u,0.,1.)).x)*wg;wg*=.93;}c+=vec3(1.,.86,.55)*uSunI*(acc*.03+.035)*(1.-smoothstep(.2,1.5,distance(v,uSS)));}
if(uG>0.){vec3 g=c*uE*1.04;g=mix(vec3(dot(g,vec3(.299,.587,.114))),g,uSat);g=(g-.5)*1.08+.5;g*=vec3(1.04,1.01,.95);g+=vec3(-.012,.008,.018)*(1.-g);g=mix(g,.8+.2*(1.-exp(-(g-.8)*5.)),step(.8,g));g*=1.-.45*smoothstep(.35,.95,distance(v,vec2(.5)));c=mix(c,g,uG);}
gl_FragColor=vec4(c,1.);}`,
  });
  const qs = new THREE.Scene(),
    qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  qs.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));
  function targets() {
    ren.getDrawingBufferSize(size);
    if (RT && RT.width == size.x && RT.height == size.y) return;
    if (RT) RT.dispose();
    RT = new THREE.WebGLRenderTarget(size.x, size.y);
    RT.depthTexture = new THREE.DepthTexture(size.x, size.y, THREE.UnsignedIntType);
    PP.uPx.value.set(1 / size.x, 1 / size.y);
    PP.tC.value = RT.texture;
    PP.tD.value = RT.depthTexture;
  }
  let lv = null,
    water_ = [],
    hidden = [];
  function apply() {
    const on = cfg.on,
      q = Q[cfg.preset];
    U.uNoise.value = +on.noise;
    U.uNm.value = +on.normal;
    U.uRough.value = +on.rough;
    U.uSSS.value = +on.sss;
    water.uniforms.uGlint.value = on.rough ? 1 : 0;
    water.uniforms.uRefl.value = +on.refl;
    sky.material.uniforms.uExp.value = cfg.exp;
    if (level && level !== lv) {
      lv = level;
      water_ = [];
      hidden = [];
      level.traverse((o) => {
        if (!o.material) return;
        if (o.material === water) water_.push(o);
        else if (
          (o.material.isMeshLambertMaterial || o.material.isMeshStandardMaterial) &&
          !o.material.alphaMap &&
          !o.material.userData.noGX
        )
          o.material = convert(o.material);
        if (o.isInstancedMesh && o.material && o.count > 800) hidden.push(o);
      });
    }
    for (const m of made) {
      m.envMap = on.hdri ? env : null;
      m.envMapIntensity = 0.35 * cfg.exp;
      m.needsUpdate = true;
    }
    const type = on.soft ? THREE.PCFShadowMap : THREE.BasicShadowMap;
    sun.shadow.radius = cfg.softR;
    if (ren.shadowMap.type !== type || sun.shadow.mapSize.x !== q[0]) {
      ren.shadowMap.type = type;
      sun.shadow.mapSize.set(q[0], q[0]);
      if (sun.shadow.map) {
        sun.shadow.map.dispose();
        sun.shadow.map = null;
      }
      sc.traverse((o) => {
        if (o.material) o.material.needsUpdate = true;
      });
    }
    sc.traverse((o) => {
      if (o.isHemisphereLight) o.intensity = on.hdri && env ? 0.42 : 0.7;
    });
    pg.setDrawRange(0, q[2]);
    PP.uTap.value = q[1];
    const post_ = hasDepth && (on.ao || on.vol),
      cg = on.grade && !post_;
    ren.domElement.style.filter = cg ? `saturate(${cfg.sat}) contrast(1.05) brightness(${cfg.exp})` : '';
    vig.style.display = cg ? 'block' : 'none';
    const pr = Math.min(devicePixelRatio, q[4]);
    prMax = pr;
    if (ren.getPixelRatio && ren.getPixelRatio() !== pr) {
      ren.setPixelRatio(pr);
      fit();
    }
    save();
    ui();
  }
  // descarte do cenário anterior
  const shared = new Set([box, ball, cyl, ring, plane, rockG, blade, lily, ...TREE.geometries, ...ROCK]);
  function dispose(old) {
    if (!old) return;
    old.traverse((o) => {
      if (o.geometry && !shared.has(o.geometry) && !o.geometry.userData.shared && !o.isSprite) o.geometry.dispose();
      const m = o.material;
      if (m && m !== water) {
        if (m.map && m.vertexColors && m.map !== stone.map) m.map.dispose();
        if (m.vertexColors) {
          const n = made.has(m) ? m : cache.get(m);
          if (n) {
            n.dispose();
            made.delete(n);
          }
          for (const [a, b] of cache) if (b === n) cache.delete(a);
          m.dispose();
        }
      }
    });
  }
  const b0 = build;
  build = (n) => {
    const old = level;
    b0(n);
    dispose(old);
    apply();
  };
  // painel
  let prMax = 2,
    slow = 0;
  const vig = document.createElement('div');
  vig.style.cssText =
    'position:fixed;inset:0;pointer-events:none;z-index:1;background:radial-gradient(ellipse at 50% 50%,transparent 55%,#04140855)';
  document.body.append(vig);
  let frames = 0,
    t0 = 0,
    fps = 0,
    GY = 0;
  const panel = document.createElement('div'),
    btn_ = document.createElement('button'),
    fpsEl = document.createElement('span');
  btn_.textContent = '⚙';
  fpsEl.style.cssText = 'font:700 12px monospace;align-self:center';
  $('top').append(fpsEl, btn_);
  panel.style.cssText =
    'position:fixed;z-index:8;right:6px;top:44px;bottom:6px;width:250px;overflow:auto;background:#0d2010f2;border:2px solid #e9b65a;border-radius:14px;padding:10px;display:none;touch-action:pan-y;font-size:13px';
  document.body.append(panel);
  const toggle = () => {
    panel.style.display = panel.style.display == 'none' ? 'block' : 'none';
  };
  btn_.onclick = toggle;
  panel.innerHTML =
    '<b>Gráficos</b> <span id="gfps"></span><div id="gpre"></div>' +
    KEYS.map(
      (k, i) =>
        `<label style="display:block;padding:3px 0"><input type="checkbox" id="g_${k}" style="width:auto"> ${NAMES[i]}</label>`,
    ).join('') +
    [
      ['exp', 'Exposição', 0.5, 1.6],
      ['softR', 'Suavidade da sombra', 1, 8],
      ['sat', 'Saturação', 0.7, 1.5],
    ]
      .map(
        ([k, n, a, b]) =>
          `<label style="display:block">${n}<input type="range" id="g_${k}" min="${a}" max="${b}" step=".05" style="width:100%"></label>`,
      )
      .join('') +
    '<div id="glim" style="font-size:11px;opacity:.8"></div>';
  for (const n of Object.keys(PRE)) {
    const b = document.createElement('button');
    b.textContent = n;
    b.style.cssText = 'font-size:11px;padding:4px 7px;margin:3px 2px';
    b.onclick = () => {
      use(n);
      apply();
    };
    $('gpre').append(b);
  }
  for (const k of KEYS)
    $('g_' + k).onchange = (e) => {
      cfg.on[k] = e.target.checked;
      apply();
    };
  for (const k of ['exp', 'softR', 'sat'])
    $('g_' + k).oninput = (e) => {
      cfg[k] = +e.target.value;
      apply();
    };
  function ui() {
    for (const k of KEYS) $('g_' + k).checked = !!cfg.on[k];
    for (const k of ['exp', 'softR', 'sat']) $('g_' + k).value = cfg[k];
    $('glim').textContent = 'Preset: ' + cfg.preset + (limits.length ? ' · ' + limits.join(' · ') : '');
  }
  if (!hasDepth) limits.push('sem textura de profundidade: AO, névoa e raios desligados');
  addEventListener('keydown', (e) => {
    if (e.target.id == 'name') return;
    const k = (e.key || '').toLowerCase();
    if (k == 'g') toggle();
    if ('1234'.includes(k) && k) {
      use(Object.keys(PRE)[k - 1]);
      apply();
    }
  });
  function draw(now) {
    const on = cfg.on;
    frames++;
    if (now - t0 > 500) {
      fps = ((frames * 1000) / (now - t0)) | 0;
      frames = 0;
      t0 = now;
      fpsEl.textContent = fps + ' FPS';
      $('gfps').textContent = fps + ' FPS';
      const pr = ren.getPixelRatio();
      slow = fps < 45 ? slow + 1 : fps > 55 ? slow - 1 : 0;
      if (slow > 5 && pr > 1.4) {
        ren.setPixelRatio(pr - 0.2);
        fit();
        slow = 0;
      } else if (slow < -8 && pr < prMax) {
        ren.setPixelRatio(Math.min(prMax, pr + 0.2));
        fit();
        slow = 0;
      }
    }
    cam.updateMatrixWorld();
    U.uSunV.value.copy(sunDir).transformDirection(cam.matrixWorldInverse.copy(cam.matrixWorld).invert());
    parts.visible = on.part;
    if (FF) FF.visible = on.part;
    const me = view ? mice[view.me].position : cam.position;
    if (view) {
      const gx_ = Math.max(0, view.P[view.me][0]);
      GY += (Math.max(0, ground(gx_)) - GY) * 0.03;
    }
    PU.uC.value.set(me.x, GY, me.z);
    PU.uH.value = ren.domElement.height || 400;
    if (!(hasDepth && (on.ao || on.vol))) {
      ren.setRenderTarget(null);
      ren.render(sc, cam);
      return;
    }
    targets();
    ren.setRenderTarget(RT);
    ren.render(sc, cam);
    ren.setRenderTarget(null);
    tgt.copy(cam.position).addScaledVector(sunDir, 50).project(cam);
    PP.uSS.value.set(tgt.x * 0.5 + 0.5, tgt.y * 0.5 + 0.5);
    cam.getWorldDirection(dir);
    PP.uSunI.value = on.vol
      ? Math.max(
          0,
          ((dir.x * sunDir.x + dir.z * sunDir.z) / Math.hypot(sunDir.x, sunDir.z) / (Math.hypot(dir.x, dir.z) || 1)) *
            0.7 +
            0.3,
        )
      : 0;
    PP.uAO.value = on.ao ? 1 : 0;
    PP.uMist.value = on.part ? 1 : 0;
    PP.uMy.value = GY;
    PP.uG.value = +on.grade;
    PP.uE.value = cfg.exp;
    PP.uSat.value = cfg.sat;
    PP.uIP.value.copy(cam.projectionMatrixInverse);
    PP.uCW.value.copy(cam.matrixWorld);
    ren.render(qs, qc);
  }
  apply();
  return { draw, cfg, use, apply, KEYS, limits };
})();
window.GX = GX;
