const ren = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
ren.setPixelRatio(Math.min(devicePixelRatio, 1.4));
ren.shadowMap.enabled = true;
ren.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(ren.domElement);
const sc = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(62, 1, 0.1, 90);
const fit = () => {
  ren.setSize(innerWidth, innerHeight);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
};
onresize = fit;
fit();
sc.fog = new THREE.Fog(0x7fa878, 14, 42);
const sun = new THREE.DirectionalLight(0xffd49a, 0.85);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.bias = -0.001;
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, far: 50 });
sc.add(new THREE.HemisphereLight(0xbfdcff, 0x7d9a4a, 0.7), sun, sun.target);
// lens flare
const flare = [
  [0, 240, '#ffe8a066'],
  [0.45, 50, '#ffb86055'],
  [0.8, 90, '#80d0ff33'],
  [1.3, 34, '#ff90c055'],
  [1.7, 140, '#ffe08022'],
].map(([t, s, c]) => {
  const d = document.createElement('div');
  d.style.cssText = `position:fixed;pointer-events:none;width:${s}px;height:${s}px;margin:-${s / 2}px;border-radius:50%;mix-blend-mode:screen;background:radial-gradient(circle,${c},transparent 70%);z-index:1`;
  document.body.append(d);
  return [t, d];
});
const time = { value: 0 };
const water = new THREE.ShaderMaterial({
  transparent: true,
  uniforms: { time },
  vertexShader:
    'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `uniform float time;varying vec3 p;void main(){vec2 q=p.xz*2.2,i=q;float c=1.;for(int n=1;n<5;n++){float t=time*(1.-3.5/float(n+1));i=q+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x));c+=1./length(vec2(q.x/(sin(i.x+t)/.005),q.y/(cos(i.y+t)/.005)));}
c=pow(abs(1.17-pow(c/4.,1.4)),8.);vec3 eye=normalize(cameraPosition-p);float f=pow(1.-abs(eye.y),3.);gl_FragColor=vec4(mix(vec3(.04,.27,.3),vec3(.6,.8,.85),f)+vec3(.8,1.,.9)*clamp(c,0.,1.),.85);}`,
});
