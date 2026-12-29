const LV = [
  ['O Riacho', 'TVEGOHFDRW'],
  ['O Velho Carvalho', 'PGDVETOWCF'],
  ['A Ravina', 'CODFGHPVRE'],
  ['O Pântano', 'GRWDPOTCVF'],
  ['Coração da Mata', 'ODWCRGVPHE'],
].map(([n, c]) => {
  const L = { n, s: [], c: [], l: [], u: [], g: [], p: [], m: [], w: [], gt: [], gw: [], ow: [] };
  let x = 0;
  const add = (len, h, b) => {
    L.s.push([len, h, b]);
    x += len;
  };
  add(5, 0);
  for (const k of c) {
    const a = x;
    L.c.push(a);
    if (k == 'T') {
      L.l.push([a + 3, 0]);
      add(7, 0);
      add(7, -3);
    }
    if (k == 'H') {
      L.l.push([a + 3, 0]);
      add(9, 0);
      add(5, 3);
    }
    if (k == 'E') {
      add(6, 0);
      L.l.push([a + 9.5, 3, 1]);
      add(6, 3);
    }
    if (k == 'P') {
      L.p.push([a + 2, 0], [a + 12, 4]);
      L.u.push(a + 4.6);
      add(8, 0);
      add(6, 4);
    }
    if (k == 'C') {
      L.g.push(a + 8);
      L.p.push([a + 13, 4.6]);
      add(10, 0);
      add(6, 4.6);
    }
    if (k == 'R') {
      L.l.push([a + 3, 0]);
      add(9, 0);
      add(6, 4.2);
    }
    if (k == 'V') {
      add(2, 0);
      [0, 1, 2, 3].forEach((j) => L.m.push([a + 4 + j * 2.3, 1.1, 0, j % 2 ? 4.3 : 1.7]));
      add(11, -3);
    }
    if (k == 'G') {
      L.gt.push({ x: a + 4.5, e: a + 5 });
      add(5, 0);
      add(6, -3);
      add(2, 0);
    }
    if (k == 'D') {
      L.gw.push(a);
      add(12, 0);
    }
    if (k == 'O') {
      L.ow.push(a);
      add(12, 0);
    }
    if (k == 'F') {
      L.p.push([a + 1, 0]);
      add(3, 0);
      L.m.push([a + 7.5, 4.5, 1]);
      add(9, -3);
    }
    if (k == 'W') {
      L.p.push([a + 1, 0]);
      L.w.push([a + 2.5, a + 15]);
      add(17, 0);
    }
    add(5, 0, 0.5);
  }
  // clareiras laterais com pedras e nozes
  L.al = L.c.map((a, i) => [a - 5, a, i % 2]);
  L.p = L.p.map(([x, y]) => {
    if (y) return [x, y];
    const q = [...L.al].reverse().find((q) => q[1] <= x);
    return q ? [q[0] + 2.5, 0, q[2] ? 9 : -3] : [x, 0];
  });
  L.no = L.al.filter((q, i) => i % 2 == 0).map((q) => [q[0] + 2.5, q[2] ? 9.3 : -3.3]);
  return L;
});
