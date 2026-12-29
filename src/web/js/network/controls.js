const SAVE = () => {
    try {
      return JSON.parse(localStorage.ratos) || {};
    } catch (e) {
      return {};
    }
  },
  put_ = (o) => {
    try {
      localStorage.ratos = JSON.stringify({ ...SAVE(), ...o });
    } catch (e) {}
  };
const k = { f: 0, s: 0, j: 0, a: 0, t: 0, c: 0, h: 0, z: 0, p: 0 };
let room = null,
  view,
  seen = {},
  last = performance.now(),
  sent = {},
  names = [],
  started = false,
  solo = false,
  t0 = 0,
  ch = SAVE().ch ?? null,
  ready = false,
  lv = 0,
  seenJ = 0,
  pid = null,
  raw = [0, 0],
  camYaw = 0,
  camPitch = 0.45,
  yaw = 0;
$('name').value = SAVE().name || '';
const LOCAL = window.RATOS_LOCAL ?? location.hostname == '127.0.0.1',
  WEB = !!window.RATOS_WEB;
document.body.classList.toggle('web', WEB);
const push = () =>
  room &&
  room.presence({
    host: LOCAL,
    t: t0,
    name: $('name').value.trim() || 'Ratinho',
    open: !$('lobby').hidden && LOCAL,
    ch,
    ready,
    lv,
    in: { ...k },
  });
for (const n of ['j', 't', 'c', 'h']) {
  const b = $(n);
  b.onpointerdown = (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    b.classList.add('on');
    if (n == 'j') k.up = 1;
    if (n == 'h') k.h = 1;
    else k[n]++;
    push();
    navigator.vibrate && navigator.vibrate(12);
  };
  b.onpointerup = b.onpointercancel = () => {
    b.classList.remove('on');
    if (n == 'j') k.up = 0;
    if (n == 'h') k.h = 0;
    push();
  };
}
const pad = $('pad'),
  stick = (f, s) => {
    raw = [f, s];
    $('nub').style.transform = `translate(${s * 38}px,${-f * 38}px)`;
  };
const drag = (e) => {
  const r = pad.getBoundingClientRect();
  let s = (e.clientX - r.x - r.width / 2) / 36,
    f = -(e.clientY - r.y - r.height / 2) / 36,
    m = Math.hypot(f, s);
  if (m < 0.2) return stick(0, 0);
  m = Math.max(1, m);
  stick(f / m, s / m);
};
pad.onpointerdown = (e) => {
  pid = e.pointerId;
  pad.setPointerCapture(pid);
  drag(e);
};
pad.onpointermove = (e) => {
  if (e.pointerId == pid) drag(e);
};
pad.onpointerup = pad.onpointercancel = () => {
  pid = null;
  stick(0, 0);
};
const held = {};
onkeydown = onkeyup = (e) => {
  if (e.repeat || (e.target && e.target.tagName == 'INPUT')) return;
  const v = e.type == 'keydown',
    key = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'control'].includes(key)) e.preventDefault();
  if (key == ' ') {
    k.up = v ? 1 : 0;
    if (v) k.j++;
    $('j').classList.toggle('on', v);
  }
  if (v && key == 'e') k.a++;
  if (v && key == 'q') k.t++;
  if (v && key == 'r') k.c++;
  if (key == 'f') {
    k.h = v && !fly ? 1 : 0;
    $('h').classList.toggle('on', v);
  }
  if (v && key == 'z' && (started || solo)) {
    k.z++;
    pause(0);
  }
  if (v && (key == 'p' || (key == 'escape' && !document.pointerLockElement)) && (started || solo)) pause(!k.p);
  if (v && key == 'c') {
    camYaw = 0;
    camPitch = 0.45;
  }
  if (v && key == 'v' && WEB && (started || solo)) window.toggleFly && window.toggleFly();
  held[key] = v;
  const f = !!held.w - !!held.s + !!held.arrowup - !!held.arrowdown,
    s = !!held.d - !!held.a + !!held.arrowright - !!held.arrowleft,
    m = Math.max(1, Math.hypot(f, s));
  stick(f / m, s / m);
};
$('reset').onclick = () => {
  k.z++;
  push();
};
$('cam').onclick = () => {
  camYaw = 0;
  camPitch = 0.45;
};
const go = (n) => {
  input.forEach((q) => (q.p = 0));
  k.p = 0;
  lv = n;
  ready = solo = started = false;
  t0 = Date.now();
  $('menu').hidden = $('joinscr').hidden = true;
  $('lobby').hidden = false;
  load(n);
  pick(ch);
};
const pick = (c) => {
  ch = c;
  ready = false;
  push();
};
$('ch0').onclick = () => pick(0);
$('ch1').onclick = () => pick(1);
const menu = () => {
  $('menu').hidden = false;
  $('lobby').hidden = $('joinscr').hidden = true;
  started = solo = ready = false;
  t0 = 0;
  push();
  $('cont').hidden = !SAVE().played;
};
$('cont').onclick = () => go(SAVE().max || 0);
$('new').onclick = () => {
  put_({ max: 0, nuts: {}, played: 1 });
  go(0);
};
$('enterRoom').onclick = () => {
  $('menu').hidden = true;
  $('joinscr').hidden = false;
};
$('back').onclick =
  $('leave').onclick =
  $('quit').onclick =
    () => {
      if (LOCAL) menu();
      else location.href = 'http://127.0.0.1:8080/';
    };
$('name').oninput = push;
const pause = (v) => {
  k.p = v;
  $('pause').hidden = !v;
  stick(0, 0);
  push();
};
$('home').onclick = window.pauseGame = () => {
  if (started || solo) pause(1);
};
$('resume').onclick = () => pause(0);
$('reset').onclick = () => {
  k.z++;
  pause(0);
};
const q_ = $('quit').onclick;
$('quit').onclick = () => {
  pause(0);
  q_();
};
for (const n of ['pick', 'drop'])
  $(n).onpointerdown = (e) => {
    e.preventDefault();
    k.a++;
    push();
  };
$('enter').onclick = () => {
  if (ch === null) return;
  put_({ name: $('name').value, ch, played: 1 });
  ready = !ready;
  push();
};
$('join').onclick = () => {
  const v = $('host')
    .value.replace(/^\s*http:\/\//, '')
    .replace(/:8080.*/, '')
    .trim()
    .replace(/[^0-9]+/g, '.');
  if (/^\d+\.\d+\.\d+\.\d+$/.test(v)) window.joinRoom(v);
  else document.getElementById('joinmsg').textContent = 'Número incompleto. Exemplo: 192.168.0.10';
};
$('solo').onclick = () => {
  if (ch === null) ch = 0;
  solo = true;
  $('lobby').hidden = true;
};
