(() => {
  const id = Math.random().toString(36).slice(2, 10),
    me = {},
    LOCAL = /^(127\.0\.0\.1|localhost)$/.test(location.hostname),
    WEB = !/Android/i.test(navigator.userAgent || '') && !!location.port;
  window.RATOS_LOCAL = LOCAL;
  window.RATOS_WEB = WEB;
  let list = [];
  const room = {
    presence: (p) => {
      Object.assign(me, p);
      return Promise.resolve();
    },
    peers: () => list,
  };
  window.claude = { use: async () => room };
  const say = (t) => {
    const m = document.getElementById('joinmsg');
    if (m) m.textContent = t;
  };
  window.joinRoom = async (ip) => {
    say('⏳ Conectando a ' + ip + '…');
    const c = new AbortController(),
      to = setTimeout(() => c.abort(), 6000);
    try {
      const r = await fetch('http://' + ip + ':8080/who', { signal: c.signal }),
        txt = await r.text();
      if (!r.ok) throw 0;
      say(txt ? '✔ Sala encontrada, entrando…' : '✔ Celular encontrado, entrando…');
      location.href = 'http://' + ip + ':8080/#join';
    } catch (e) {
      say(
        '✖ Sem resposta de ' +
          ip +
          '. Deixe o outro app aberto na sala, os dois no mesmo Wi-Fi, sem VPN. Ou faça o outro celular ligar o roteador (hotspot).',
      );
    }
    clearTimeout(to);
  };
  const loop = async () => {
    const t_ = Date.now();
    try {
      const d = await (await fetch('/p?id=' + id, { method: 'POST', body: JSON.stringify(me) })).json();
      list = d.peers.map((p) => ({ ...p, kind: 'viewer', sameTab: p.peer == id }));
      const box = document.getElementById('rooms'),
        sig = JSON.stringify(d.rooms || []);
      if (box && box.dataset.sig !== sig) {
        box.dataset.sig = sig;
        box.textContent = '';
        for (const r of d.rooms || []) {
          const b = document.createElement('button');
          b.textContent = '🏠 Entrar na sala de ' + r.name;
          b.onclick = () => window.joinRoom(r.ip);
          box.append(b);
        }
        if (!(d.rooms || []).length && LOCAL)
          box.textContent = WEB ? '🔎 Abra outra aba para jogar em dupla…' : '🔎 Procurando seu par no Wi-Fi…';
      }
      const h = document.getElementById('ip');
      if (h)
        h.textContent = WEB
          ? 'Navegador · abra outra aba para jogar em dupla'
          : !LOCAL
            ? 'Conectado à sala ' + location.hostname
            : d.ip
              ? 'Sua sala: ' + d.ip + ' '
              : 'Ligue o Wi-Fi para criar uma sala';
    } catch (e) {
      list = [];
    }
    setTimeout(loop, Math.max(4, 30 - (Date.now() - t_)));
  };
  loop();
})();
