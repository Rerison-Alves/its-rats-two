const flyB = document.createElement('button');
flyB.textContent = '🕊 Voar';
$('top').insertBefore(flyB, $('cam'));
const setFly = (v) => {
  if (fly && !v) {
    const p = P[ch ?? 0],
      gy = ground(p.x);
    if (p.x < 0.5 || p.x > W - 0.5 || gy < 0) {
      [p.x, p.y] = p.cp;
      p.z = 3;
    } else {
      const [a, b] = zr(p.x);
      p.z = Math.max(a, Math.min(b, p.z));
      p.y = gy;
    }
    p.vy = 0;
  }
  fly = v;
  flyB.classList.toggle('on', !!v);
  $('j').querySelector('small').textContent = v ? 'Subir' : 'Pular';
  $('h').querySelector('small').textContent = v ? 'Descer' : 'Puxar';
};
flyB.onclick = window.toggleFly = () => setFly(fly ? 0 : 1);
setInterval(() => {
  flyB.style.display = (solo || window.RATOS_WEB) && $('menu').hidden && $('lobby').hidden ? '' : 'none';
  if (fly && !solo && !window.RATOS_WEB) setFly(0);
}, 300);
