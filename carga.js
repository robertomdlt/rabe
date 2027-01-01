// Pantalla de carga con los megas y los ficheros de verdad y el pueblo levantándose casa a casa.
// Este archivo se usa dos veces: en la página (cuenta lo que llega) y como hilo aparte (dibuja), para que nada se pare mientras el pueblo se monta.
// El dibujo sale de los mismos datos que el pueblo (casas.json, calles.json y mundo.json): no hay plano copiado que se quede viejo.
(() => {
  const PLACA = '#0e1d47', LINEA = '127,155,216', ORO = '#f5b800', CAL = '#f3eddf';
  const menos = (a, b, k) => a + (b - a) * k, tope = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  // ------------------------------------------------------------------ el dibujo
  function crea(lienzo, base, quieto, laTorre) {
    const g = lienzo.getContext('2d', { alpha: false }); if (!g) throw new Error('sin dibujo');
    let W = 1, H = 1, D = 1, barra = null, titulo = 0, meta = 0, sube = 0, visto = 0, fin = 0, vivo = true, ant = 0, desde = 0, llega = 0;
    let partes = [], arboles = [], calles = [], rios = [], lindes = [], cx = 0, cy = 0, radio = 230, torre = null, cola = 0;
    const tinta = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v, a) => Math.round(tope(menos(a, v, .9) * k, 0, 255)); return `rgb(${f(n >> 16, 40)},${f(n >> 8 & 255, 60)},${f(n & 255, 120)})`; };
    const LX = -.55, LY = -.83; // de dónde viene la luz
    const esColor = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);

    function prepara(C, V, M) {
      const xs = [], ys = [];
      for (const c of C) for (const p of c.p) {
        if (p.no || !p.l || p.l.length < 3) continue; const P = p.l.map(l => [l[1], l[2]]), n = P.length; let A = 0, mx = 0, my = 0;
        for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; mx += a[0] / n; my += a[1] / n; }
        const sg = A > 0 ? 1 : -1, alt = (p.alt || 3) + (p.base || 0); xs.push(mx); ys.push(my);
        // la cumbrera: el eje largo de la planta, recortado por las puntas
        let sxx = 0, syy = 0, sxy = 0; for (const [x, y] of P) { sxx += (x - mx) ** 2; syy += (y - my) ** 2; sxy += (x - mx) * (y - my); }
        const an = .5 * Math.atan2(2 * sxy, sxx - syy), ux = Math.cos(an), uy = Math.sin(an); let L = 0, T = 0; for (const [x, y] of P) { L = Math.max(L, Math.abs((x - mx) * ux + (y - my) * uy)); T = Math.max(T, Math.abs((y - my) * ux - (x - mx) * uy)); }
        const te = p.tej || {}, llano = /plan|terraza|llan/.test(te.tipo || ''), corta = /cuatro|pabell/.test(te.tipo || '') ? Math.max(0, L - T) : L, lomo = llano ? 0 : Math.min(4, T * Math.tan((te.pendiente || 16) * Math.PI / 180));
        const S = P.map(([x, y]) => { const k = tope((x - mx) * ux + (y - my) * uy, -corta, corta); return [mx + ux * k, my + uy * k]; });
        let otra = '#cdbf9f'; const color = w => { const b = w?.bandas; for (let i = b?.length - 1; i >= 0; i--) if (esColor(b[i].color)) return b[i].color; return null; };
        for (const l of p.l) { const k = color(c.w?.[l[0]]); if (k) { otra = k; break; } }
        const teja = esColor(te.color) ? te.color : '#a5735a', caras = [];
        for (let i = 0; i < n; i++) {
          const a = P[i], b = P[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = dy / l * sg, ny = -dx / l * sg, luz = Math.max(0, nx * LX + ny * LY), w = c.w?.[p.l[i][0]];
          const V = []; if (p.l[i][3] !== 'm') for (const h of w?.huecos || []) if (h.w > .4 && h.h > .4 && h.x >= 0 && h.x + h.w <= l + .1 && h.y + h.h < alt) V.push([h.x / l, h.y, h.w / l, h.h, h.t !== 'porton' && (Math.round(h.x * 31 + h.y * 17 + a[0] * 7) % 3 === 0)]);
          caras.push({ a, b, nx, ny, pared: tinta(color(w) || otra, .66 + .42 * luz), techo: tinta(teja, .8 + .38 * luz), V, dentro: p.l[i][3] === 'm' });
        }
        const o = { x: mx, y: my, P, S, caras, alt, lomo, tapa: tinta(teja, 1), nace: 0, k: 0, torre: c.n === laTorre && p === c.p[0] };
        if (o.torre) torre = o; partes.push(o);
      }
      const orden = a => [...a].sort((p, q) => p - q), q = (a, f) => orden(a)[Math.floor(f * (a.length - 1))]; cx = q(xs, .5); cy = q(ys, .5);
      radio = q(partes.map(o => Math.hypot(o.x - cx, o.y - cy)), .86) * 1.02;
      partes.sort((a, b) => a.torre - b.torre || Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y)); partes.forEach((o, i) => { o.va = o.torre ? .93 : .05 + .83 * i / partes.length; });
      const lejos = radio * 1.9, traza = (p, w) => { let l = 0; const m = [0]; for (let i = 1; i < p.length; i++) m.push(l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { p, w, m, l }; };
      calles = (V.ejes || []).map(e => traza(e.p, e.w || 4)); rios = (V.rios || []).map(r => traza(r.p.filter((_, i) => i % 3 === 0 || i === r.p.length - 1), 6));
      lindes = (M.cierres || []).concat(V.mas || []).map(k => k.p).filter(p => Array.isArray(p) && Array.isArray(p[0]));
      arboles = (V.arboles || []).filter(a => Math.hypot(a.x - cx, a.y - cy) < lejos).map((a, i) => ({ x: a.x, y: a.y, alto: a.alto || 5, r: tope((a.copa || 3) / 2, .8, 4), va: .8 + .15 * ((i * 37) % 101) / 101, nace: 0, k: 0, arbol: 1 }));
      llega = ant;
    }
    const pide = u => fetch(base + u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
    Promise.all([pide('mundo/casas.json'), pide('mundo/calles.json'), pide('mundo/mundo.json')]).then(a => { if (vivo) prepara(...a); }).catch(() => { /* sin plano queda la barra */ });

    function pinta(t) {
      const dt = Math.min(.1, (t - ant) / 1000 || 0); ant = t; if (!desde) desde = t;
      // el avance: persigue al de verdad y, si algo tarda, sigue acercándose muy despacio sin pasarse
      const goal = fin ? 1 : Math.min(.985, meta + .04 * (1 - Math.exp(-(t - sube) / 16000))); visto = Math.max(visto, visto + (goal - visto) * (1 - Math.exp(-dt * (fin ? 5 : 2.4)))); if (fin && visto > .996) visto = 1;
      g.setTransform(D, 0, 0, D, 0, 0); const f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#0a1534'); f.addColorStop(.55, '#16306b'); f.addColorStop(1, '#0a1534'); g.fillStyle = f; g.fillRect(0, 0, W, H);
      const alto = H > W, px = alto ? W * .5 : W * .64, py = alto ? (titulo || H * .6) * .56 : (titulo || H * .6) * .62, cabe = alto ? Math.max(W * .62, (titulo || 0) * .62) : Math.min(W * .5, H * .95);
      const z = menos(3, 1.3, visto ** .7 * (3 - 2 * visto ** .7) * visto ** .7), s = cabe / radio * z, va = quieto ? .5 : .5 + (t - desde) / 1000 * .035, ca = Math.cos(va), sa = Math.sin(va), sp = .6, cp = .8;
      const ox = cx * .35 * visto, oy = cy * .35 * visto, X = (x, y) => px + ((x - ox) * ca - (y - oy) * sa) * s, Y = (x, y, h) => py - ((x - ox) * sa + (y - oy) * ca) * s * sp - h * s * cp;
      if (partes.length) {
        const q = tope((t - llega) / 2600), ir = q * q * (3 - 2 * q);
        const suelo = g.createRadialGradient(px, py / sp, 0, px, py / sp, radio * 1.75 * s); suelo.addColorStop(0, 'rgba(72,108,190,.5)'); suelo.addColorStop(.6, 'rgba(56,88,165,.3)'); suelo.addColorStop(1, 'rgba(56,88,165,0)');
        g.save(); g.scale(1, sp); g.fillStyle = suelo; g.fillRect(0, 0, W, H / sp); g.restore();
        g.lineJoin = g.lineCap = 'round';
        const linea = (c, k) => { const hasta = c.l * k; g.moveTo(X(c.p[0][0], c.p[0][1]), Y(c.p[0][0], c.p[0][1], 0)); for (let i = 1; i < c.p.length; i++) { const a = c.p[i - 1], b = c.p[i], r = c.m[i] <= hasta ? 1 : (hasta - c.m[i - 1]) / (c.m[i] - c.m[i - 1] || 1); if (r <= 0) break; const x = menos(a[0], b[0], r), y = menos(a[1], b[1], r); g.lineTo(X(x, y), Y(x, y, 0)); } };
        for (const c of rios) { g.beginPath(); linea(c, ir); g.strokeStyle = '#3f6cc0'; g.lineWidth = Math.max(1.5, c.w * s); g.stroke(); g.setLineDash([5 * s, 16 * s]); g.lineDashOffset = -t / 1000 * 5 * s; g.strokeStyle = 'rgba(190,212,255,.5)'; g.lineWidth = Math.max(.6, .9 * s); g.stroke(); g.setLineDash([]); }
        g.strokeStyle = 'rgba(150,176,232,.42)'; for (const c of calles) { g.beginPath(); linea(c, ir); g.lineWidth = Math.max(1, c.w * s * .85); g.stroke(); }
        g.beginPath(); for (const p of lindes) p.forEach((v, i) => g[i ? 'lineTo' : 'moveTo'](X(v[0], v[1]), Y(v[0], v[1], 0))); g.strokeStyle = `rgba(${LINEA},${.3 * ir})`; g.lineWidth = .7; g.stroke();
        // el plano de lo que falta por levantar
        g.beginPath(); for (const o of partes) if (o.k < 1) { o.P.forEach((v, i) => g[i ? 'lineTo' : 'moveTo'](X(v[0], v[1]), Y(v[0], v[1], 0))); g.closePath(); } g.fillStyle = `rgba(14,29,71,${.45 * ir})`; g.fill(); g.strokeStyle = `rgba(196,214,255,${.6 * ir})`; g.lineWidth = .9; g.stroke();
        // a quién le toca nacer: unas pocas por imagen, para que se vean subir aunque llegue todo de golpe
        let hueco = fin ? 14 : 3; if (q > .55) while (hueco-- && cola < partes.length && partes[cola].va <= visto) partes[cola++].nace = t; hueco = fin ? 30 : 6; if (q > .55) for (const a of arboles) if (!a.nace && a.va <= visto) { a.nace = t; if (!--hueco) break; }
        const L = []; for (const l of [partes, arboles]) for (const o of l) if (o.nace) { const k = quieto ? 1 : tope((t - o.nace) / (o.torre ? 1100 : 850)); o.k = k; o.e = k >= 1 ? 1 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; o.d = o.x * sa + o.y * ca; const u = X(o.x, o.y), v = Y(o.x, o.y, 0); if (u > -90 && u < W + 90 && v > -60 && v < H + 160) L.push(o); }
        L.sort((a, b) => b.d - a.d); const luces = tope((s - 1) / .7), cara = (a, b, c, d) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); g.fill(); };
        for (const o of L) {
          if (o.arbol) { const r = o.r * s * o.e, u = X(o.x, o.y), v = Y(o.x, o.y, o.alto * .62 * o.e); if (r > .4) { g.fillStyle = '#2f5b4a'; g.beginPath(); g.arc(u, v, r, 0, 7); g.fill(); g.fillStyle = '#5f8f63'; g.beginPath(); g.arc(u - r * .25, v - r * .28, r * .62, 0, 7); g.fill(); } continue; }
          const h = o.alt * o.e, hl = h + o.lomo * o.e, n = o.caras.length;
          if (o.k < 1) { g.beginPath(); o.P.forEach((v, i) => { const e = 1 + .5 * o.k, x = o.x + (v[0] - o.x) * e, y = o.y + (v[1] - o.y) * e; g[i ? 'lineTo' : 'moveTo'](X(x, y), Y(x, y, 0)); }); g.closePath(); g.strokeStyle = `rgba(245,184,0,${(1 - o.k) * .9})`; g.lineWidth = 1.6; g.stroke(); }
          const B = o.P.map(p => [X(p[0], p[1]), Y(p[0], p[1], 0)]), al = h * s * cp;
          for (let i = 0; i < n; i++) { const c = o.caras[i]; if (c.nx * sa + c.ny * ca >= 0) continue; const a = B[i], b = B[(i + 1) % n]; g.fillStyle = c.pared; cara(a, b, [b[0], b[1] - al], [a[0], a[1] - al]);
            if (luces > 0 && c.V.length && o.k > .7) { g.globalAlpha = luces * tope((o.k - .7) / .3); for (const w of c.V) { const x0 = menos(a[0], b[0], w[0]), y0 = menos(a[1], b[1], w[0]), x1 = menos(a[0], b[0], w[0] + w[2]), y1 = menos(a[1], b[1], w[0] + w[2]), d = w[1] * s * cp, e = (w[1] + w[3]) * s * cp; g.fillStyle = w[4] ? '#ffd483' : '#2b3146'; cara([x0, y0 - d], [x1, y1 - d], [x1, y1 - e], [x0, y0 - e]); } g.globalAlpha = 1; } }
          if (!o.lomo) { g.beginPath(); B.forEach((b, i) => g[i ? 'lineTo' : 'moveTo'](b[0], b[1] - al)); g.closePath(); g.fillStyle = o.tapa; g.fill(); continue; }
          const R = o.S.map(p => [X(p[0], p[1]), Y(p[0], p[1], hl)]); for (const delante of [0, 1]) for (let i = 0; i < n; i++) { const c = o.caras[i]; if ((c.nx * sa + c.ny * ca < 0 ? 1 : 0) !== delante) continue; const j = (i + 1) % n; g.fillStyle = g.strokeStyle = c.techo; g.lineWidth = .5; cara([B[i][0], B[i][1] - al], [B[j][0], B[j][1] - al], R[j], R[i]); g.stroke(); }
        }
        // la cigüeña da vueltas y, cuando el pueblo está listo, se posa en la torre
        if (torre && !quieto && q >= 1) {
          const baja = tope((visto - .985) / .015) * (torre.k >= 1 ? 1 : 0), w = t / 1000 * .55, lado = { x: torre.x + Math.cos(w) * 34, y: torre.y + Math.sin(w) * 34, h: 40 + Math.sin(w * 1.7) * 3 }; posa += ((baja ? 1 : 0) - posa) * (1 - Math.exp(-dt * 3.2));
          const x = menos(lado.x, torre.x, posa), y = menos(lado.y, torre.y, posa), h = menos(lado.h, torre.alt + torre.lomo + 1.2, posa), dx = -Math.sin(w), dy = Math.cos(w), a = Math.sin(t / 150) * .55 * (1 - posa) + .12, e = 1 - posa * .72, m = 1.5, P = (d, l, z) => { const u = x + (dx * d - dy * l) * m, v = y + (dy * d + dx * l) * m; return [X(u, v), Y(u, v, h + z * m)]; }, tri = (col, ...p) => { g.fillStyle = col; g.beginPath(); p.forEach((v, i) => g[i ? 'lineTo' : 'moveTo'](v[0], v[1])); g.closePath(); g.fill(); };
          for (const l of [-1, 1]) { tri('#fff', P(1, 0, 0), P(.7, l * 2.2 * e, 2.2 * a), P(-.9, l * 2 * e, 2 * a), P(-.9, 0, 0)); tri('#151b2c', P(.7, l * 2.2 * e, 2.2 * a), P(-.1, l * 4 * e, 3.6 * a), P(-.9, l * 2 * e, 2 * a)); }
          const c = P(2.6, 0, .3), k = P(-1.7, 0, 0), i = P(4, 0, .15); g.lineCap = 'round'; g.strokeStyle = '#fff'; g.lineWidth = Math.max(1.2, .75 * m * s); g.beginPath(); g.moveTo(...k); g.lineTo(...c); g.stroke(); g.strokeStyle = '#ff6a3d'; g.lineWidth = Math.max(.8, .3 * m * s); g.beginPath(); g.moveTo(...c); g.lineTo(...i); g.stroke();
        }
      }
      const de = Math.min(H * .7, Math.max(0, (titulo || H * .6) - 90)), o = g.createLinearGradient(0, de, 0, H); o.addColorStop(0, 'rgba(8,16,42,0)'); o.addColorStop(tope(150 / (H - de)), 'rgba(8,16,42,.8)'); o.addColorStop(1, 'rgba(8,16,42,.96)'); if (!alto) { const l = g.createLinearGradient(0, 0, W * .62, 0); l.addColorStop(0, 'rgba(8,16,42,.8)'); l.addColorStop(1, 'rgba(8,16,42,0)'); g.fillStyle = l; g.fillRect(0, 0, W, H); } g.fillStyle = o; g.fillRect(0, de, W, H - de);
      if (barra) { // la barra es la flecha amarilla del Camino, que va avanzando
        const [bx, by, bw, bh] = barra, y = by + bh / 2, x1 = bx + bw - 62, l = x1 - bx - 6, x = bx + 3 + l * visto; g.lineCap = 'round'; g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.moveTo(bx + 3, y); g.lineTo(x1, y); g.stroke();
        g.strokeStyle = ORO; g.beginPath(); g.moveTo(bx + 3, y); g.lineTo(x, y); g.stroke();
        if (!quieto && x - bx > 20) { g.save(); g.beginPath(); g.rect(bx, y - 3, x - bx, 6); g.clip(); const m = bx - 50 + ((t / 1500) % 1) * (x - bx + 100), b = g.createLinearGradient(m - 45, 0, m + 45, 0); b.addColorStop(0, 'rgba(255,255,255,0)'); b.addColorStop(.5, 'rgba(255,255,255,.75)'); b.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = b; g.fillRect(bx, y - 3, x - bx, 6); g.restore(); }
        g.strokeStyle = ORO; g.lineWidth = 5; g.lineJoin = 'round'; const p = x + 3 + (quieto ? 0 : Math.sin(t / 260) * 1.5); g.beginPath(); g.moveTo(p - 8, y - 8); g.lineTo(p, y); g.lineTo(p - 8, y + 8); g.stroke();
        g.fillStyle = '#fff'; g.font = '700 21px Georgia, "Times New Roman", serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(Math.floor(visto * 100 + .001) + ' %', bx + bw, y + 1);
      }
    }
    let posa = 0, ult = 0; const sig = self.requestAnimationFrame ? f => self.requestAnimationFrame(f) : f => setTimeout(() => f(performance.now()), 30);
    const rueda = t => { if (!vivo) return; sig(rueda); if (t - ult < 24) return; ult = t; pinta(t); };
    sig(rueda);
    return m => {
      if (m.w) { W = m.w; H = m.h; D = m.d; barra = m.barra; titulo = m.titulo; lienzo.width = Math.round(W * D); lienzo.height = Math.round(H * D); }
      if (m.p > meta) { meta = m.p; sube = performance.now(); } if (m.fin) { fin = 1; barra = null; } if (m.para) vivo = false;
    };
  }

  if (typeof document === 'undefined') { // hilo aparte
    let manda = null; self.onmessage = e => { const m = e.data; try { if (m.lienzo) manda = crea(m.lienzo, m.base, m.quieto, m.torre); manda?.(m); } catch { self.postMessage('no'); } };
    return;
  }

  // ------------------------------------------------------------------ la cuenta, en la página
  const $ = s => document.querySelector(s), Q = new URLSearchParams(location.search), aqui = document.currentScript.src, origen = new URL('./', aqui).href;
  const lee = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  // qué pueblo: el de la portada va escrito en la página; otro (?pueblo=…) trae su ficha de su carpeta
  const DE_CASA = window.PUEBLO, ID = (Q.get('pueblo') || DE_CASA.id).replace(/[^\w-]/g, ''), otro = ID !== DE_CASA.id, BASE = otro ? `pueblos/${ID}/` : '';
  const ficha = otro ? fetch(BASE + 'ficha.json').then(r => { if (!r.ok) throw new Error(`no hay ningún pueblo «${ID}»`); return r.json(); }) : Promise.resolve(DE_CASA);
  ficha.catch(() => {});
  const TOTAL = otro ? {} : window.TOTAL || {}, vistos = new Map(), acaba = [];
  const nivel = () => { const N = ['baja', 'media', 'alta'], q = Q.get('calidad'); if (N.includes(q)) return q; const g = lee(ID + '-calidad') || {}; if (N.includes(g.e)) return g.e; if (N.includes(g.n) && Date.now() - g.t < 6048e5) return g.n; return Q.has('movil') || matchMedia('(pointer: coarse)').matches || innerWidth < 760 ? (navigator.deviceMemory <= 2 ? 'baja' : 'media') : 'alta'; };
  let T = TOTAL[nivel()] || [1, 1], bytes = 0, red = 0, obra = 0, manda = () => {}, listo = false, mapa = null, hilo = null;
  const aMedias = new Map();
  const mb = b => (b / 1e6).toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  function cuenta() {
    const n = vistos.size, b = bytes + [...aMedias.values()].reduce((a, v) => a + v, 0), e = $('#cuentaCarga'); if (!T || !e) return; const N = Math.max(T[0], n), B = listo ? b : Math.max(T[1], b), hecho = listo || n >= T[0] || obra > .3 && b > T[1] * .985;
    e.textContent = hecho ? `${mb(b)} MB y ${n} ficheros, ${red < bytes * .1 ? 'ya guardados de otra visita' : 'todo descargado'}` : `${mb(b)} de ${mb(B)} MB, ${n} de ${N} ficheros`;
    const p = listo ? 1 : .7 * Math.min(1, b / B) + .3 * obra; manda({ p }); $('#barra').setAttribute('aria-valuenow', Math.round(p * 100));
  }
  const apunta = l => { for (const r of l) { if (!r.name.startsWith(origen)) continue; const u = r.name.slice(origen.length).replace(/[?#].*$/, ''); if (!u || vistos.has(u) || listo) continue; const b = r.encodedBodySize || 0; vistos.set(u, b); bytes += b; if (r.transferSize) red += b; aMedias.delete(u); } cuenta(); };
  try { performance.setResourceTimingBufferSize?.(1500); new PerformanceObserver(l => apunta(l.getEntries())).observe({ type: 'resource', buffered: true }); } catch { T = null; }

  function mide() {
    const r = $('#barra').getBoundingClientRect(); if (!r.width) return; manda({ titulo: $('#portada h1').getBoundingClientRect().top, w: innerWidth, h: innerHeight, d: Math.min(devicePixelRatio || 1, 2), barra: [r.left, r.top, r.width, r.height] });
  }
  function dibuja(F) {
    if (Q.has('foto')) return; const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, pon = () => { mapa?.remove(); mapa = document.createElement('canvas'); mapa.id = 'mapaCarga'; mapa.setAttribute('aria-hidden', 'true'); $('#portada').prepend(mapa); };
    const solo = () => { hilo?.terminate(); hilo = null; pon(); try { manda = crea(mapa, origen + BASE, quieto, F.torre); } catch { mapa.remove(); mapa = null; return; } mide(); cuenta(); }; // navegadores sin dibujo aparte
    pon(); if (!mapa.transferControlToOffscreen || !window.Worker) return solo();
    try { hilo = new Worker(aqui); const o = mapa.transferControlToOffscreen(); hilo.onmessage = hilo.onerror = solo; hilo.postMessage({ lienzo: o, quieto, base: origen + BASE, torre: F.torre }, [o]); manda = m => hilo?.postMessage(m); mide(); } catch { solo(); }
    addEventListener('resize', mide); document.fonts?.ready.then(mide); new ResizeObserver(mide).observe($('#barra')); new ResizeObserver(mide).observe($('#portada'));
  }
  const apaga = () => { manda({ para: 1 }); hilo?.terminate(); hilo = null; manda = () => {}; mapa?.remove(); mapa = null; removeEventListener('resize', mide); };
  addEventListener('pueblo-dentro', () => setTimeout(apaga, 700), { once: true });

  window.carga = {
    obra(f, t) { obra = Math.max(obra, f); if (t) $('#estado').textContent = t; cuenta(); },
    fin() { cuenta(); listo = true; cuenta(); manda({ p: 1, fin: 1 }); setTimeout(() => { mapa?.classList.add('fuera'); setTimeout(apaga, 1100); }, 1900); for (const f of acaba) f(); },
    fallo() { apaga(); $('#cuentaCarga').hidden = $('#barra').hidden = true; },
    lista: () => [...vistos], // para sacar los totales: herramientas/totales.mjs
    id: ID, base: BASE, ficha,
    // el programa viene en varios ficheros y son los más gordos: se cuentan según llegan y luego se arranca desde lo ya guardado
    async trae(u) {
      const G = otro ? {} : window.PROGRAMA || {};
      await Promise.all(Object.entries(G).map(async ([f, [red, lleno]]) => {
        try {
          const r = await fetch(new URL(f, document.baseURI)); if (!r.ok || !r.body) return; let d = 0; const l = r.body.getReader();
          for (;;) { const { done, value } = await l.read(); if (done) break; d += value.length; if (!vistos.has(f)) { aMedias.set(f, red * Math.min(1, d / lleno)); cuenta(); } }
        } catch { /* lo intenta el arranque normal */ }
      }));
      import(new URL(u, document.baseURI).href).catch(e => { console.error(e); this.fallo(); $('#estado').textContent = 'No se ha podido abrir el pueblo. Comprueba la conexión y vuelve a cargar la página.'; });
    },
  };
  if (otro) ficha.then(dibuja, () => {}); else dibuja(DE_CASA);
  cuenta();
})();
