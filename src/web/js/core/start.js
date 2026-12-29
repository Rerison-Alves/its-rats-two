sun.shadow.normalBias = 0.06;
sun.shadow.bias = -0.0006;
load(0);
menu();
if (location.hash == '#join') go(0);
if (location.hash == '#erro') {
  $('enterRoom').onclick();
  $('joinmsg').textContent = '✖ Não consegui abrir a sala. Confira o Wi-Fi e tente de novo.';
}
setInterval(tick, 16);
requestAnimationFrame(frame);
(async () => {
  room = window.claude ? await claude.use('room') : null;
  if (room) push();
})();
