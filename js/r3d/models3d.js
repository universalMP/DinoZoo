/* =====================================================================
   DinoZoo 3D — Modèles : végétation, rochers, bâtiments par niveau,
   clôtures d'enclos, volières, lagons, décor, visiteurs, enseignes.
   Les bâtiments sont construits dans le repère de leur emprise
   (origine au coin, x vers la droite, z vers l'avant, y vers le haut).
   ===================================================================== */
(function () {
  const G = DZ.G, U = DZ.util, C = DZ.CONFIG;
  const MB = G.MB;
  const TAU = Math.PI * 2;
  G.MAT.sign = 13;

  /* ------------------------------------------------------------------
     Enseignes : atlas de textures dessiné une fois en 2D
     ------------------------------------------------------------------ */
  const SIGNS = [
    ['SOUVENIRS', '#e9dcbc', '#4a3220'], ['GRILL', '#e9dcbc', '#6a2a18'], ['RESTAURANT', '#3f6b4a', '#f2e6c4'], ['WC', '#f0ead8', '#2f4858'],
    ['DINOZOO', '#5a3e28', '#efdcaa'], ['BILLETS', '#e9dcbc', '#4a3220'], ['DINO SHOP', '#1f2a24', '#9ef0b0'], ['RESTAURANT ★', '#1f2a24', '#ffd890'],
    ['⚡ DANGER', '#e0b030', '#1a1a1a'], ['SOUVENIRS ', '#3f6b4a', '#f2e6c4'], ['WC ', '#3f6b4a', '#f2e6c4']
  ];
  G.SIGN = {};
  SIGNS.forEach((s, i) => { G.SIGN[s[0].trim() + (s[0].endsWith(' ') ? '2' : '')] = i; });
  G.makeAtlas = function () {
    const c = DZ.R.canvas(1024, 512), g = c.getContext('2d');
    SIGNS.forEach((s, i) => {
      const x = (i % 4) * 256, y = Math.floor(i / 4) * 64;
      g.fillStyle = s[1]; g.fillRect(x, y, 256, 64);
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 6; g.strokeRect(x + 3, y + 3, 250, 58);
      g.fillStyle = s[2]; g.font = `700 ${s[0].length > 10 ? 30 : 38}px Georgia, serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const txt = s[0].trim();
      g.fillText(DZ.lang === 'en' ? ({ BILLETS: 'TICKETS' }[txt] || txt) : txt, x + 128, y + 34);
    });
    return c;
  };
  /* Panneau texturé face à +z, centré en x, posé à partir de y = 0. */
  function sign(mb, w, h, name, depth) {
    const i = G.SIGN[name] || 0;
    const u0 = (i % 4) / 4 + 0.004, u1 = (i % 4 + 1) / 4 - 0.004, v0 = Math.floor(i / 4) / 8 + 0.004, v1 = (Math.floor(i / 4) + 1) / 8 - 0.004;
    const back = mb.c, matBack = mb.mat;
    mb.material('wood').col('#4a3424').push().t(0, 0, -(depth || 0.02) / 2).box(w + 0.02, h + 0.02, depth || 0.02).pop();
    mb.material(13);
    const z = 0.0011 + (depth || 0.02) / 2;
    const a = mb.vert(-w / 2, 0.01, z, 0, 0, 1, [u0, v1, 0]), b = mb.vert(w / 2, 0.01, z, 0, 0, 1, [u1, v1, 0]);
    const c2 = mb.vert(w / 2, h + 0.01, z, 0, 0, 1, [u1, v0, 0]), d = mb.vert(-w / 2, h + 0.01, z, 0, 0, 1, [u0, v0, 0]);
    mb.quad(a, b, c2, d);
    mb.c = back; mb.mat = matBack;
  }

  /* ------------------------------------------------------------------
     Végétation
     ------------------------------------------------------------------ */
  const FOL = ['#24391a', '#2f4a1f', '#3c5b27', '#4b6d2f', '#5d8139', '#6f9545'];
  function foliageBlob(mb, x, y, z, rx, ry, rz, r, light) {
    const base = U.rgb(FOL[Math.min(5, 1 + Math.floor(r() * 3) + (light || 0))]);
    mb.push().t(x, y, z).material('foliage');
    mb.sphere(rx, ry, rz, 9, 6, (nx, ny) => { const k = 0.75 + 0.45 * (ny * 0.5 + 0.5) + (r() - 0.5) * 0.12; return [base[0] / 255 * k, base[1] / 255 * k, base[2] / 255 * k]; });
    mb.pop();
  }
  function frond(mb, len, droop, width, col, r) {
    // fronde : rachis + folioles, le long de +x à partir de l'origine
    const n = 9;
    const c = U.rgb(col);
    mb.material('foliage');
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      const p = (t) => [t * len, Math.sin(t * Math.PI * 0.8) * len * 0.25 - t * t * droop, 0];
      const a = p(t0), b = p(t1);
      const w = width * Math.sin(Math.PI * Math.min(1, t0 * 1.1 + 0.05));
      const k = 0.7 + t0 * 0.4 + (r() - 0.5) * 0.15;
      const cc = [c[0] / 255 * k, c[1] / 255 * k, c[2] / 255 * k];
      for (const s of [-1, 1]) {
        mb.triFace([a[0], a[1], 0], [b[0], b[1], 0], [(a[0] + b[0]) / 2 + w * 0.3, (a[1] + b[1]) / 2 - w * 0.5, s * w], cc);
      }
    }
  }
  const BARK = ['#5a4030', '#6b4c36', '#4a3426'];
  const trees = {
    araucaria(mb, r) {
      const h = 1.5 + r() * 0.4;
      mb.material('wood').col(BARK[1]).cyl(0.055, 0.03, h, 7, false);
      for (let k = 0; k < 5; k++) {
        const y = h * (0.45 + k * 0.12), rad = 0.45 - k * 0.07;
        const n = 5;
        for (let i = 0; i < n; i++) {
          const a = i / n * TAU + k;
          foliageBlob(mb, Math.cos(a) * rad * 0.55, y, Math.sin(a) * rad * 0.55, rad * 0.5, 0.09, rad * 0.5, r, k > 2 ? 1 : 0);
        }
      }
      foliageBlob(mb, 0, h + 0.05, 0, 0.14, 0.12, 0.14, r, 2);
      return { r: 0.55, h };
    },
    palmier(mb, r) {
      const h = 1.1 + r() * 0.35, bend = (r() - 0.5) * 0.35;
      const pts = [];
      for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([bend * t * t, h * t, 0]); }
      mb.material('wood').col('#7a6248').tube(pts, 0.055, 0.04, 7);
      mb.push().t(bend, h, 0);
      const n = 10;
      for (let i = 0; i < n; i++) {
        mb.push().ry(i / n * TAU + r() * 0.3).rz(0.25 + r() * 0.3);
        frond(mb, 0.55 + r() * 0.15, 0.35, 0.13, FOL[3 + (i % 2)], r);
        mb.pop();
      }
      mb.material('wood').col('#5c4a2f').sphere(0.06, 0.06, 0.06, 6, 4);
      mb.pop();
      return { r: 0.5, h };
    },
    cycas(mb, r) {
      const h = 0.25 + r() * 0.12;
      mb.material('wood').col('#6a5638').cyl(0.08, 0.07, h, 8);
      mb.push().t(0, h, 0);
      for (let i = 0; i < 12; i++) { mb.push().ry(i / 12 * TAU).rz(0.5 + r() * 0.3); frond(mb, 0.38 + r() * 0.1, 0.08, 0.08, FOL[2 + (i % 3)], r); mb.pop(); }
      mb.pop();
      return { r: 0.35, h: h + 0.3 };
    },
    fougere(mb, r) {
      for (let i = 0; i < 13; i++) { mb.push().ry(i / 13 * TAU + r()).rz(0.75 + r() * 0.35); frond(mb, 0.32 + r() * 0.12, 0.2, 0.07, FOL[2 + (i % 3)], r); mb.pop(); }
      return { r: 0.3, h: 0.3 };
    },
    ginkgo(mb, r) {
      const h = 0.9 + r() * 0.25;
      mb.material('wood').col(BARK[0]).cyl(0.06, 0.035, h, 7, false);
      mb.push().t(0, h * 0.55, 0).rz(0.6).cyl(0.025, 0.012, 0.35, 5, false).pop();
      mb.push().t(0, h * 0.6, 0).rz(-0.6).cyl(0.025, 0.012, 0.35, 5, false).pop();
      for (const [x, y, z, s] of [[-0.18, 0.95, 0.05, 0.3], [0.2, 0.98, -0.05, 0.32], [0, 1.18, 0, 0.34], [0.02, 0.85, 0.15, 0.28]]) foliageBlob(mb, x, y * h, z, s, s * 0.8, s, r, 2);
      return { r: 0.5, h: h + 0.3 };
    },
    buisson(mb, r) {
      for (const [x, z, s] of [[-0.12, 0, 0.18], [0.12, 0.04, 0.2], [0, -0.08, 0.17], [0.02, 0.1, 0.15]]) foliageBlob(mb, x, s * 0.7, z, s, s * 0.85, s, r, 1);
      mb.material('plain').col('#8a3a2a');
      for (let i = 0; i < 6; i++) mb.push().t((r() - 0.5) * 0.3, 0.12 + r() * 0.15, 0.12 + r() * 0.06).sphere(0.015, 0.015, 0.015, 5, 3).pop();
      return { r: 0.3, h: 0.35 };
    },
    arbremort(mb, r) {
      const col = '#8a7a66';
      mb.material('wood').col(col).tube([[0, 0, 0], [0.02, 0.4, 0], [0.04, 0.85, 0.02]], 0.05, 0.02, 6);
      mb.tube([[0.02, 0.45, 0], [-0.2, 0.7, 0.05], [-0.32, 0.8, 0.05]], 0.022, 0.008, 5);
      mb.tube([[0.03, 0.6, 0], [0.22, 0.82, -0.04], [0.3, 0.95, -0.05]], 0.02, 0.008, 5);
      return { r: 0.25, h: 0.9 };
    }
  };
  G.TREE_KINDS = Object.keys(trees);
  G.treeMesh = function (kind, variant) {
    const mb = new MB();
    const info = trees[kind](mb, U.rng(variant * 7919 + kind.length * 131 + 3));
    const d = mb.finish();
    d.info = info;
    return d;
  };

  /* Versions simplifiées pour les arbres lointains. */
  const lods = {
    araucaria(mb, info) { const h = info.h; mb.material('wood').col(BARK[1]).cyl(0.05, 0.03, h, 4, false); for (let k = 0; k < 3; k++) mb.material('foliage').col(FOL[2 + (k > 1 ? 1 : 0)]).push().t(0, h * (0.55 + k * 0.17), 0).sphere(0.42 - k * 0.1, 0.12, 0.42 - k * 0.1, 6, 3).pop(); },
    palmier(mb, info) { const h = info.h; mb.material('wood').col('#7a6248').cyl(0.05, 0.04, h, 4, false); mb.material('foliage').col(FOL[3]); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = Math.cos(a), s2 = Math.sin(a); mb.triFace([0, h, 0], [c * 0.55 - s2 * 0.1, h - 0.2, s2 * 0.55 + c * 0.1], [c * 0.55 + s2 * 0.1, h - 0.2, s2 * 0.55 - c * 0.1]); } },
    cycas(mb, info) { mb.material('wood').col('#6a5638').cyl(0.08, 0.07, 0.3, 4, false); mb.material('foliage').col(FOL[3]); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = Math.cos(a), s2 = Math.sin(a); mb.triFace([0, 0.3, 0], [c * 0.4 - s2 * 0.08, 0.5, s2 * 0.4 + c * 0.08], [c * 0.4 + s2 * 0.08, 0.5, s2 * 0.4 - c * 0.08]); } },
    fougere(mb) { mb.material('foliage').col(FOL[3]); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = Math.cos(a), s2 = Math.sin(a); mb.triFace([0, 0, 0], [c * 0.32 - s2 * 0.07, 0.28, s2 * 0.32 + c * 0.07], [c * 0.32 + s2 * 0.07, 0.28, s2 * 0.32 - c * 0.07]); } },
    ginkgo(mb, info) { const h = info.h - 0.3; mb.material('wood').col(BARK[0]).cyl(0.06, 0.035, h, 4, false); mb.material('foliage').col(FOL[4]).push().t(0, h + 0.05, 0).sphere(0.42, 0.34, 0.42, 6, 4).pop(); },
    buisson(mb) { mb.material('foliage').col(FOL[3]).push().t(0, 0.16, 0).sphere(0.3, 0.2, 0.28, 6, 4).pop(); },
    arbremort(mb) { mb.material('wood').col('#8a7a66').cyl(0.05, 0.02, 0.85, 4, false); mb.push().t(0, 0.5, 0).rz(0.8).cyl(0.02, 0.008, 0.35, 3, false).pop(); }
  };
  G.treeLodMesh = function (kind, info) { const mb = new MB(); lods[kind](mb, info); return mb.finish(); };

  G.tuftMesh = function () {
    const mb = new MB(), r = U.rng(9);
    mb.material('foliage');
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU + r(), w = 0.012, h = 0.07 + r() * 0.07;
      const c = U.rgb(['#4f6a2c', '#5f7f36', '#3d5824', '#72904c'][i % 4]).map((x) => x / 255);
      const dx = Math.cos(a), dz = Math.sin(a);
      mb.triFace([-dz * w, 0, dx * w], [dz * w, 0, -dx * w], [dx * h * 0.35, h, dz * h * 0.35], c);
    }
    return mb.finish();
  };

  /* Rocher : bloc fracturé, enfoncé dans le sol, entouré de pierres plus
     petites et de cailloux (les gros) ; teinte grise à ocre selon le bloc. */
  G.rockInto = function (mb, x, y, z, size, seed) {
    const r = size === 'L' ? 0.42 : size === 'M' ? 0.26 : 0.13;
    const v = 0.85 + U.hash(seed, 1, 2) * 0.25, warm = U.hash(seed, 5, 6);
    const col = (k) => [(0.44 + warm * 0.06) * v * k, (0.43 + warm * 0.02) * v * k, (0.41 - warm * 0.04) * v * k];
    mb.push().t(x, y - r * 0.08, z).ry(U.hash(seed, 3, 4) * TAU).material('rock').col(col(1)).rock(r, seed, 0.65).pop();
    if (size === 'S') return;
    const rnd = U.rng(seed + 17), n = size === 'L' ? 3 + ((rnd() * 3) | 0) : 1 + ((rnd() * 2) | 0);
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, d = r * (0.95 + rnd() * 0.45), rr = r * (0.18 + rnd() * 0.22);
      mb.push().t(x + Math.cos(a) * d, y - rr * 0.15, z + Math.sin(a) * d).ry(rnd() * TAU).material('rock').col(col(0.9 + rnd() * 0.15)).rock(rr, seed * 7 + i, 0.6).pop();
    }
    for (let i = 0; i < n * 3; i++) {
      const a = rnd() * TAU, d = r * (0.8 + rnd() * 0.9), rr = 0.012 + rnd() * 0.02;
      mb.push().t(x + Math.cos(a) * d, y - rr * 0.3, z + Math.sin(a) * d).material('rock').col(col(0.85 + rnd() * 0.2)).sphere(rr * 1.3, rr * 0.6, rr, 5, 3).pop();
    }
  };

  /* ------------------------------------------------------------------
     Bâtiments
     ------------------------------------------------------------------ */
  function awning(mb, x0, x1, y, z, depth, drop, c1, c2) {
    const n = Math.max(4, Math.round((x1 - x0) / 0.12));
    mb.material('cloth');
    for (let i = 0; i < n; i++) {
      const a = U.lerp(x0, x1, i / n), b = U.lerp(x0, x1, (i + 1) / n);
      mb.col(i % 2 ? c1 : c2);
      mb.face([a, y - drop, z + depth], [b, y - drop, z + depth], [b, y, z], [a, y, z]);
      mb.face([a, y - drop - 0.05, z + depth], [b, y - drop - 0.05, z + depth], [b, y - drop, z + depth], [a, y - drop, z + depth]);
    }
  }
  function parasol(mb, x, z, r, c1, c2) {
    mb.material('metal').col('#5a4a3a').push().t(x, 0, z).cyl(0.012, 0.012, 0.42, 5).pop();
    mb.material('cloth');
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, b = (i + 1) / n * TAU;
      mb.col(i % 2 ? c1 : c2).triFace([x, 0.47, z], [x + Math.cos(b) * r, 0.38, z + Math.sin(b) * r], [x + Math.cos(a) * r, 0.38, z + Math.sin(a) * r]);
    }
  }
  function table(mb, x, z) {
    mb.material('wood').col('#8a6640').push().t(x, 0.17, z).box(0.3, 0.025, 0.18).pop();
    mb.col('#6a4a30').push().t(x, 0, z).box(0.03, 0.17, 0.03).pop();
    for (const s of [-1, 1]) mb.push().t(x, 0.09, z + s * 0.17).box(0.3, 0.02, 0.07).pop();
  }
  function planter(mb, x, z, r) {
    mb.material('stone').col('#8a5a3a').push().t(x, 0, z).cyl(0.07, 0.09, 0.1, 8).pop();
    mb.push().t(x, 0.1, z).s(0.5); trees.fougere(mb, r); mb.pop();
  }
  function walls(mb, x0, z0, x1, z1, h, col, mat) {
    mb.material(mat || 'plain').col(col).push().t((x0 + x1) / 2, 0, (z0 + z1) / 2).box(x1 - x0, h, z1 - z0).pop();
  }
  function windowPane(mb, x, y, z, w, h) {
    mb.material('window').col('#9fb8bf').face([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]);
    mb.material('wood').col('#3a2a1c');
    mb.push().t(x, y - 0.015, z).box(w + 0.03, 0.02, 0.02).pop();
  }

  /* Sol d'une aire de jeux : sable, puis sol souple ; banc et fleurs aux niveaux supérieurs. */
  function playPad(mb, w, h, lv) {
    mb.material('ground').col(lv === 1 ? '#d8c6a0' : lv === 2 ? '#b5523a' : '#3f7a5a');
    mb.push().t(w / 2, 0.012, h / 2).box(w - 0.16, 0.02, h - 0.16).pop();
    mb.material('wood').col('#6e4c30');
    mb.push().t(w / 2, 0.03, 0.09).box(w - 0.1, 0.06, 0.05).pop(); mb.push().t(w / 2, 0.03, h - 0.09).box(w - 0.1, 0.06, 0.05).pop();
    mb.push().t(0.09, 0.03, h / 2).box(0.05, 0.06, h - 0.1).pop(); mb.push().t(w - 0.09, 0.03, h / 2).box(0.05, 0.06, h - 0.1).pop();
    if (lv >= 2) {
      mb.push().t(w - 0.3, 0, h - 0.22).s(0.6);
      mb.material('wood');
      for (let i = 0; i < 3; i++) mb.col(i % 2 ? '#a87e54' : '#9a7048').push().t(0, 0.14, -0.07 + i * 0.07).box(0.7, 0.025, 0.06).pop();
      mb.material('metal').col('#2f3438');
      for (const x of [-0.3, 0.3]) mb.push().t(x, 0, 0).box(0.04, 0.14, 0.2).pop();
      mb.pop();
    }
    if (lv === 3) {
      const r = U.rng(w * 7 + h);
      for (let i = 0; i < 6; i++) { mb.material('plain').col(['#e6bb5c', '#c0472f', '#f2ead8'][i % 3]).push().t(0.18 + r() * 0.2, 0.06, 0.25 + r() * (h - 0.5)).sphere(0.03, 0.03, 0.03, 5, 3).pop(); }
    }
  }
  function palmTuft(mb, x, z, r) {
    mb.material('wood').col('#6b4c36').push().t(x, 0, z).cyl(0.035, 0.028, 0.55, 6).pop();
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + r(); mb.material('foliage').col('#4b6d2f').push().t(x, 0.55, z).ry(a).rz(-0.5).t(0.16, 0, 0).box(0.32, 0.015, 0.07).pop(); }
  }

  const builders = {
    boutique(mb, lv, out) {
      const r = U.rng(11 + lv);
      if (lv === 1) {
        walls(mb, 0.25, 0.35, 1.75, 1.45, 0.62, '#a07650', 'wood');
        mb.push().t(1.0, 0.62, 0.9).material('wood').roof(1.5, 1.1, 0.32, 0.1, '#80583a', '#6a4630').pop();
        mb.material('plain').col('#2a1e14').face([0.5, 0.14, 1.452], [1.5, 0.14, 1.452], [1.5, 0.44, 1.452], [0.5, 0.44, 1.452]);
        for (let i = 0; i < 7; i++) mb.material('cloth').col(['#b8483a', '#d9a83c', '#4f8a4b', '#3a6ea5'][i % 4]).push().t(0.6 + i * 0.13, 0.2, 1.46).sphere(0.04, 0.045, 0.03, 6, 4).pop();
        mb.material('wood').col('#6e4c30').push().t(1, 0, 1.5).box(1.1, 0.16, 0.1).pop();
        awning(mb, 0.45, 1.55, 0.5, 1.45, 0.25, 0.1, '#e9dfc4', '#3f6b4a');
        mb.push().t(1, 0.52, 1.47); sign(mb, 0.7, 0.13, 'SOUVENIRS'); mb.pop();
        out.lights.push([1, 0.3, 1.6, 1.4]);
      } else if (lv === 2) {
        walls(mb, 0.15, 0.25, 1.85, 1.45, 0.14, '#a49c8c', 'stone');
        walls(mb, 0.18, 0.28, 1.82, 1.42, 0.72, '#a57a52', 'wood');
        mb.push().t(1.0, 0.72, 0.85).material('wood').roof(1.64, 1.14, 0.36, 0.12, '#b0583e', '#8a4430').pop();
        mb.material('plain').col('#2a1e14').face([0.35, 0.18, 1.422], [1.65, 0.18, 1.422], [1.65, 0.5, 1.422], [0.35, 0.5, 1.422]);
        for (let i = 0; i < 10; i++) mb.material('cloth').col(['#b8483a', '#d9a83c', '#4f8a4b', '#3a6ea5', '#e6e0d2'][i % 5]).push().t(0.45 + i * 0.125, 0.24 + (i % 2) * 0.12, 1.43).sphere(0.04, 0.045, 0.03, 6, 4).pop();
        awning(mb, 0.3, 1.7, 0.6, 1.42, 0.3, 0.12, '#e9dfc4', '#b5523a');
        mb.push().t(1, 0.63, 1.44); sign(mb, 0.9, 0.16, 'SOUVENIRS2'); mb.pop();
        planter(mb, 0.15, 1.75, r); planter(mb, 1.85, 1.75, r);
        mb.material('wood').col('#7a5a3a').push().t(1, 0, 1.8).box(0.5, 0.14, 0.18).pop();
        for (let i = 0; i < 4; i++) mb.material('cloth').col(['#7d8248', '#8d6e4c', '#4f6f72', '#b8483a'][i]).push().t(0.82 + i * 0.12, 0.19, 1.8).sphere(0.045, 0.05, 0.045, 6, 4).pop();
        out.lights.push([1, 0.35, 1.6, 1.6]);
      } else {
        walls(mb, 0.15, 0.25, 1.85, 1.45, 0.8, '#ddd7ca');
        for (let i = 0; i < 4; i++) windowPane(mb, 0.4 + i * 0.4, 0.08, 1.452, 0.36, 0.6);
        walls(mb, 0.08, 0.18, 1.92, 1.52, 0.06, '#3f454a', 'metal'); mb.push().t(0, 0.8, 0); walls(mb, 0.08, 0.18, 1.92, 1.52, 0.07, '#4a5054', 'metal'); mb.pop();
        // crâne de T-Rex sculpté sur le toit
        mb.push().t(1, 0.87, 0.85).material('stone').col('#e8e0cc');
        mb.push().s(1).sphere(0.28, 0.16, 0.18, 10, 6).pop();
        mb.push().t(0.28, -0.02, 0).sphere(0.2, 0.09, 0.13, 8, 5).pop();
        mb.material('plain').col('#3a3026').push().t(0.05, 0.06, 0.16).sphere(0.06, 0.045, 0.02, 6, 4).pop();
        mb.material('stone').col('#f6f0e0');
        for (let i = 0; i < 6; i++) mb.push().t(0.2 + i * 0.05, -0.07, 0.1).rx(Math.PI).cone(0.012, 0.05, 4).pop();
        mb.pop();
        mb.push().t(1, 0.82, 1.53); sign(mb, 1.0, 0.16, 'DINO SHOP'); mb.pop();
        planter(mb, 0.12, 1.8, r); planter(mb, 1.88, 1.8, r);
        out.lights.push([1, 0.4, 1.7, 2.0]);
      }
    },
    restaurant(mb, lv, out) {
      const r = U.rng(21 + lv);
      if (lv === 1) {
        walls(mb, 0.2, 0.25, 1.7, 1.15, 0.58, '#8a6240', 'wood');
        mb.push().t(0.95, 0.58, 0.7).material('wood').roof(1.5, 0.9, 0.3, 0.1, '#6a4a32', '#57402a').pop();
        mb.material('plain').col('#2a1e14').face([0.4, 0.15, 1.152], [1.4, 0.15, 1.152], [1.4, 0.42, 1.152], [0.4, 0.42, 1.152]);
        mb.material('stone').col('#8a8278').push().t(1.45, 0, 0.45).box(0.18, 1.15, 0.18).pop();
        out.smoke.push([1.45, 1.2, 0.45]);
        awning(mb, 0.35, 1.45, 0.48, 1.15, 0.22, 0.09, '#e9dfc4', '#b5523a');
        mb.push().t(0.9, 0.5, 1.17); sign(mb, 0.55, 0.12, 'GRILL'); mb.pop();
        table(mb, 2.3, 0.7); parasol(mb, 2.3, 0.7, 0.28, '#e9dfc4', '#3f6b4a');
        table(mb, 2.45, 1.55); parasol(mb, 2.45, 1.55, 0.26, '#e9dfc4', '#b5523a');
        out.lights.push([0.9, 0.3, 1.3, 1.4]);
      } else if (lv === 2) {
        walls(mb, 0.15, 0.2, 2.85, 1.15, 0.12, '#9a9286', 'stone');
        walls(mb, 0.18, 0.22, 2.82, 1.12, 0.66, '#9a7048', 'wood');
        for (let i = 0; i < 5; i++) windowPane(mb, 0.45 + i * 0.5, 0.2, 1.122, 0.32, 0.3);
        mb.push().t(1.5, 0.66, 0.67).material('wood').roof(2.64, 0.9, 0.36, 0.12, '#9a4e36', '#7a3c2a').pop();
        mb.material('stone').col('#8a8278').push().t(2.55, 0, 0.4).box(0.2, 1.3, 0.2).pop();
        out.smoke.push([2.55, 1.35, 0.4]);
        mb.push().t(1.5, 0.72, 1.13); sign(mb, 0.95, 0.16, 'RESTAURANT'); mb.pop();
        for (const [x, z] of [[0.4, 1.5], [1.0, 1.75], [1.6, 1.5], [2.2, 1.75], [2.7, 1.5]]) table(mb, x, z);
        for (const [x, z] of [[0.4, 1.5], [1.6, 1.5], [2.7, 1.5]]) parasol(mb, x, z, 0.28, '#e9dfc4', '#b5523a');
        // guirlande lumineuse
        mb.material('emissive').col('#ffe2a0');
        for (let i = 0; i < 12; i++) { const t = (i + 0.5) / 12; mb.push().t(0.2 + t * 2.6, 0.62 - Math.sin(t * Math.PI) * 0.06, 1.3).sphere(0.018, 0.018, 0.018, 5, 3).pop(); }
        out.lights.push([1.5, 0.5, 1.5, 2.2], [0.6, 0.4, 1.4, 1.2], [2.4, 0.4, 1.4, 1.2]);
      } else {
        walls(mb, 0.15, 0.2, 2.85, 1.15, 0.05, '#cfc9bc', 'stone');
        for (let i = 0; i < 6; i++) windowPane(mb, 0.36 + i * 0.455, 0.05, 1.15, 0.43, 0.62);
        mb.material('window').col('#9fb8bf');
        mb.push().t(1.5, 0.05, 0.67).box(2.66, 0.62, 0.92).pop();
        mb.material('metal').col('#5a6066').push().t(1.5, 0.67, 0.67).box(2.8, 0.06, 1.04).pop();
        mb.material('foliage').col('#4b6d2f').push().t(1.5, 0.73, 0.67).box(2.7, 0.04, 0.96).pop();
        for (let i = 0; i < 14; i++) foliageBlob(mb, 0.3 + r() * 2.4, 0.78, 0.3 + r() * 0.75, 0.1, 0.05, 0.08, r, 1);
        mb.push().t(1.5, 0.62, 1.2); sign(mb, 1.1, 0.15, 'RESTAURANT ★'); mb.pop();
        for (const [x, z] of [[0.35, 1.5], [0.9, 1.78], [1.45, 1.5], [2.0, 1.78], [2.55, 1.5]]) table(mb, x, z);
        for (const [x, z] of [[0.35, 1.5], [1.45, 1.5], [2.55, 1.5]]) parasol(mb, x, z, 0.28, '#f0ead8', '#3f6b4a');
        for (let i = 0; i < 5; i++) { const x = 0.15 + i * 0.68; mb.material('metal').col('#3a3026').push().t(x, 0, 1.92).cyl(0.012, 0.012, 0.5, 5).pop(); mb.material('emissive').col('#ffe2a0').push().t(x, 0.52, 1.92).sphere(0.035, 0.035, 0.035, 6, 4).pop(); out.lights.push([x, 0.5, 1.92, 0.9]); }
        out.lights.push([1.5, 0.35, 1.3, 2.4]);
      }
    },
    toilettes(mb, lv) {
      const door = (x, col, fem) => {
        mb.material('wood').col(col).face([x - 0.12, 0.0, 0.802], [x + 0.12, 0.0, 0.802], [x + 0.12, 0.34, 0.802], [x - 0.12, 0.34, 0.802]);
        mb.material('plain').col('#f2ead8').push().t(x, 0.26, 0.81).sphere(0.025, 0.025, 0.01, 6, 4).pop();
        mb.push().t(x, 0.13, 0.81); fem ? mb.cone(0.04, 0.1, 6) : mb.box(0.04, 0.1, 0.01); mb.pop();
      };
      const wallCol = lv === 1 ? '#a07650' : lv === 2 ? '#b4aa98' : '#ece6da';
      walls(mb, 0.2, 0.15, 1.8, 0.8, 0.5, wallCol, lv === 1 ? 'wood' : lv === 2 ? 'stone' : 'plain');
      door(0.65, lv === 3 ? '#2f4858' : '#3a6ea5', false); door(1.35, lv === 3 ? '#7a3a4a' : '#ad525d', true);
      if (lv === 1) { mb.push().t(1, 0.5, 0.48).material('metal').roof(1.6, 0.65, 0.18, 0.06, '#8a9196', '#6c7378').pop(); }
      else if (lv === 2) { mb.push().t(1, 0.5, 0.48).material('wood').roof(1.6, 0.65, 0.22, 0.08, '#9a5a3a', '#7a4430').pop(); planter(mb, 0.1, 0.9, U.rng(3)); planter(mb, 1.9, 0.9, U.rng(4)); }
      else {
        walls(mb, 0.14, 0.1, 1.86, 0.86, 0.04, '#4a5054', 'metal'); mb.push().t(0, 0.5, 0); walls(mb, 0.14, 0.1, 1.86, 0.86, 0.04, '#4a5054', 'metal'); mb.pop();
        mb.material('foliage').col('#4b6d2f').push().t(0.6, 0.54, 0.48).box(0.75, 0.04, 0.6).pop();
        mb.material('glass').col('#2a3a5a').push().t(1.4, 0.56, 0.48).rx(-0.3).box(0.6, 0.02, 0.45).pop();
        planter(mb, 0.1, 0.92, U.rng(5)); planter(mb, 1.9, 0.92, U.rng(6));
      }
      mb.push().t(1, 0.36, 0.81); sign(mb, 0.24, 0.12, lv === 1 ? 'WC' : 'WC2'); mb.pop();
    },
    entree(mb, lv, out) {
      mb.material('stone').col('#b5a990').face([0.02, 0.03, 1.98], [2.98, 0.03, 1.98], [2.98, 0.03, 0.02], [0.02, 0.03, 0.02]);
      for (const x of [0.25, 2.3]) {
        mb.material('stone').col('#9c9482').push().t(x + 0.2, 0, 1.2).box(0.42, 1.55, 0.42).pop();
        mb.col('#7a7266').push().t(x + 0.2, 1.55, 1.2).box(0.5, 0.08, 0.5).pop();
        mb.material('metal').col('#3a3026').push().t(x + 0.2, 1.63, 1.2).cyl(0.05, 0.08, 0.14, 6).pop();
        mb.material('emissive').col('#ffb84a').push().t(x + 0.2, 1.8, 1.2).sphere(0.07, 0.11, 0.07, 6, 5).pop();
        out.lights.push([x + 0.2, 1.8, 1.2, 2.6]);
      }
      mb.material('wood').col('#5a3e28').push().t(1.5, 1.3, 1.2).box(2.5, 0.2, 0.16).pop();
      mb.push().t(1.5, 1.33, 1.29); sign(mb, 1.3, 0.16, 'DINOZOO'); mb.pop();
      const r = U.rng(7);
      for (let i = 0; i < 9; i++) foliageBlob(mb, 0.35 + r() * 2.3, 1.5 + r() * 0.05, 1.2 + (r() - 0.5) * 0.2, 0.08 + r() * 0.05, 0.05, 0.07, r, 1);
      // guérite
      walls(mb, 2.45, 0.15, 2.95, 0.75, 0.6, '#8a6240', 'wood');
      windowPane(mb, 2.7, 0.25, 0.752, 0.32, 0.22);
      mb.push().t(2.7, 0.6, 0.45).material('wood').roof(0.5, 0.6, 0.2, 0.06, '#6a4a32', '#57402a').pop();
      mb.push().t(2.7, 0.5, 0.755); sign(mb, 0.4, 0.08, 'BILLETS'); mb.pop();
      // tourniquets
      mb.material('metal').col('#5c6368');
      for (let i = 0; i < 3; i++) mb.push().t(1.1 + i * 0.4, 0, 1.2).box(0.06, 0.24, 0.3).pop();
      out.lights.push([2.7, 0.4, 0.9, 1.0]);
    },
    /* Aires de jeux (les balançoires et les enfants sont animés à part). */
    balancoires(mb, lv) {
      playPad(mb, 2, 2, lv);
      const S = DZ.PLAY.SWING;
      if (lv === 1) mb.material('wood').col('#7a5636'); else mb.material('metal').col(lv === 2 ? '#3d7a4a' : '#2f6a8a');
      for (const x of [0.2, 1.8]) for (const dz of [-0.4, 0.4]) mb.tube([[x, 0, S.z + dz], [x, S.top + 0.02, S.z]], 0.025, 0.022, 6);
      mb.tube([[0.15, S.top, S.z], [1.85, S.top, S.z]], 0.028, 0.028, 8);
      if (lv === 3) { mb.material('plain').col('#d7a84a'); for (const x of [0.15, 1.85]) mb.push().t(x, S.top, S.z).sphere(0.04, 0.04, 0.04, 6, 4).pop(); }
    },
    toboggan(mb, lv) {
      playPad(mb, 2, 3, lv);
      const col = lv === 1 ? '#d9a83c' : lv === 2 ? '#c0472f' : '#3a6ea5';
      // tour et plateforme
      mb.material(lv === 1 ? 'wood' : 'metal').col(lv === 1 ? '#7a5636' : '#5c6368');
      for (const x of [0.72, 1.28]) for (const z of [0.32, 0.78]) mb.push().t(x, 0, z).box(0.05, 1.18, 0.05).pop();
      mb.material('wood').col('#8a6545').push().t(1, 0.76, 0.55).box(0.62, 0.05, 0.5).pop();
      mb.material('metal').col('#5c6368');
      for (const x of [0.72, 1.28]) mb.push().t(x, 1.0, 0.55).box(0.03, 0.03, 0.46).pop();
      // toit pointu
      mb.material('plain').col(col).push().t(1, 1.18, 0.55).cone(0.42, 0.32, 4).pop();
      // échelle à l'arrière
      mb.material('metal').col('#5c6368');
      for (const x of [0.86, 1.14]) mb.tube([[x, 0, 0.22], [x, 0.8, 0.34]], 0.014, 0.014, 4);
      for (let k = 1; k <= 5; k++) { const u = k / 6; mb.push().t(1, u * 0.8, 0.22 + u * 0.12).box(0.28, 0.018, 0.018).pop(); }
      // glissade (droite, comme le trajet des enfants) et réception
      const z0 = 0.78, y0 = 0.78, z1 = 2.55, y1 = 0.08, L = Math.hypot(z1 - z0, y0 - y1), a = Math.atan2(y0 - y1, z1 - z0);
      mb.material('plain').col(col);
      mb.push().t(1, (y0 + y1) / 2, (z0 + z1) / 2).rx(a).box(0.34, 0.03, L).pop();
      for (const sx of [-0.17, 0.17]) mb.push().t(1 + sx, (y0 + y1) / 2 + 0.05, (z0 + z1) / 2).rx(a).box(0.025, 0.1, L).pop();
      mb.push().t(1, y1 - 0.005, z1 + 0.12).box(0.34, 0.03, 0.26).pop();
      mb.material('metal').col('#5c6368');
      for (const z of [1.4, 2.1]) { const yy = y0 + (y1 - y0) * (z - z0) / (z1 - z0); for (const sx of [-0.15, 0.15]) mb.push().t(1 + sx, 0, z).box(0.035, yy, 0.035).pop(); }
    },
    fauxdino(mb, lv) {
      playPad(mb, 3, 3, lv);
      const skin = lv === 3 ? '#4f8a6a' : '#5d8139', spot = lv === 1 ? '#4b6d2f' : '#d7a84a';
      mb.material('plain').col(skin);
      // pattes, corps, cou, tête
      for (const sx of [-0.28, 0.28]) for (const z of [1.15, 1.78]) mb.push().t(1.5 + sx, 0, z).cyl(0.1, 0.09, 0.42, 8).pop();
      mb.push().t(1.5, 0.55, 1.45).sphere(0.45, 0.32, 0.64, 14, 9).pop();
      mb.tube([[1.5, 0.66, 0.98], [1.5, 1.05, 0.7], [1.5, 1.42, 0.48]], 0.14, 0.085, 8);
      mb.push().t(1.5, 1.5, 0.4).sphere(0.12, 0.1, 0.17, 10, 7).pop();
      mb.material('plain').col('#f2ead8');
      for (const sx of [-0.08, 0.08]) mb.push().t(1.5 + sx, 1.55, 0.33).sphere(0.03, 0.03, 0.03, 6, 4).pop();
      mb.col('#1a120c');
      for (const sx of [-0.095, 0.095]) mb.push().t(1.5 + sx, 1.555, 0.315).sphere(0.014, 0.014, 0.014, 5, 3).pop();
      mb.col('#c0472f').push().t(1.5, 1.45, 0.25).box(0.1, 0.012, 0.03).pop();
      // taches
      const r = U.rng(41 + lv);
      mb.col(spot);
      for (let i = 0; i < (lv === 1 ? 6 : 11); i++) { const a = r() * TAU, k = 0.3 + r() * 0.6; mb.push().t(1.5 + Math.cos(a) * 0.43 * Math.sqrt(1 - k * k), 0.55 + k * 0.31, 1.45 + Math.sin(a) * 0.55).sphere(0.06, 0.02, 0.06, 6, 3).pop(); }
      if (lv === 3) { mb.col('#d7a84a'); for (let i = 0; i < 6; i++) { const u = i / 5; mb.push().t(1.5, 0.84 + u * 0.55 - Math.max(0, u - 0.5) * 0.1, 1.55 - u * 0.95).cone(0.07, 0.13, 4).pop(); } }
      // queue-toboggan
      const z0 = 2.0, y0 = 0.84, z1 = 2.9, y1 = 0.08, L = Math.hypot(z1 - z0, y0 - y1), a = Math.atan2(y0 - y1, z1 - z0);
      mb.col(skin).push().t(1.5, (y0 + y1) / 2 - 0.03, (z0 + z1) / 2).rx(a).box(0.36, 0.06, L).pop();
      mb.col(lv === 1 ? '#d9a83c' : '#e6bb5c').push().t(1.5, (y0 + y1) / 2 + 0.005, (z0 + z1) / 2).rx(a).box(0.28, 0.02, L).pop();
      mb.col(skin);
      for (const sx of [-0.17, 0.17]) mb.push().t(1.5 + sx, (y0 + y1) / 2 + 0.04, (z0 + z1) / 2).rx(a).box(0.04, 0.1, L).pop();
      // filet d'escalade sur le flanc
      mb.material('cloth').col('#c9a06a');
      for (let k = 0; k < 5; k++) { const z = 1.15 + k * 0.13; mb.tube([[2.62, 0, z], [1.95, 0.86, z + 0.03]], 0.008, 0.008, 3); }
      for (let k = 1; k < 5; k++) { const u = k / 5; mb.tube([[2.62 - u * 0.67, u * 0.86, 1.15], [2.62 - u * 0.67, u * 0.86, 1.71]], 0.008, 0.008, 3); }
      if (lv >= 2) palmTuft(mb, 0.35, 0.35, r);
      if (lv === 3) palmTuft(mb, 2.7, 2.65, r);
    },
    poubelle(mb) {
      // poubelle de parc : lattes de bois sur cadre métallique, couvercle bombé
      mb.material('metal').col('#2f3438').push().t(0.5, 0, 0.5).cyl(0.105, 0.105, 0.02, 12).pop();
      mb.material('wood');
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; mb.col(i % 2 ? '#8a6545' : '#7a5838').push().t(0.5 + Math.cos(a) * 0.095, 0.02, 0.5 + Math.sin(a) * 0.095).ry(-a).box(0.008, 0.22, 0.045).pop(); }
      mb.material('metal').col('#2f3438');
      for (const y of [0.07, 0.2]) mb.push().t(0.5, y, 0.5).cyl(0.104, 0.104, 0.012, 12, false).pop();
      mb.push().t(0.5, 0.24, 0.5).sphere(0.11, 0.035, 0.11, 12, 4).pop();
      mb.col('#151a1c').push().t(0.5, 0.245, 0.5 + 0.075).box(0.08, 0.02, 0.03).pop();
    },
    banc(mb) {
      // banc de parc : pieds en fonte, lattes espacées, dossier incliné, accoudoirs
      mb.material('metal').col('#262b2e');
      for (const x of [0.17, 0.83]) {
        mb.push().t(x, 0, 0.5).box(0.025, 0.035, 0.24).pop();
        mb.push().t(x, 0.02, 0.42).rx(0.1).box(0.022, 0.13, 0.022).pop();
        mb.push().t(x, 0.02, 0.58).rx(-0.1).box(0.022, 0.13, 0.022).pop();
        mb.push().t(x, 0.14, 0.5).box(0.024, 0.02, 0.22).pop();
        mb.push().t(x, 0.14, 0.4).rx(-0.22).box(0.022, 0.2, 0.022).pop();
        mb.push().t(x, 0.23, 0.48).box(0.022, 0.016, 0.16).pop(); // accoudoir
      }
      mb.material('wood');
      for (let i = 0; i < 4; i++) mb.col(i % 2 ? '#a07450' : '#946a46').push().t(0.5, 0.155, 0.43 + i * 0.045).box(0.74, 0.018, 0.036).pop();
      for (let i = 0; i < 3; i++) mb.col(i % 2 ? '#a07450' : '#946a46').push().t(0.5, 0.2 + i * 0.05, 0.395 - i * 0.012).rx(-0.22).box(0.74, 0.036, 0.016).pop();
    },
    lampadaire(mb, lv, out) {
      // lanterne de parc : socle mouluré, fût cannelé, crosse et lanterne vitrée
      mb.material('metal').col('#262b2e');
      mb.push().t(0.5, 0, 0.5).cyl(0.06, 0.05, 0.08, 8).pop();
      mb.push().t(0.5, 0.08, 0.5).cyl(0.04, 0.03, 0.05, 8).pop();
      mb.push().t(0.5, 0.13, 0.5).cyl(0.022, 0.016, 0.8, 8).pop();
      mb.push().t(0.5, 0.93, 0.5).cyl(0.03, 0.03, 0.02, 8).pop();
      mb.push().t(0.5, 0.95, 0.5).cyl(0.045, 0.06, 0.02, 6).pop();
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; mb.push().t(0.5 + Math.cos(a) * 0.052, 0.97, 0.5 + Math.sin(a) * 0.052).box(0.008, 0.13, 0.008).pop(); }
      mb.material('emissive').col('#ffe6a8').push().t(0.5, 0.97, 0.5).cyl(0.05, 0.058, 0.13, 6).pop();
      mb.material('metal').col('#262b2e').push().t(0.5, 1.1, 0.5).cyl(0.075, 0.02, 0.06, 6).pop();
      mb.push().t(0.5, 1.16, 0.5).sphere(0.015, 0.02, 0.015, 6, 4).pop();
      out.lights.push([0.5, 1.02, 0.5, 2.6]);
    },
    fontaine(mb, lv, out) {
      mb.material('stone').col('#a39d8e').push().t(1, 0, 1).cyl(0.82, 0.8, 0.2, 20).pop();
      mb.material('glass').col('#3f7f86').push().t(1, 0.16, 1).cyl(0.74, 0.74, 0.01, 20).pop();
      mb.material('stone').col('#b4ae9e').push().t(1, 0, 1).cyl(0.1, 0.08, 0.55, 10).pop();
      mb.push().t(1, 0.55, 1).cyl(0.12, 0.3, 0.08, 14).pop();
      mb.material('glass').col('#5f9a9a').push().t(1, 0.61, 1).cyl(0.27, 0.27, 0.01, 14).pop();
      out.fountain = [1, 0.62, 1];
      out.lights.push([1, 0.4, 1, 1.4]);
    }
  };

  /* Bâtiment réaliste (modèle Meshy, G.PROPS) : seuls les accessoires de
     chaque niveau d'amélioration et les lumières restent procéduraux. */
  const lamp = (mb, x, z, out) => {
    mb.material('metal').col('#2f3438').push().t(x, 0, z).cyl(0.022, 0.016, 0.62, 6).pop();
    mb.material('emissive').col('#ffe2a0').push().t(x, 0.64, z).sphere(0.035, 0.045, 0.035, 6, 4).pop();
    out.lights.push([x, 0.62, z, 1.1]);
  };
  const extras = {
    entree(mb, lv, out, pm) { out.lights.push([0.45, pm.h * 0.9, 1.1, 2.6], [2.55, pm.h * 0.9, 1.1, 2.6], [2.6, 0.4, 0.9, 1.0]); },
    boutique(mb, lv, out) {
      const r = U.rng(11 + lv);
      if (lv >= 2) { planter(mb, 0.1, 1.85, r); planter(mb, 1.9, 1.85, r); }
      if (lv >= 3) { lamp(mb, 0.08, 1.2, out); lamp(mb, 1.92, 1.2, out); }
      out.lights.push([1, 0.35, 1.6, 1.4 + lv * 0.2]);
    },
    restaurant(mb, lv, out, pm) {
      out.smoke.push([pm.cx - pm.w * 0.25, pm.h * 0.95, pm.cz - pm.d * 0.2]);
      if (lv >= 2) { mb.material('emissive').col('#ffe2a0'); for (let i = 0; i < 12; i++) { const t = (i + 0.5) / 12; mb.push().t(0.15 + t * 2.7, 0.62 - Math.sin(t * Math.PI) * 0.06, 1.97).sphere(0.016, 0.016, 0.016, 5, 3).pop(); } out.lights.push([0.8, 0.5, 1.7, 1.4], [2.2, 0.5, 1.7, 1.4]); }
      if (lv >= 3) for (const x of [0.06, 2.94]) lamp(mb, x, 1.95, out);
      out.lights.push([1.5, 0.4, 1.4, 2.0]);
    },
    toilettes(mb, lv) { if (lv >= 2) { planter(mb, 0.06, 0.92, U.rng(3)); planter(mb, 1.94, 0.92, U.rng(4)); } },
    balancoires() {}, toboggan() {}, fauxdino(mb, lv) { const r = U.rng(41 + lv); if (lv >= 2) palmTuft(mb, 0.25, 0.25, r); if (lv === 3) palmTuft(mb, 2.75, 2.75, r); },
    fontaine(mb, lv, out, pm) { out.fountain = [1, pm.h * 0.85, 1]; out.lights.push([1, 0.4, 1, 1.4]); }
  };
  G.buildingExtras = function (mb, b, pm) {
    const out = { lights: [], smoke: [], fountain: null };
    if (extras[b.type]) extras[b.type](mb, b.level, out, pm);
    return out;
  };

  G.buildingInto = function (mb, b) {
    const out = { lights: [], smoke: [], fountain: null };
    if (builders[b.type]) builders[b.type](mb, b.level, out);
    return out;
  };

  /* ------------------------------------------------------------------
     Enclos : clôtures, volières, lagons, décor intérieur
     opaque : maillage opaque ; glass : maillage transparent
     ------------------------------------------------------------------ */
  /* Contour organique de l'enclos (distance signée = offset), rééchantillonné
     tous les « spacing » ; points en coordonnées locales à l'emprise. */
  G.encContour = function (b, offset, spacing) {
    const sh = DZ.encShape(b);
    const raw = [];
    const N = 160;
    for (let k = 0; k < N; k++) {
      const a = k / N * TAU;
      const dx = Math.cos(a) * sh.hw, dz = Math.sin(a) * sh.hh, l = Math.hypot(dx, dz);
      const ux = dx / l, uz = dz / l;
      let lo = 0, hi = Math.max(sh.hw, sh.hh) + 2;
      for (let it = 0; it < 22; it++) { const m = (lo + hi) / 2; if (DZ.encSDF(b, sh.cx + ux * m, sh.cy + uz * m, sh) < offset) lo = m; else hi = m; }
      raw.push([sh.cx + ux * lo - b.x, sh.cy + uz * lo - b.y]);
    }
    return resampleLoop(raw, spacing);
  };
  /* Rééchantillonnage à pas constant d'une boucle fermée. */
  function resampleLoop(raw, spacing) {
    const N = raw.length;
    let total = 0;
    const seg = raw.map((p, i) => { const q = raw[(i + 1) % N]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); total += l; return l; });
    const n = Math.max(8, Math.round(total / spacing));
    const out = [];
    let i = 0, acc = 0;
    for (let k = 0; k < n; k++) {
      const target = k / n * total;
      while (acc + seg[i] < target && acc + seg[i] < total) { acc += seg[i]; i = (i + 1) % N; }
      const t = seg[i] ? (target - acc) / seg[i] : 0, p = raw[i], q = raw[(i + 1) % N];
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
    return out;
  }

  /* Contours d'un enclos quelconque (enclos réunis) : marching squares sur la
     distance signée, boucles orientées comme encContour (normale extérieure à
     droite du sens de parcours). Une boucle par contour. */
  G.encLoops = function (b, offset, spacing) {
    if (!b.parts) return [G.encContour(b, offset, spacing)];
    const sh = DZ.encShape(b), st = 0.1;
    const ox = b.x - 0.3, oz = b.y - 0.3;
    const nx = Math.ceil((b.w + 0.6) / st) + 1, nz = Math.ceil((b.h + 0.6) / st) + 1;
    const v = new Float32Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = DZ.encSDF(b, ox + i * st, oz + j * st, sh) - offset;
    const H0 = nx * nz;
    const hE = (i, j) => j * nx + i, vE = (i, j) => H0 + j * nx + i;
    const adj = new Map();
    const link = (e1, e2) => { (adj.get(e1) || adj.set(e1, []).get(e1)).push(e2); (adj.get(e2) || adj.set(e2, []).get(e2)).push(e1); };
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = v[j * nx + i], bb = v[j * nx + i + 1], c = v[(j + 1) * nx + i + 1], d = v[(j + 1) * nx + i];
      const k = (a < 0 ? 1 : 0) | (bb < 0 ? 2 : 0) | (c < 0 ? 4 : 0) | (d < 0 ? 8 : 0);
      if (k === 0 || k === 15) continue;
      const T = hE(i, j), Rr = vE(i + 1, j), B = hE(i, j + 1), L = vE(i, j);
      const centerIn = (a + bb + c + d) / 4 < 0;
      switch (k) {
        case 1: case 14: link(L, T); break;
        case 2: case 13: link(T, Rr); break;
        case 3: case 12: link(L, Rr); break;
        case 4: case 11: link(Rr, B); break;
        case 6: case 9: link(T, B); break;
        case 7: case 8: link(L, B); break;
        case 5: if (centerIn) { link(L, B); link(T, Rr); } else { link(L, T); link(Rr, B); } break;
        case 10: if (centerIn) { link(L, T); link(Rr, B); } else { link(T, Rr); link(L, B); } break;
      }
    }
    const pointOf = (e) => {
      let i0, j0, i1, j1;
      if (e < H0) { j0 = j1 = Math.floor(e / nx); i0 = e % nx; i1 = i0 + 1; }
      else { const f = e - H0; j0 = Math.floor(f / nx); i0 = i1 = f % nx; j1 = j0 + 1; }
      const va = v[j0 * nx + i0], vb = v[j1 * nx + i1], t = va === vb ? 0.5 : U.clamp(va / (va - vb), 0, 1);
      return [ox + (i0 + (i1 - i0) * t) * st - b.x, oz + (j0 + (j1 - j0) * t) * st - b.y];
    };
    const seen = new Set(), loops = [];
    for (const start of adj.keys()) {
      if (seen.has(start)) continue;
      const ids = [start];
      seen.add(start);
      let prev = -1, cur = start;
      for (let guard = 0; guard < 100000; guard++) {
        const nb = adj.get(cur);
        const next = nb[0] !== prev ? nb[0] : nb[1];
        if (next === undefined || next === start) break;
        if (seen.has(next)) break;
        seen.add(next); ids.push(next); prev = cur; cur = next;
      }
      if (ids.length < 8) continue;
      let pts = ids.map(pointOf);
      // orientation : l'extérieur doit être à droite du sens de parcours
      let outN = 0, n = 0;
      for (let k = 0; k < pts.length; k += Math.max(1, Math.floor(pts.length / 12))) {
        const p = pts[k], q = pts[(k + 1) % pts.length], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1;
        if (DZ.encSDF(b, b.x + (p[0] + q[0]) / 2 + dz / l * 0.06, b.y + (p[1] + q[1]) / 2 - dx / l * 0.06, sh) > offset) outN++;
        n++;
      }
      if (outN < n / 2) pts.reverse();
      loops.push(resampleLoop(pts, spacing));
    }
    return loops;
  };
  /* Le segment [p, q] (coordonnées locales) traverse-t-il une ouverture de passerelle ? */
  function inGate(b, gates, p, q) {
    if (!gates || !gates.length) return false;
    const x = b.x + (p[0] + q[0]) / 2, z = b.y + (p[1] + q[1]) / 2;
    for (const g of gates) if (x > g.x0 && x < g.x1 && z > g.y0 && z < g.y1) return true;
    return false;
  }

  /* Suit une polyligne fermée : fn(x, z, angle, longueur, index, normale). */
  function alongLoop(pts, fn) {
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]), ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
      // normale extérieure (contour parcouru dans le sens trigonométrique de l'écran)
      fn(p[0], p[1], ang, len, i, [Math.sin(ang), -Math.cos(ang)], q);
    }
  }

  G.enclosureInto = function (mb, glass, b, world) {
    const def = C.buildings[b.type], lv = b.level, W = b.w, D = b.h;
    const out = { lights: [], smoke: [] };
    if (def.kind === 'air') return aviary(mb, glass, b, out);
    if (def.kind === 'water') return lagoon(mb, glass, b, out);
    const spacing = lv === 1 ? 0.34 : lv === 2 ? 0.5 : 0.62;
    const loops = G.encLoops(b, -0.05, spacing);
    const sh0 = DZ.encShape(b), sh = sh0.main || sh0;
    const gates = world && world.game && world.game.gatesOf && b.id > 0 ? world.game.gatesOf(b) : [];
    const front = [];
    // clôture abîmée : traces des charges et de l'évasion (b.dmg), poteaux de travers quand elle est usée
    const wear = b.id > 0 && b.fence != null ? U.clamp((100 - b.fence) / 100, 0, 1) : 0;
    const dmgAt = (lx, lz) => { let k = 0; for (const p of b.dmg || []) k = Math.max(k, p[2] * U.clamp(1 - Math.hypot(p[0] - b.x - lx, p[1] - b.y - lz) / 1.3, 0, 1)); return k; };
    for (const pts of loops) alongLoop(pts, (x, z, ang, len, i, nrm, q) => {
      if (inGate(b, gates, [x, z], q)) return;
      const dk = dmgAt((x + q[0]) / 2, (z + q[1]) / 2);
      const lean = (dk > 0.15 ? dk * 0.55 : 0) + (U.hash(i, 7, b.seed) < wear * 0.7 ? 0.06 + U.hash(i, 9, b.seed) * 0.16 : 0);
      const tilt = lean * (U.hash(i, 11, b.seed) < 0.5 ? -1 : 1);
      const broken = dk > 0.45, cracked = dk > 0.2;
      mb.push().t(x, 0, z).ry(-ang);
      if (lv === 1) {
        // palissade de rondins : poteaux écorcés de teinte variable, lisses rondes qui fléchissent un peu
        const hv = U.hash(i, 5, b.seed), wc = [0.42 + hv * 0.1, 0.31 + hv * 0.06, 0.21 + hv * 0.04];
        const ph = 0.34 + U.hash(i, 1, b.seed) * 0.06;
        mb.material('wood').col(wc).push().rz((U.hash(i, 3, b.seed) - 0.5) * 0.08).rx(tilt).cyl(0.034, 0.028, ph, 8).pop();
        mb.col([wc[0] * 0.8, wc[1] * 0.8, wc[2] * 0.8]).push().rx(tilt).t(0, ph, 0).cone(0.03, 0.03, 8).pop(); // tête taillée en pointe
        const rc = [0.36 + hv * 0.06, 0.27 + hv * 0.04, 0.18 + hv * 0.03];
        for (const y of [0.11, 0.25]) if (!broken && !(cracked && y > 0.2)) {
          const sag = 0.006 + U.hash(i, y * 10, b.seed) * 0.01;
          mb.material('wood').col(rc);
          mb.push().t(0, y, 0).rz(-Math.PI / 2 + sag * 2).cyl(0.02, 0.019, len * 0.52, 6).pop();
          mb.push().t(len, y, 0).rz(Math.PI / 2 - sag * 2).cyl(0.02, 0.019, len * 0.52, 6).pop();
        }
        if (i % 5 === 2 && !broken) mb.material('wood').col(rc).push().t(0, 0.02, 0).rz(-0.95).cyl(0.016, 0.014, 0.36, 5).pop(); // jambe de force
        if (broken) mb.push().t(len * 0.4, 0.03, 0.1).ry(0.6).rz(Math.PI / 2 + 0.1).cyl(0.02, 0.02, len * 0.8, 6).pop(); // lisse tombée
      } else if (lv === 2) {
        // clôture électrique : socle et poteaux en béton, isolateurs, potence inclinée vers l'intérieur
        mb.material('stone').col('#9a968c').push().t(len / 2, 0, 0).box(len + 0.04, 0.05, 0.1).pop();
        mb.material('stone').col('#b2ada2').push().rx(tilt).cyl(0.038, 0.03, 0.66, 6).pop();
        mb.material('metal').col('#4a5054').push().rx(tilt).t(0, 0.64, 0).rx(0.55).box(0.02, 0.18, 0.02).pop();
        if (i % 3 === 1 && !broken) mb.material('emissive').col('#ffe2a0').push().t(0, 0.71, 0).sphere(0.022, 0.022, 0.022, 5, 3).pop();
        if (i % 4 === 2 && !broken) { mb.push().t(len / 2, 0.3, 0.035); sign(mb, 0.16, 0.08, '⚡ DANGER', 0.01); mb.pop(); }
        for (let k = 0; k < 5; k++) {
          const y = 0.1 + k * 0.12;
          mb.material('plain').col('#e8e2d2').push().rx(tilt).t(0, y, 0.03).rx(Math.PI / 2).cyl(0.012, 0.009, 0.03, 5).pop(); // isolateur
          if (!broken && !(cracked && k > 1)) mb.material('metal').col('#30363a').push().t(len / 2, y - 0.002 - (k % 2) * 0.004, 0.05).box(len + 0.02, 0.006, 0.006).pop();
        }
        if (!broken) for (let k = 0; k < 2; k++) mb.material('metal').col('#30363a').push().t(len / 2, 0.68 + k * 0.05, -0.04 - k * 0.04).box(len + 0.02, 0.006, 0.006).pop();
        if (i % 3 === 1 && !broken) out.lights.push([b.x + x, 0.75, b.y + z, 1.5]);
      } else {
        mb.material('stone').col('#a8a49a').push().t(len / 2, 0, 0).box(len + 0.03, 0.13, 0.12).pop();
        mb.col('#c6c2b8').push().t(len / 2, 0.13, 0).box(len + 0.03, 0.015, 0.14).pop();
        mb.material('metal').col('#3f454a').push().t(0, 0.13, 0).rx(tilt * 0.5).box(0.04, 0.5, 0.04).pop();
        if (!broken) mb.push().t(len / 2, 0.62, 0).box(len + 0.02, 0.025, 0.05).pop();
        if (!broken) { glass.push(); glass.m = G.m4.copy(mb.m); glass.material('glass').col(cracked ? '#d8e4e6' : '#bfe0ea').face([0, 0.14, 0], [len, 0.14, 0], [len, 0.62, 0], [0, 0.62, 0]); glass.pop(); }
        if (cracked && !broken) { mb.material('metal').col('#e8f0f2'); mb.push().t(len * 0.5, 0.38, 0.01).rz(0.7).box(len * 0.6, 0.006, 0.004).pop(); mb.push().t(len * 0.45, 0.4, 0.01).rz(-0.5).box(len * 0.45, 0.006, 0.004).pop(); }
        if (nrm[1] > 0.55) front.push([x, z, ang, len, nrm]);
      }
      mb.pop();
    });
    // passerelle d'observation qui épouse la courbe de la clôture (niveau 3)
    for (const [x, z, ang, len, nrm] of front) {
      const ox = x + nrm[0] * 0.28, oz = z + nrm[1] * 0.28;
      mb.push().t(ox, 0, oz).ry(-ang);
      mb.material('wood').col('#8a6545').push().t(len / 2, 0.36, 0).box(len + 0.06, 0.04, 0.3).pop();
      mb.material('metal').col('#3f454a').push().t(0, 0, 0.1).box(0.035, 0.36, 0.035).pop();
      mb.push().t(len / 2, 0.62, 0.14).box(len + 0.04, 0.02, 0.02).pop();
      mb.push().t(0, 0.4, 0.14).box(0.012, 0.22, 0.012).pop();
      mb.pop();
    }
    if (front.length) for (let k = 0; k < front.length; k += 4) out.lights.push([b.x + front[k][0], 0.7, b.y + front[k][1] + 0.3, 1.4]);
    // mangeoire à l'intérieur
    const fx = sh.cx - b.x + sh.hw * 0.45 * (gates.length ? -1 : 1), fz = sh.cy - b.y + sh.hh * 0.45;
    mb.push().t(fx, 0, fz).ry(0.4);
    mb.material('wood').col('#5a4028').box(0.42, 0.1, 0.16);
    mb.material('plain').col('#b8a050').push().t(0, 0.1, 0).box(0.38, 0.03, 0.12).pop();
    mb.pop();
    return out;
  };

  function aviary(mb, glass, b, out) {
    const lv = b.level, W = b.w, D = b.h;
    const cx = W / 2, cz = D / 2, rx = W / 2, rz = D / 2, dh = 1.6 + W * 0.08;
    const P = (th, ph) => [cx + rx * Math.cos(ph) * Math.cos(th), dh * Math.sin(ph), cz + rz * Math.cos(ph) * Math.sin(th)];
    const col = lv === 1 ? '#d6c496' : lv === 2 ? '#3f454a' : '#e8eef0';
    const r0 = lv === 1 ? 0.01 : lv === 2 ? 0.022 : 0.016;
    mb.material(lv === 1 ? 'cloth' : 'metal').col(col);
    const nM = lv === 3 ? 18 : 14;
    for (let i = 0; i < nM; i++) { const th = i / nM * TAU; const pts = []; for (let k = 0; k <= 10; k++) pts.push(P(th, k / 10 * Math.PI / 2)); mb.tube(pts, r0, r0, 4); }
    for (let k = 0; k < 5; k++) { const ph = k / 5 * Math.PI / 2; const pts = []; for (let i = 0; i <= 32; i++) pts.push(P(i / 32 * TAU, ph)); mb.tube(pts, r0, r0, 4); }
    if (lv === 1) { // filet fin
      mb.material('cloth').col('#c8b688');
      for (let i = 0; i < 36; i++) { const th = i / 36 * TAU; const pts = []; for (let k = 0; k <= 8; k++) pts.push(P(th, k / 8 * Math.PI / 2)); mb.tube(pts, 0.004, 0.004, 3); }
      mb.material('wood').col('#6e4c30');
      for (let i = 0; i < 6; i++) { const p = P(i / 6 * TAU, 0); mb.push().t(p[0], 0, p[2]).cyl(0.04, 0.035, 0.9, 6).pop(); }
    }
    if (lv === 3) {
      glass.material('glass').col('#cfe8f0');
      glass.push(); glass.m = G.m4.copy(mb.m);
      const seg = 24, rings = 8;
      for (let k = 0; k < rings; k++) for (let i = 0; i < seg; i++) {
        const a = P(i / seg * TAU, k / rings * Math.PI / 2), bb = P((i + 1) / seg * TAU, k / rings * Math.PI / 2);
        const c = P((i + 1) / seg * TAU, (k + 1) / rings * Math.PI / 2), d = P(i / seg * TAU, (k + 1) / rings * Math.PI / 2);
        glass.face(a, bb, c, d);
      }
      glass.pop();
    }
    mb.material('stone').col('#9a968c');
    for (let i = 0; i < 24; i++) { const p = P(i / 24 * TAU, 0); mb.push().t(p[0], 0, p[2]).box(0.12, 0.06, 0.12).pop(); }
    return out;
  }

  function lagoon(mb, glass, b, out) {
    const lv = b.level;
    if (lv === 1) {
      // berge naturelle : rochers le long du bassin
      const pts = G.encContour(b, -0.35, 0.55);
      pts.forEach((p, i) => G.rockInto(mb, p[0], -0.06, p[1], U.hash(i, 2, b.seed) < 0.3 ? 'M' : 'S', b.seed + i));
      return out;
    }
    // margelle et garde-corps qui suivent la courbe du bassin
    const pts = G.encContour(b, -0.32, 0.42);
    alongLoop(pts, (x, z, ang, len, i) => {
      mb.push().t(x, 0, z).ry(-ang);
      mb.material('stone').col('#bdb8ac').push().t(len / 2, -0.03, 0).box(len + 0.04, 0.07, 0.22).pop();
      mb.material('metal').col('#3f454a').push().box(0.02, 0.36, 0.02).pop();
      mb.push().t(len / 2, 0.35, 0).box(len + 0.02, 0.025, 0.025).pop();
      mb.push().t(len / 2, 0.19, 0).box(len + 0.02, 0.012, 0.012).pop();
      if (lv === 3) { glass.push(); glass.m = G.m4.copy(mb.m); glass.material('glass').col('#bfe0ea').face([0, 0.02, 0], [len, 0.02, 0], [len, 0.34, 0], [0, 0.34, 0]); glass.pop(); }
      if (lv === 3 && i % 6 === 0) out.lights.push([b.x + x, 0.4, b.y + z, 1.3]);
      mb.pop();
    });
    return out;
  }

    /* Décor intérieur des enclos (rochers et arbres), déterministe. */
  /* Décor intérieur des enclos : tiré au sort par la logique du jeu (js/obstacles.js),
     qui s'en sert aussi pour les collisions. */
  G.enclosureDecor = (b, gates) => DZ.enclosureDecor(b, gates);

  /* ------------------------------------------------------------------
     Visiteurs : corps (torse + tête + bras) et jambe, instanciés.
     Teintes marqueurs : magenta = chemise, cyan = pantalon, jaune = peau,
     blanc = cheveux (multiplié par la teinte de l'instance).
     ------------------------------------------------------------------ */
  G.personMeshes = function () {
    const body = new MB();
    body.material('cloth').col([1, 0, 1]);
    body.push().t(0, 0.15, 0).loft([{ p: [0, 0, 0], ry: 0.045, rz: 0.03 }, { p: [0, 0.07, 0], ry: 0.05, rz: 0.034 }, { p: [0, 0.13, 0], ry: 0.052, rz: 0.032 }, { p: [0, 0.145, 0], ry: 0.02, rz: 0.02 }], 8).pop();
    for (const s of [-1, 1]) body.push().t(s * 0.058, 0.27, 0).rx(0).rz(s * 0.12).t(0, -0.11, 0).cyl(0.014, 0.016, 0.11, 5).pop();
    body.material('plain').col([1, 1, 0]);
    for (const s of [-1, 1]) body.push().t(s * 0.072, 0.155, 0).sphere(0.015, 0.015, 0.015, 5, 3).pop();
    body.push().t(0, 0.335, 0).sphere(0.042, 0.047, 0.042, 9, 6).pop();
    body.material('cloth').col([1, 1, 1]);
    body.push().t(0, 0.35, -0.006).sphere(0.045, 0.036, 0.045, 9, 5).pop();
    body.material('plain').col('#1a120c');
    for (const s of [-1, 1]) body.push().t(s * 0.016, 0.338, 0.038).sphere(0.006, 0.006, 0.004, 4, 3).pop();
    const leg = new MB();
    leg.material('cloth').col([0, 1, 1]).push().t(0, -0.15, 0).cyl(0.02, 0.024, 0.15, 6).pop();
    leg.material('plain').col('#2a2420').push().t(0, -0.155, 0.012).box(0.035, 0.02, 0.06).pop();
    return { body: body.finish(), leg: leg.finish() };
  };

  /* ------------------------------------------------------------------
     Avatar du directeur ou de la directrice (regarde vers +z, ~0,4 de haut)
     ------------------------------------------------------------------ */
  G.avatarMeshes = function (i, gender) {
    const A = DZ.AVATARS[i] || DZ.AVATARS[0];
    const f = gender === 'f', a = gender === 'a';
    const sh = f ? 0.047 : 0.054;          // demi-largeur des épaules (attache du bras droit)
    const shade = (c, k) => { const v = U.rgb(c); return '#' + v.map((x) => Math.max(0, Math.min(255, Math.round(x * k))).toString(16).padStart(2, '0')).join(''); };
    const top = A.top, topD = shade(A.top, 0.82), bot = A.bottom, skin = A.skin, skinD = shade(A.skin, 0.86);
    const shoe = A.shoe || '#3a2a1e', rolled = A.sleeves === 'rolled', gloves = A.gloves;
    // proportions des visiteurs : entrejambe à 46 % de la taille, épaules à 80 %, tête ≈ 13 %
    const DY = 0.064, LK = 1.485, HS = 0.69, HP = 0.3; // allongement des jambes, échelle de la tête autour du menton
    const body = new MB();
    body.push().t(0, DY, 0); // tout le haut du corps monte de l'allongement des jambes

    /* ---- bassin et pantalon (haut des jambes, fixe) ---- */
    body.material('cloth').col(bot);
    body.loft([{ p: [0, 0.128, 0], ry: f ? 0.047 : 0.043, rz: 0.03 }, { p: [0, 0.15, 0], ry: f ? 0.05 : 0.046, rz: 0.032 }, { p: [0, 0.178, 0.001], ry: f ? 0.044 : 0.044, rz: 0.03 }], 14);
    // ceinture et boucle
    body.material('plain').col(A.belt || '#3b2a1c').push().t(0, 0.172, 0.001).cyl(f ? 0.0455 : 0.0455, f ? 0.0445 : 0.0455, 0.011, 16).pop();
    body.material('metal').col('#c9a65a').push().t(0, 0.1715, 0.031).box(0.014, 0.012, 0.004).pop();

    /* ---- torse ---- */
    body.material('cloth').col(top);
    const torso = f
      ? [{ p: [0, 0.176, 0.001], ry: 0.041, rz: 0.029 }, { p: [0, 0.2, 0.001], ry: 0.037, rz: 0.028 }, { p: [0, 0.228, 0.003], ry: 0.042, rz: 0.035 }, { p: [0, 0.25, 0.002], ry: 0.045, rz: 0.035 }, { p: [0, 0.268, 0], ry: 0.046, rz: 0.03 }, { p: [0, 0.282, -0.002], ry: 0.034, rz: 0.024 }, { p: [0, 0.291, -0.002], ry: 0.016, rz: 0.015 }]
      : [{ p: [0, 0.176, 0.001], ry: 0.043, rz: 0.03 }, { p: [0, 0.205, 0.002], ry: 0.045, rz: 0.031 }, { p: [0, 0.235, 0.003], ry: 0.05, rz: 0.034 }, { p: [0, 0.258, 0.002], ry: 0.053, rz: 0.034 }, { p: [0, 0.273, 0], ry: 0.052, rz: 0.03 }, { p: [0, 0.285, -0.002], ry: 0.036, rz: 0.024 }, { p: [0, 0.293, -0.002], ry: 0.017, rz: 0.016 }];
    body.loft(torso, 16);
    // épaules arrondies
    for (const sx of [-1, 1]) body.push().t(sx * (sh - 0.006), 0.268, -0.001).sphere(0.019, 0.017, 0.019, 10, 6).pop();
    // col de chemise
    if (!A.coat && A.hat !== 'aviator') { body.col(topD); for (const sx of [-1, 1]) body.push().t(sx * 0.011, 0.287, 0.012).rz(sx * 0.9).rx(-0.5).box(0.016, 0.004, 0.018).pop(); }
    // boutons
    body.material('plain').col(shade(top, 0.6));
    if (!A.coat && !A.zip) for (let k = 0; k < 4; k++) body.push().t(0, 0.188 + k * 0.024, 0.031 + (k > 0 && k < 3 ? (f ? 0.005 : 0.003) : 0)).sphere(0.0022, 0.0022, 0.0015, 5, 3).pop();
    // poches de poitrine avec rabat
    if (A.pockets) {
      for (const sx of [-1, 1]) {
        body.material('cloth').col(topD).push().t(sx * 0.022, 0.236, f ? 0.036 : 0.035).box(0.018, 0.02, 0.003).pop();
        body.col(shade(top, 0.72)).push().t(sx * 0.022, 0.252, f ? 0.0375 : 0.0365).box(0.02, 0.006, 0.004).pop();
      }
    }
    // pattes d'épaule
    if (A.epaulettes) { body.material('cloth').col(topD); for (const sx of [-1, 1]) body.push().t(sx * 0.034, 0.282, -0.001).rz(sx * 0.35).box(0.026, 0.004, 0.012).pop(); }
    // insigne
    if (A.badge) body.material('metal').col('#d7b24e').push().t(-0.022, 0.236, f ? 0.0395 : 0.0385).sphere(0.006, 0.007, 0.002, 6, 4).pop();
    // gilet sans manches
    if (A.vest) {
      body.material('cloth').col(A.vest);
      for (const sx of [-1, 1]) body.push().t(sx * 0.024, 0, 0).loft([{ p: [0, 0.17, 0.002], ry: 0.022, rz: 0.032 }, { p: [0, 0.22, 0.004], ry: 0.025, rz: f ? 0.037 : 0.036 }, { p: [0, 0.262, 0.001], ry: 0.025, rz: 0.034 }, { p: [0, 0.283, -0.003], ry: 0.014, rz: 0.025 }], 12).pop();
      body.col(shade(A.vest, 0.8)); for (const sx of [-1, 1]) for (const y of [0.188, 0.214]) body.push().t(sx * 0.026, y, f ? 0.04 : 0.039).box(0.016, 0.015, 0.003).pop();
    }
    // fermeture éclair de combinaison et écussons
    if (A.zip) {
      body.material('metal').col('#9b9a92').push().t(0, 0.176, f ? 0.032 : 0.032).box(0.003, 0.11, 0.002).pop();
      body.material('plain').col('#b8432d').push().t(-0.03, 0.245, 0.034).sphere(0.008, 0.008, 0.002, 8, 4).pop();
      body.col('#e8d9a0').push().t(0.028, 0.243, 0.034).box(0.016, 0.01, 0.002).pop();
    }
    // blouse : longue, ouverte, avec revers et poches
    if (A.coat) {
      body.material('cloth').col(A.coatCol || '#eef0ec');
      const cr = (k) => k * (f ? 1 : 1.04);
      for (const sx of [-1, 1]) {
        body.push().t(sx * 0.023, 0, 0).loft([
          { p: [0, 0.075, -0.002], ry: cr(0.03), rz: 0.04 }, { p: [0, 0.13, 0], ry: cr(0.028), rz: 0.036 }, { p: [0, 0.18, 0.001], ry: cr(0.025), rz: 0.033 },
          { p: [0, 0.23, 0.003], ry: cr(0.027), rz: f ? 0.038 : 0.037 }, { p: [0, 0.262, 0.001], ry: cr(0.03), rz: 0.034 }, { p: [0, 0.284, -0.003], ry: 0.016, rz: 0.026 }], 12).pop();
        body.col(shade(A.coatCol || '#eef0ec', 0.86)).push().t(sx * 0.016, 0.265, 0.033).rz(sx * 0.5).rx(-0.15).box(0.012, 0.03, 0.003).pop();
        body.col(shade(A.coatCol || '#eef0ec', 0.92)).push().t(sx * 0.03, 0.12, 0.037).box(0.022, 0.024, 0.003).pop();
        body.col(A.coatCol || '#eef0ec');
      }
      body.material('plain').col('#2f5d8a').push().t(-0.028, 0.243, 0.04).box(0.003, 0.016, 0.003).pop();
      body.col('#f4f4ef').push().t(0.026, 0.236, 0.039).box(0.016, 0.008, 0.002).pop();
    }

    /* ---- bras gauche (le droit est animé à part) ---- */
    const armInto = (mb) => {
      if (rolled) {
        mb.material('cloth').col(A.coat ? (A.coatCol || '#eef0ec') : top).tube([[0, 0.004, 0], [0, -0.03, 0.001], [0, -0.056, 0.002]], 0.0175, 0.0145, 9);
        mb.col(A.coat ? '#dedfd9' : topD).push().t(0, -0.06, 0.002).cyl(0.0158, 0.0158, 0.008, 10, 'both').pop();
        mb.material('plain').col(skin).tube([[0, -0.056, 0.002], [0, -0.085, 0.006], [0, -0.112, 0.012]], 0.0122, 0.0102, 8);
      } else {
        mb.material('cloth').col(A.coat ? (A.coatCol || '#eef0ec') : top).tube([[0, 0.004, 0], [0, -0.04, 0.001], [0, -0.07, 0.004], [0, -0.108, 0.011]], 0.0175, 0.013, 9);
        mb.col(A.coat ? shade(A.coatCol || '#eef0ec', 0.9) : topD).push().t(0, -0.112, 0.012).rx(0.2).cyl(0.0135, 0.0135, 0.008, 10, 'both').pop();
      }
      // main : paume, doigts serrés, pouce
      mb.material('plain').col(gloves || skin);
      mb.push().t(0, -0.124, 0.014).rx(0.2).sphere(0.0105, 0.0145, 0.0078, 8, 6).pop();
      mb.push().t(0, -0.1365, 0.017).rx(0.25).sphere(0.009, 0.008, 0.0068, 7, 4).pop();
      mb.col(gloves ? shade(gloves, 0.9) : skinD).push().t(0.006, -0.12, 0.021).rx(0.5).sphere(0.0045, 0.009, 0.0045, 6, 4).pop();
    };
    body.push().t(-(sh + 0.006), 0.272, 0).rz(-0.14);
    armInto(body);
    body.pop();

    /* ---- cou et tête ---- */
    body.material('plain').col(skin);
    body.push().t(0, 0.283, 0).cyl(0.0145, 0.0135, 0.03, 10).pop();
    body.push().t(0, HP, 0).s(HS).t(0, -HP, 0); // tête à l'échelle d'un visiteur
    body.push().t(0, 0.342, 0).sphere(0.0405, 0.044, 0.0425, 16, 10).pop();                 // crâne
    body.push().t(0, 0.322, 0.008).sphere(f ? 0.029 : 0.032, 0.024, 0.03, 12, 7).pop();      // mâchoire
    body.push().t(0, 0.305, 0.022).sphere(0.012, 0.009, 0.01, 8, 5).pop();                   // menton
    for (const sx of [-1, 1]) {
      body.push().t(sx * 0.041, 0.337, -0.002).sphere(0.006, 0.011, 0.007, 7, 5).pop();      // oreilles
    }
    body.push().t(0, 0.334, 0.0405).rx(-0.3).sphere(0.0046, 0.0085, 0.0058, 7, 5).pop();   // nez
    body.col(skinD).push().t(0, 0.3275, 0.0438).sphere(0.0048, 0.0028, 0.003, 6, 3).pop();
    // yeux : blanc, iris, pupille ; paupières et sourcils
    for (const sx of [-1, 1]) {
      body.material('plain').col('#f3efe6').push().t(sx * 0.0145, 0.3435, 0.0378).sphere(0.006, 0.0046, 0.0035, 8, 5).pop();
      body.col(A.eyes || '#5b3b22').push().t(sx * 0.0145, 0.3433, 0.0407).sphere(0.0034, 0.0034, 0.0012, 8, 4).pop();
      body.col('#0e0a08').push().t(sx * 0.0145, 0.3433, 0.0417).sphere(0.0015, 0.0015, 0.0006, 6, 3).pop();
      body.col(skinD).push().t(sx * 0.0145, 0.3478, 0.0384).rz(sx * -0.08).box(0.012, 0.0014, 0.004).pop();
      body.col(shade(A.hair, 0.9)).push().t(sx * 0.0155, 0.3535, 0.0398).rz(sx * -0.12).box(0.014, 0.0024, 0.003).pop();
      if (f) body.col('#1a120c').push().t(sx * 0.0198, 0.3452, 0.0388).rz(sx * 0.5).box(0.0035, 0.001, 0.0015).pop(); // cils
    }
    // bouche
    body.col(f ? '#a9504a' : '#86483d').push().t(0, 0.3155, 0.0362).box(0.013, 0.0022, 0.003).pop();
    body.col(shade(skin, 0.8)).push().t(0, 0.3132, 0.0354).box(0.009, 0.0012, 0.0025).pop();
    // barbe de quelques jours (homme, sans lunettes d'aviateur)
    if (!f && !a && A.beard) { body.col(shade(A.hair, 1.0)); body.push().t(0, 0.316, 0.012).sphere(0.033, 0.022, 0.031, 12, 6).pop(); body.col(f ? '#b4524a' : '#8e4a3e').push().t(0, 0.315, 0.04).box(0.013, 0.0028, 0.004).pop(); }

    /* ---- cheveux ---- */
    body.material('cloth').col(A.hair);
    const hatted = !!A.hat;
    body.push().t(0, 0.353, -0.005).sphere(0.0445, 0.039, 0.0465, 14, 8).pop();             // calotte
    body.push().t(0, 0.335, -0.02).sphere(0.043, 0.04, 0.032, 12, 7).pop();                  // arrière du crâne
    for (const sx of [-1, 1]) body.push().t(sx * 0.039, 0.35, -0.002).sphere(0.007, 0.011, 0.013, 6, 5).pop(); // tempes
    if (!hatted) body.push().t(0, 0.371, 0.022).rx(0.5).sphere(0.03, 0.012, 0.022, 10, 5).pop(); // frange, mèche
    if (f) {
      if (A.hairStyle === 'bun') body.push().t(0, 0.37, -0.04).sphere(0.019, 0.017, 0.018, 10, 6).pop();
      else if (A.hairStyle === 'pony') { body.push().t(0, 0.345, -0.045).sphere(0.012, 0.012, 0.012, 7, 5).pop(); body.tube([[0, 0.345, -0.05], [0, 0.32, -0.062], [0, 0.29, -0.058], [0, 0.27, -0.05]], 0.012, 0.004, 8); }
      else { body.loft([{ p: [0, 0.345, -0.026], ry: 0.044, rz: 0.03 }, { p: [0, 0.31, -0.03], ry: 0.046, rz: 0.028 }, { p: [0, 0.285, -0.028], ry: 0.04, rz: 0.022 }, { p: [0, 0.272, -0.026], ry: 0.03, rz: 0.012 }], 12, { caps: false }); }
    } else if (a) body.push().t(0, 0.325, -0.016).sphere(0.047, 0.03, 0.04, 12, 6).pop();

    /* ---- couvre-chefs ---- */
    if (A.hat === 'ranger' || A.hat === 'fedora') {
      const ranger = A.hat === 'ranger', br = ranger ? 0.086 : 0.068;
      body.material('cloth').col(A.hatCol);
      // bord légèrement relevé sur les côtés
      body.push().t(0, 0.366, -0.004).loft([{ p: [0, 0, 0], ry: br, rz: br * 0.96 }, { p: [0, 0.004, 0], ry: br * 0.985, rz: br * 0.945 }, { p: [0, 0.0045, 0], ry: 0.001, rz: 0.001 }], 22).pop();
      body.push().t(0, 0.369, -0.004).loft([{ p: [0, 0, 0], ry: 0.046, rz: 0.048 }, { p: [0, 0.03, 0], ry: 0.042, rz: 0.044 }, { p: [0, ranger ? 0.043 : 0.038, 0], ry: ranger ? 0.03 : 0.025, rz: ranger ? 0.032 : 0.04 }, { p: [0, ranger ? 0.045 : 0.036, 0], ry: 0.001, rz: 0.001 }], 16).pop();
      if (!ranger) body.col(shade(A.hatCol, 0.8)).push().t(0, 0.405, 0.012).rx(-0.4).sphere(0.012, 0.004, 0.016, 8, 4).pop();
      body.col(ranger ? '#3a2a18' : '#24170e').push().t(0, 0.371, -0.004).cyl(0.0475, 0.0465, 0.009, 16, false).pop();
      if (ranger) body.material('metal').col('#d7b24e').push().t(0, 0.376, 0.044).sphere(0.005, 0.005, 0.002, 6, 4).pop();
    } else if (A.hat === 'cap') {
      body.material('cloth').col(A.hatCol);
      body.push().t(0, 0.358, -0.004).sphere(0.0475, 0.034, 0.049, 14, 6).pop();
      body.push().t(0, 0.364, 0.034).loft([{ p: [0, 0, 0], ry: 0.003, rz: 0.034 }, { p: [0, -0.004, 0.022], ry: 0.003, rz: 0.03 }, { p: [0, -0.008, 0.036], ry: 0.003, rz: 0.022 }], 12).pop();
      body.col(shade(A.hatCol, 0.75)).push().t(0, 0.391, -0.004).sphere(0.005, 0.003, 0.005, 6, 3).pop();
      body.material('plain').col('#f2ede0').push().t(0, 0.376, 0.044).rx(-0.5).box(0.018, 0.009, 0.002).pop();
    } else if (A.hat === 'aviator') {
      body.material('cloth').col(A.hatCol);
      body.push().t(0, 0.35, -0.004).sphere(0.0485, 0.047, 0.05, 14, 8).pop();
      for (const sx of [-1, 1]) body.push().t(sx * 0.043, 0.322, 0.002).sphere(0.01, 0.024, 0.02, 7, 5).pop();
      body.col('#e9dcc0'); for (const sx of [-1, 1]) body.push().t(sx * 0.04, 0.307, 0.004).sphere(0.009, 0.006, 0.016, 6, 4).pop();
      // lunettes relevées sur le front
      body.material('plain').col('#3a2a1c').push().t(0, 0.37, 0).cyl(0.0495, 0.0495, 0.006, 16, false).pop();
      body.material('metal').col('#8b8f93'); for (const sx of [-1, 1]) body.push().t(sx * 0.017, 0.372, 0.046).rx(1.25).cyl(0.0125, 0.0125, 0.009, 12, 'both').pop();
      body.material('glass').col('#a7cfdc'); for (const sx of [-1, 1]) body.push().t(sx * 0.017, 0.374, 0.0505).rx(1.25).cyl(0.0095, 0.0095, 0.002, 12, 'both').pop();
      // col en fourrure
      body.material('cloth').col('#e3d3b4').push().t(0, 0.282, -0.003).loft([{ p: [0, 0, 0], ry: 0.038, rz: 0.03 }, { p: [0, 0.012, 0], ry: 0.03, rz: 0.026 }], 14, { caps: false }).pop();
    }

    body.pop(); // fin de la tête

    /* ---- accessoires ---- */
    if (A.acc === 'radio') { body.material('plain').col('#2b2b2b').push().t(0.04, 0.155, 0.02).box(0.014, 0.03, 0.01).pop(); body.col('#111').push().t(0.044, 0.185, 0.02).cyl(0.002, 0.002, 0.018, 4).pop(); }
    if (A.acc === 'bag') {
      body.material('cloth').col('#6b4a2c').push().t(-0.053, 0.125, 0.006).box(0.024, 0.044, 0.05).pop();
      body.col('#5a3c22').push().t(-0.053, 0.162, 0.006).box(0.026, 0.008, 0.052).pop();
      body.col('#7b5636').tube([[0.046, 0.276, 0.004], [0.02, 0.255, 0.039], [-0.016, 0.205, 0.039], [-0.044, 0.165, 0.03]], 0.0045, 0.0045, 5);
      body.tube([[0.046, 0.276, 0.004], [0.02, 0.26, -0.034], [-0.02, 0.21, -0.034], [-0.048, 0.168, -0.02]], 0.0045, 0.0045, 5);
      body.col('#c46b3a').push().t(0, 0.288, 0.014).rx(-0.35).cone(0.022, 0.028, 8).pop();       // foulard
    }
    if (A.acc === 'stetho') {
      body.material('plain').col('#2c3236');
      body.tube([[-0.016, 0.292, 0.012], [-0.03, 0.27, 0.034], [-0.022, 0.235, 0.04], [-0.012, 0.215, 0.041]], 0.0033, 0.0033, 6);
      body.tube([[0.016, 0.292, 0.012], [0.03, 0.27, 0.034], [0.022, 0.24, 0.04], [0.008, 0.222, 0.041]], 0.0033, 0.0033, 6);
      body.material('metal').col('#b9bec2').push().t(-0.01, 0.21, 0.042).rx(1.4).cyl(0.007, 0.007, 0.003, 10, 'both').pop();
    }
    if (A.acc === 'bandana') {
      body.material('cloth').col('#c8a14a').push().t(0, 0.289, 0.002).loft([{ p: [0, 0, 0], ry: 0.022, rz: 0.021 }, { p: [0, 0.008, 0], ry: 0.019, rz: 0.019 }], 12, { caps: false }).pop();
      body.push().t(0, 0.282, 0.022).rx(-0.4).cone(0.016, 0.022, 6).pop();
      // sac à dos
      body.col('#7a5a36').push().t(0, 0.19, -0.04).box(0.06, 0.075, 0.03).pop();
      body.col('#5f4528').push().t(0, 0.262, -0.041).sphere(0.03, 0.01, 0.016, 10, 4).pop();
      body.col('#4b3a26'); for (const sx of [-1, 1]) body.tube([[sx * 0.026, 0.282, -0.012], [sx * 0.03, 0.27, 0.034], [sx * 0.03, 0.22, 0.037], [sx * 0.028, 0.19, 0.031]], 0.004, 0.004, 5);
    }
    if (A.acc === 'glasses') {
      body.push().t(0, HP, 0).s(HS).t(0, -HP, 0);
      body.material('metal').col('#1f1f1f');
      for (const sx of [-1, 1]) { body.push().t(sx * 0.0155, 0.343, 0.0445).rx(Math.PI / 2).cyl(0.0105, 0.0105, 0.002, 14, false).pop(); body.push().t(sx * 0.037, 0.345, 0.02).box(0.002, 0.002, 0.044).pop(); }
      body.push().t(0, 0.345, 0.045).box(0.01, 0.0018, 0.0018).pop();
      body.material('glass').col('#cfe2ea'); for (const sx of [-1, 1]) body.push().t(sx * 0.0155, 0.343, 0.0445).rx(Math.PI / 2).cyl(0.0098, 0.0098, 0.001, 14, 'both').pop();
      body.pop();
    }

    body.pop(); // fin du haut du corps

    /* ---- jambe (repère de la hanche, vers -y) ---- */
    const leg = new MB();
    leg.push().s(1, LK, 1);
    leg.material('cloth').col(bot).tube([[0, 0.004, 0], [0, -0.04, 0.002], [0, -0.075, 0.003], [0, -0.11, 0], [0, -0.132, -0.002]], f ? 0.0225 : 0.024, f ? 0.0135 : 0.0145, 10);
    leg.col(shade(bot, 0.88)).push().t(0, -0.075, 0.019).sphere(0.008, 0.006, 0.004, 6, 3).pop(); // genou
    if (A.cargo) leg.col(shade(bot, 0.85)).push().t(0, -0.05, 0).rz(0).t(0.021, 0, 0).box(0.006, 0.026, 0.02).pop();
    leg.pop();
    // chaussure : tige, semelle, bout arrondi
    leg.push().t(0, -DY, 0);
    leg.material('plain').col(shoe);
    if (A.boots) leg.push().t(0, -0.138, -0.001).cyl(0.0165, 0.016, 0.03, 10).pop();
    leg.push().t(0, -0.143, 0.004).sphere(0.0158, 0.012, 0.022, 10, 6).pop();
    leg.push().t(0, -0.146, 0.022).sphere(0.0148, 0.0095, 0.018, 10, 6).pop();
    leg.col(A.sole || '#1d1814').push().t(0, -0.155, 0.011).box(0.032, 0.005, 0.068).pop();
    if (A.laces) leg.col('#f2efe6').push().t(0, -0.137, 0.022).rx(-0.6).box(0.012, 0.003, 0.014).pop();
    leg.pop();

    const arm = new MB();
    armInto(arm);
    // outils tenus dans la main droite (repère du bras : la main est en y = -0,124)
    const hammer = new MB();
    hammer.material('wood').col('#8a6238').push().t(0, -0.124, 0.012).rx(Math.PI / 2).t(0, -0.01, 0).cyl(0.0055, 0.0065, 0.1, 6).pop();
    hammer.material('metal').col('#7d8186').push().t(0, -0.135, 0.095).box(0.05, 0.022, 0.022).pop();
    hammer.col('#5e6266').push().t(0.022, -0.135, 0.095).box(0.012, 0.026, 0.026).pop();
    const kit = new MB();
    kit.material('plain').col('#f2f2ee').push().t(0, -0.172, 0.014).box(0.062, 0.045, 0.032).pop();
    kit.col('#dadad4').push().t(0, -0.13, 0.014).box(0.02, 0.006, 0.006).pop();
    kit.col('#c8372d').push().t(0, -0.152, 0.031).box(0.022, 0.008, 0.002).pop().push().t(0, -0.161, 0.031).box(0.008, 0.026, 0.002).pop();
    const board = new MB();
    board.material('wood').col('#9a7348').push().t(0, -0.13, 0.034).rx(-1.0).box(0.06, 0.004, 0.08).pop();
    board.material('plain').col('#f4f1e6').push().t(0, -0.127, 0.035).rx(-1.0).box(0.05, 0.002, 0.065).pop();
    board.material('metal').col('#9a9c9e').push().t(0, -0.104, 0.05).rx(-1.0).box(0.024, 0.006, 0.01).pop();
    // hip : pivot des jambes ; shY : pivot du bras droit ; top : sommet de la tête (sans chapeau)
    return { body: body.finish(), leg: leg.finish(), arm: arm.finish(), hammer: hammer.finish(), kit: kit.finish(), board: board.finish(), sh, hip: 0.15 + DY, shY: 0.272 + DY, top: HP + DY + (0.386 - HP) * HS };
  };
  G.AVATAR_SCALE = 0.9; // même taille qu'un visiteur adulte (0,38)

  /* ------------------------------------------------------------------
     Hélicoptère de livraison (avant vers +x) et caisse
     ------------------------------------------------------------------ */
  G.heliMeshes = function () {
    const body = new MB();
    const white = '#e9e6dd', red = '#b8432d', dark = '#26282b';
    body.material('metal').col(white);
    body.loft([{ p: [-0.55, 0.32, 0], ry: 0.14, rz: 0.14 }, { p: [-0.25, 0.3, 0], ry: 0.28, rz: 0.26 }, { p: [0.15, 0.3, 0], ry: 0.3, rz: 0.27 }, { p: [0.42, 0.26, 0], ry: 0.24, rz: 0.22 }, { p: [0.58, 0.22, 0], ry: 0.1, rz: 0.1 }], 14);
    body.col(red).loft([{ p: [-0.3, 0.2, 0], ry: 0.282, rz: 0.262 }, { p: [0.3, 0.2, 0], ry: 0.272, rz: 0.252 }], 14, { caps: false });
    // poutre de queue, dérive et stabilisateur
    body.col(white).push().t(-0.5, 0.36, 0).rz(Math.PI / 2 + 0.06).cyl(0.07, 0.035, 1.05, 8).pop();
    body.col(red).push().t(-1.5, 0.36, 0).box(0.2, 0.32, 0.02).pop();
    body.col(white).push().t(-1.42, 0.42, 0).box(0.14, 0.015, 0.36).pop();
    // mât du rotor, carénage moteur
    body.col('#cfcac0').push().t(-0.12, 0.52, 0).sphere(0.22, 0.09, 0.15, 10, 5).pop();
    body.material('metal').col(dark).push().t(-0.05, 0.56, 0).cyl(0.025, 0.025, 0.12, 6).pop();
    // patins
    for (const s of [-1, 1]) {
      body.col(dark).push().t(0.05, 0.0, s * 0.27).rz(Math.PI / 2).t(0, -0.55, 0).cyl(0.018, 0.018, 1.1, 6).pop();
      for (const x of [-0.25, 0.3]) body.push().t(x, 0.0, s * 0.27).rx(s * 0.35).cyl(0.014, 0.014, 0.17, 5).pop();
    }
    // verrière
    const glass = new MB();
    glass.material('glass').col('#7fa8b8');
    glass.push().t(0.36, 0.33, 0).sphere(0.26, 0.2, 0.25, 12, 7).pop();
    glass.push().t(0.0, 0.36, 0.27).box(0.3, 0.12, 0.01).pop();
    glass.push().t(0.0, 0.36, -0.27).box(0.3, 0.12, 0.01).pop();
    // rotors
    const rotor = new MB();
    rotor.material('metal').col(dark);
    rotor.push().t(0, 0, 0).cyl(0.05, 0.05, 0.03, 8, 'both').pop();
    for (let k = 0; k < 4; k++) rotor.push().ry(k * Math.PI / 2).t(0.62, 0.012, 0).box(1.22, 0.012, 0.07).pop();
    const tail = new MB();
    tail.material('metal').col(dark);
    for (let k = 0; k < 2; k++) tail.push().rz(k * Math.PI / 2).box(0.03, 0.34, 0.012).pop();
    // caisse en bois cerclée de métal
    const crate = new MB();
    crate.material('wood').col('#a07848').box(0.62, 0.5, 0.62);
    crate.material('metal').col('#55595e');
    for (const y of [0.06, 0.42]) crate.push().t(0, y, 0).box(0.64, 0.04, 0.64).pop();
    crate.material('wood').col('#7b5a34');
    for (const s of [-1, 1]) crate.push().t(s * 0.315, 0.07, 0).rx(0.68).box(0.01, 0.62, 0.05).pop();
    crate.material('plain').col('#e8c547').push().t(0, 0.2, 0.312).box(0.2, 0.12, 0.004).pop();
    const cable = new MB();
    cable.material('plain').col('#2a2a2a').push().t(0, -1, 0).box(0.012, 1, 0.012).pop();
    return { body: body.finish(), glass: glass.finish(), rotor: rotor.finish(), tail: tail.finish(), crate: crate.finish(), cable: cable.finish() };
  };

  /* Échafaudage autour d'un chantier (repère local 0..w × 0..d, hauteur hgt). */
  G.scaffoldMesh = function (w, d, hgt) {
    const mb = new MB();
    mb.material('metal').col('#8d9196');
    const posts = [];
    const nx = Math.max(2, Math.round(w / 1.6) + 1), nz = Math.max(2, Math.round(d / 1.6) + 1);
    for (let i = 0; i < nx; i++) { const x = 0.15 + (w - 0.3) * i / (nx - 1); posts.push([x, 0.15], [x, d - 0.15]); }
    for (let k = 1; k < nz - 1; k++) { const z = 0.15 + (d - 0.3) * k / (nz - 1); posts.push([0.15, z], [w - 0.15, z]); }
    for (const [x, z] of posts) mb.push().t(x, 0, z).cyl(0.025, 0.025, hgt, 5).pop();
    const levels = Math.max(1, Math.round(hgt / 0.45));
    for (let l = 1; l <= levels; l++) {
      const y = hgt * l / levels;
      mb.material('metal').col('#8d9196');
      mb.push().t(w / 2, y, 0.15).box(w - 0.3, 0.025, 0.025).pop().push().t(w / 2, y, d - 0.15).box(w - 0.3, 0.025, 0.025).pop();
      mb.push().t(0.15, y, d / 2).box(0.025, 0.025, d - 0.3).pop().push().t(w - 0.15, y, d / 2).box(0.025, 0.025, d - 0.3).pop();
      mb.material('wood').col(l % 2 ? '#b0874f' : '#9c7646');
      mb.push().t(w / 2, y + 0.02, 0.15).box(w - 0.3, 0.02, 0.16).pop().push().t(w / 2, y + 0.02, d - 0.15).box(w - 0.3, 0.02, 0.16).pop();
    }
    // bâches et panneau de chantier
    mb.material('cloth').col('#d9792d').push().t(0.15, hgt * 0.5, d / 2).box(0.01, hgt * 0.5, d - 0.4).pop();
    mb.material('plain').col('#f2c230').push().t(w / 2, 0, -0.05).box(0.4, 0.28, 0.02).pop();
    mb.col('#1e1e1e').push().t(w / 2, 0.08, -0.062).box(0.3, 0.04, 0.004).pop();
    return mb.finish();
  };

  /* ------------------------------------------------------------------
     Passerelle entre deux enclos : tablier surélevé à parois vitrées,
     piliers (jamais sur les allées), rampes dans chaque enclos et
     portiques à chaque entrée. deckY : hauteur absolue du tablier.
     ------------------------------------------------------------------ */
  /* ------------------------------------------------------------------
     Passerelles d'observation : escaliers aux deux bouts, tablier vitré
     au-dessus des enclos, piliers et lampadaires.
     ------------------------------------------------------------------ */
  G.skyDeckY = function (game, world, r) {
    let top = 0;
    for (const id of r.encs) { const b = game.buildings[id]; if (b) top = Math.max(top, world.buildingHeight(b)); }
    return top + C.skywalk.height;
  };
  /* Profil de l'escalier (même formule que game.skyLift) : s = distance à la clôture. */
  G.skyProfile = (s) => s < 0 ? U.clamp((s + 0.5) / 0.5, 0, 1) * 0.45 : Math.min(1, 0.45 + 0.55 * s / 0.6);
  G.skyInto = function (mb, glass, r, world, game, out) {
    const L = r.len, half = 0.42, D = G.skyDeckY(game, world, r);
    const toWorld = (u, v) => r.dir === 'x' ? [r.x + u, r.y + 0.5 + v] : [r.x + 0.5 - v, r.y + u];
    const ground = (u, v) => { const p = toWorld(u, v || 0); return world.heightAt(p[0], p[1]); };
    const Y = (u) => { const k = Math.min(G.skyProfile(u), G.skyProfile(L - u)); const gr = ground(u); return gr + (D - gr) * k; };
    mb.push();
    if (r.dir === 'x') mb.t(r.x, 0, r.y + 0.5); else mb.t(r.x + 0.5, 0, r.y).ry(-Math.PI / 2);
    // escaliers : marches, flancs pleins, mains courantes
    const stairs = (a, b) => {
      const N = 10, du = (b - a) / N;
      mb.material('wood');
      for (let j = 0; j < N; j++) {
        const u0 = a + j * du, u1 = u0 + du, top = Y(du > 0 ? u1 : u0);
        mb.col(j % 2 ? '#8a6545' : '#7b583a').push().t((u0 + u1) / 2, top - 0.025, 0).box(Math.abs(du) + 0.012, 0.05, half * 2).pop();
      }
      mb.col('#5a4030');
      const lo = Math.min(ground(a), ground(b)) - 0.05;
      for (const s of [-1, 1]) {
        const pa = [a, lo, s * half], pb = [b, lo, s * half], pc = [b, Y(b) - 0.04, s * half], pd = [a, Y(a) - 0.04, s * half];
        if ((s > 0) === (b > a)) mb.face(pa, pb, pc, pd); else mb.face(pb, pa, pd, pc);
      }
      mb.material('metal').col('#3f474c');
      for (const s of [-1, 1]) {
        const pts = [];
        for (let k = 0; k <= 6; k++) { const u = a + (b - a) * k / 6; pts.push([u, Y(u) + 0.55, s * (half + 0.02)]); }
        mb.tube(pts, 0.016, 0.016, 4);
        for (const k of [0, 3, 6]) { const u = a + (b - a) * k / 6; mb.push().t(u, Y(u), s * (half + 0.02)).box(0.03, 0.55, 0.03).pop(); }
      }
    };
    stairs(-0.5, 0.6);
    stairs(L + 0.5, L - 0.6);
    // tablier
    const d0 = 0.6, d1 = L - 0.6, DL = d1 - d0;
    if (DL > 0) {
      mb.material('wood').col('#8a6545').push().t((d0 + d1) / 2, D - 0.045, 0).box(DL + 0.02, 0.09, half * 2).pop();
      mb.col('#6f5036');
      for (let u = d0 + 0.2; u < d1; u += 0.4) mb.push().t(u, D + 0.001, 0).box(0.02, 0.002, half * 2 - 0.04).pop();
      mb.material('metal').col('#4a5257');
      for (const s of [-1, 1]) mb.push().t((d0 + d1) / 2, D - 0.16, s * (half - 0.03)).box(DL + 0.04, 0.14, 0.07).pop();
      const n = Math.max(2, Math.round(DL / 0.55));
      for (const s of [-1, 1]) {
        mb.material('metal').col('#3f474c');
        for (let i = 0; i <= n; i++) mb.push().t(d0 + DL * i / n, D, s * half).box(0.035, 0.6, 0.035).pop();
        mb.push().t((d0 + d1) / 2, D + 0.6, s * half).box(DL + 0.03, 0.035, 0.07).pop();
        glass.push(); glass.m = G.m4.copy(mb.m); glass.material('glass').col('#bfe0ea');
        if (s > 0) glass.face([d0, D + 0.04, s * half], [d1, D + 0.04, s * half], [d1, D + 0.58, s * half], [d0, D + 0.58, s * half]);
        else glass.face([d1, D + 0.04, s * half], [d0, D + 0.04, s * half], [d0, D + 0.58, s * half], [d1, D + 0.58, s * half]);
        glass.pop();
      }
      // piliers tous les deux mètres, lampadaires tous les quatre
      for (let u = 1.5, k = 0; u < L - 1; u += 2, k++) {
        mb.material('stone').col('#a9a59b');
        for (const s of [-1, 1]) { const g = ground(u, s * (half - 0.12)); mb.push().t(u, g - 0.05, s * (half - 0.12)).cyl(0.07, 0.09, D - 0.2 - g + 0.05, 8).pop(); }
        mb.material('metal').col('#4a5257').push().t(u, D - 0.28, 0).box(0.1, 0.09, half * 2).pop();
        if (k % 2 === 0) {
          const s = k % 4 === 0 ? 1 : -1;
          mb.material('metal').col('#2f3438').push().t(u, D + 0.6, s * half).cyl(0.02, 0.02, 0.35, 5).pop();
          mb.material('emissive').col('#ffe6a8').push().t(u, D + 0.97, s * half).sphere(0.04, 0.05, 0.04, 6, 4).pop();
          const p = toWorld(u, s * half);
          out.lights.push([p[0], D + 0.97, p[1], 1.8]);
        }
      }
    }
    mb.pop();
    return D;
  };

  G.linkDeckY = function (game, world, l) {
    const A = game.buildings[l.a], B = game.buildings[l.b], K = C.links;
    let top = Math.max(A ? world.buildingHeight(A) : 0, B ? world.buildingHeight(B) : 0);
    for (let y = l.y; y < l.y + l.h; y++) for (let x = l.x; x < l.x + l.w; x++) for (const f of [0.2, 0.5, 0.8]) top = Math.max(top, world.heightAt(x + f, y + f));
    return top + K.clearance;
  };
  G.linkInto = function (mb, glass, l, world, game, out) {
    const K = C.links, ax = game.linkAxis(l), L = ax.a1 - ax.a0, half = l.dir === 'x' ? l.h / 2 - 0.1 : l.w / 2 - 0.1;
    const A = game.buildings[l.a], B = game.buildings[l.b];
    const hA = A ? world.buildingHeight(A) : 0, hB = B ? world.buildingHeight(B) : 0;
    const Yd = G.linkDeckY(game, world, l);
    // repère local : x le long de la passerelle (0 = clôture du premier enclos), z en travers
    const toWorld = (u, v) => l.dir === 'x' ? [ax.a0 + u, ax.c + v] : [ax.c - v, ax.a0 + u];
    const ground = (u, v) => { const p = toWorld(u, v); return world.heightAt(p[0], p[1]); };
    mb.push();
    if (l.dir === 'x') mb.t(ax.a0, 0, ax.c); else mb.t(ax.c, 0, ax.a0).ry(-Math.PI / 2);
    const portal = (u, base) => {
      const top = (L ? Yd : base) + 1.05;
      mb.material('metal').col('#3f474c');
      for (const s of [-1, 1]) {
        const g = ground(u, s * (half + 0.08));
        mb.push().t(u, g, s * (half + 0.08)).box(0.09, top - g, 0.09).pop();
      }
      mb.push().t(u, top, 0).box(0.12, 0.1, half * 2 + 0.3).pop();
      mb.material('plain').col('#3d7a4a').push().t(u, top - 0.2, 0).box(0.04, 0.16, 0.7).pop();
      mb.material('emissive').col('#ffe2a0');
      for (const s of [-1, 1]) mb.push().t(u, top + 0.1, s * (half + 0.08)).sphere(0.03, 0.03, 0.03, 5, 3).pop();
      const p = toWorld(u, 0);
      out.lights.push([p[0], top + 0.1, p[1], 1.5]);
    };
    if (!L) {
      // simple porte entre deux enclos qui se touchent
      const g = Math.max(hA, hB);
      portal(0, g);
      mb.material('stone').col('#9a968c').push().t(0, g - 0.02, 0).box(0.3, 0.05, half * 2).pop();
      mb.pop();
      return out;
    }
    // tablier et poutres latérales
    mb.material('wood').col('#8a6545').push().t(L / 2, Yd - 0.08, 0).box(L + 0.08, 0.08, half * 2).pop();
    mb.material('wood').col('#6f5036');
    for (let u = 0.25; u < L; u += 0.5) mb.push().t(u, Yd + 0.001, 0).box(0.02, 0.002, half * 2 - 0.05).pop();
    mb.material('metal').col('#4a5257');
    for (const s of [-1, 1]) mb.push().t(L / 2, Yd - 0.2, s * half).box(L + 0.1, 0.14, 0.08).pop();
    // parois : montants, mains courantes et verre
    const n = Math.max(2, Math.round(L / 0.55));
    for (const s of [-1, 1]) {
      for (let i = 0; i <= n; i++) mb.push().t(L * i / n, Yd, s * half).box(0.04, 0.62, 0.04).pop();
      mb.push().t(L / 2, Yd + 0.62, s * half).box(L + 0.04, 0.035, 0.06).pop();
      mb.push().t(L / 2, Yd + 0.31, s * half).box(L, 0.018, 0.02).pop();
      glass.push(); glass.m = G.m4.copy(mb.m); glass.material('glass').col('#bfe0ea');
      if (s > 0) glass.face([0, Yd + 0.04, s * half], [L, Yd + 0.04, s * half], [L, Yd + 0.6, s * half], [0, Yd + 0.6, s * half]);
      else glass.face([L, Yd + 0.04, s * half], [0, Yd + 0.04, s * half], [0, Yd + 0.6, s * half], [L, Yd + 0.6, s * half]);
      glass.pop();
    }
    // piliers : aux extrémités et tous les 3 m, jamais au milieu d'une allée
    const posts = [0.3, L - 0.3];
    for (let u = 3; u < L - 1; u += 3) posts.push(u);
    for (const u of posts) {
      const onPath = [-1, 1].some((s) => { const p = toWorld(u, s * (half - 0.15)); return game.isPath(Math.floor(p[0]), Math.floor(p[1])); });
      if (onPath) continue;
      mb.material('stone').col('#a9a59b');
      for (const s of [-1, 1]) { const g = ground(u, s * (half - 0.15)); mb.push().t(u, g - 0.05, s * (half - 0.15)).cyl(0.09, 0.11, Yd - 0.2 - g + 0.05, 8).pop(); }
      mb.material('metal').col('#4a5257').push().t(u, Yd - 0.3, 0).box(0.12, 0.1, half * 2).pop();
    }
    // rampes (une dans chaque enclos)
    const ramp = (u0, u1, h0, h1) => {
      mb.material('wood').col('#7d5c3e');
      const lo = Math.min(h0, h1) - 0.04;
      // dessus incliné, flancs et face haute
      mb.face([u0, h0, half], [u1, h1, half], [u1, h1, -half], [u0, h0, -half]);
      mb.col('#5f4530');
      mb.face([u0, lo, half], [u1, lo, half], [u1, h1, half], [u0, h0, half]);
      mb.face([u1, lo, -half], [u0, lo, -half], [u0, h0, -half], [u1, h1, -half]);
      const hi = h0 > h1 ? u0 : u1, hy = Math.max(h0, h1);
      if (hi === u1) mb.face([u1, lo, half], [u1, lo, -half], [u1, hy, -half], [u1, hy, half]);
      else mb.face([u0, lo, -half], [u0, lo, half], [u0, hy, half], [u0, hy, -half]);
      // garde-corps le long de la pente
      mb.material('metal').col('#3f474c');
      for (const s of [-1, 1]) {
        mb.tube([[u0, h0 + 0.55, s * half], [u1, h1 + 0.55, s * half]], 0.018, 0.018, 4);
        for (const u of [u0, (u0 + u1) / 2, u1]) { const y = h0 + (h1 - h0) * (u - u0) / (u1 - u0); mb.push().t(u, y, s * half).box(0.035, 0.56, 0.035).pop(); }
      }
    };
    ramp(-K.ramp, 0, hA + 0.01, Yd);
    ramp(L, L + K.ramp, Yd, hB + 0.01);
    portal(0, hA);
    portal(L, hB);
    mb.pop();
    return out;
  };
})();
