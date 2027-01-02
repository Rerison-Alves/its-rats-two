let AC,
  mus,
  nextN = 0,
  step_ = 0,
  old = {},
  chirp = 0;
const unlock = () => {
  if (!window.AudioContext) return;
  if (!AC) {
    AC = new AudioContext();
    mus = AC.createGain();
    mus.gain.value = 0.5;
    mus.connect(AC.destination);
    const b = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0, l_ = 0; i < d.length; i++) d[i] = l_ = (l_ + (Math.random() * 2 - 1) * 0.03) / 1.02;
    const n = AC.createBufferSource(),
      g = AC.createGain();
    n.buffer = b;
    n.loop = true;
    g.gain.value = 0.12;
    n.connect(g);
    g.connect(AC.destination);
    n.start();
  }
  AC.resume();
};
addEventListener('pointerdown', unlock, true);
document.addEventListener('visibilitychange', () => AC && (document.hidden ? AC.suspend() : AC.resume()));
function tone(f, dur, type, vol, slide, when, out) {
  if (!AC) return;
  const t = when || AC.currentTime,
    o = AC.createOscillator(),
    g = AC.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0.001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g);
  g.connect(out || AC.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}
// escala, andamento, tom e timbre de cada fase
const SONG = [
  [[0, 2, 4, 7, 9], 0.3, 262, 'triangle'],
  [[0, 2, 3, 7, 8], 0.42, 220, 'sine'],
  [[0, 3, 5, 6, 10], 0.34, 196, 'triangle'],
  [[0, 1, 5, 7, 8], 0.5, 175, 'sine'],
  [[0, 4, 5, 7, 11], 0.26, 294, 'triangle'],
];
function snd(v, now) {
  if (!AC) return;
  const [sc_, beat, base, wave] = SONG[v.cur],
    T = AC.currentTime;
  if (nextN < T) nextN = T;
  while (nextN < T + 0.2) {
    const i = step_++,
      deg = sc_[(i * 3 + (i >> 3) * 2 + (i % 7 == 0 ? 1 : 0)) % 5],
      hz = base * 2 ** (deg / 12);
    if (i % 8 != 5) tone(hz * (i % 16 > 7 ? 2 : 1), beat * 1.6, wave, 0.07, 0, nextN, mus);
    if (i % 4 == 0) tone((base / 2) * 2 ** (sc_[(i >> 3) % 3] / 12), beat * 3.5, 'sine', 0.11, 0, nextN, mus);
    nextN += beat;
  }
  if (now > chirp) {
    chirp = now + 1500 + Math.random() * 4000;
    const f = 2200 + Math.random() * 1500;
    for (let k_ = 0; k_ < 3; k_++) tone(f, 0.09, 'sine', 0.025, f * 1.4, T + k_ * 0.12);
  }
  v.P.forEach(([x, y, z, a, g, st], i) => {
    const o = old['p' + i] || [x, y, g, st];
    if (o[2] && !g && y > o[1]) tone(300, 0.18, 'square', 0.05, 700);
    if (!o[2] && g) tone(140, 0.1, 'sine', 0.12, 70);
    if (st == 2 && o[3] != 2) {
      tone(500, 0.5, 'sawtooth', 0.09, 60);
      tone(900, 0.3, 'sine', 0.06, 200, T + 0.1);
    }
    if (st == 3 && Math.floor(now / 130) % 2 && !old.gn) tone(170, 0.05, 'square', 0.08, 90);
    if (st == 4 && Math.random() < 0.08) tone(420, 0.07, 'triangle', 0.06, 380);
    if (g && Math.hypot(x - o[0], z - old['z' + i]) > 0.01 && now > (old['f' + i] || 0)) {
      old['f' + i] = now + 170;
      tone(110 + Math.random() * 50, 0.04, 'triangle', 0.05, 60);
    }
    old['p' + i] = [x, y, g, st];
    old['z' + i] = z;
  });
  old.gn = Math.floor(now / 130) % 2;
  v.I.forEach((q, i) => {
    if (old['i' + i] !== undefined && old['i' + i] !== q[3])
      tone(q[3] < 0 ? 400 : 600, 0.14, 'triangle', 0.1, q[3] < 0 ? 200 : 1200);
    old['i' + i] = q[3];
  });
  v.M.forEach((y, i) => {
    if (y < -0.05 && !(old['m' + i] < -0.05) && LV[v.cur].m[i] && LV[v.cur].m[i][2])
      for (let k_ = 0; k_ < 5; k_++) tone(220 - k_ * 25, 0.12, 'sawtooth', 0.1, 50, T + k_ * 0.09);
    old['m' + i] = y;
  });
  if (v.ST) {
    v.ST.t.forEach(([, f], i) => {
      const o = old['t' + i] || 0;
      if (f > 0 && !o) tone(90, 0.9, 'sawtooth', 0.08, 240);
      if (f >= 1 && o < 1) tone(90, 0.6, 'sine', 0.4, 30);
      old['t' + i] = f;
    });
    if (v.ST.g.some((g_, i) => g_ > (old['g' + i] || 0)) && Math.random() < 0.15)
      tone(120 + Math.random() * 60, 0.08, 'square', 0.05, 80);
    v.ST.g.forEach((g_, i) => (old['g' + i] = g_));
    const w = v.ST.o % OWL_CYCLE > OWL_WATCH - OWL_WARN;
    if (w && !old.ow && LV[v.cur].ow.some((a_) => Math.abs(v.P[v.me][0] - a_ - 6) < 10)) {
      tone(330, 0.35, 'sine', 0.16, 300);
      tone(300, 0.6, 'sine', 0.16, 270, T + 0.45);
    }
    old.ow = w;
    const caught = v.ST.cap.filter(Boolean).length;
    if (caught > (old.c || 0)) tone(800, 0.5, 'sawtooth', 0.1, 200);
    old.c = caught;
  }
  if (v.win && !old.w)
    [0, 4, 7, 12].forEach((n_, k_) => tone(523 * 2 ** (n_ / 12), 0.35, 'triangle', 0.12, 0, T + k_ * 0.13));
  old.w = v.win;
}
