// Modelos "Medalhão LED": recriação do "V1 - CÍRCULO LED" do After Effects.
// Arquivo independente: só acrescenta itens à lista de modelos (window.__logo3d.TEMPLATES), sem alterar o app.
// Tudo é feito com camadas normais do app, então salvar, abrir, editar e exportar funcionam como em qualquer logo.
(() => {
  const app = window.__logo3d;
  if (!app || !Array.isArray(app.TEMPLATES)) return;

  const GROUP = 'Medalhão LED (estilo After)';
  const FACE = 0.145;       // onde fica a face do disco (metade da espessura)
  const FRONT = 0.25;       // até onde a logo sai para a frente e para o verso
  const SAFE_RADIUS = 0.72; // a logo cabe neste círculo, dentro da moldura
  const LOGO_BEVEL = 0.02;

  const status = (msg) => { const el = document.querySelector('#status'); if (el) el.textContent = msg; };
  const newId = () => 'med' + Math.random().toString(36).slice(2, 10);

  // A logo atravessa o disco e aparece legível dos dois lados com uma camada só.
  const throughDepth = (scale) => +(2 * (FRONT / scale - LOGO_BEVEL)).toFixed(3);
  const logoBase = (scale) => ({
    scale, depth: throughDepth(scale), twoSided: true,
    bevel: true, bevelSize: 0.008, bevelThick: LOGO_BEVEL, bevelSeg: 4,
    sideColor: '#c4c9d2', metal: 1, rough: 0.12, clearcoat: 0,
    shine: true, shineInt: 0.35, shineWidth: 0.2,
  });

  function medallion(s) {
    const metal = newId();
    const ring = (name, z) => ({
      kind: 'shape', shape: 'Anel', name, ringWidth: 0.07, matLink: metal, z,
      depth: 0.105, bevel: true, bevelSize: 0.02, bevelThick: 0.02, bevelSeg: 6,
    });
    return [
      // um material só para as peças de metal: mudou aqui, muda a moldura inteira
      { kind: 'material', id: metal, name: 'Metal da moldura',
        faceColor: s.metal, faceMetal: 1, faceRough: 0.2, faceClearcoat: 0.15, faceGradient: 0,
        sideColor: s.metal, metal: 1, rough: 0.2, clearcoat: 0 },
      { kind: 'shape', shape: 'Círculo', name: 'Disco', scale: 0.95,
        depth: +(2 * (FACE / 0.95 - 0.01)).toFixed(3), bevel: true, bevelSize: 0.005, bevelThick: 0.01, bevelSeg: 2,
        faceColor: s.face, faceGradient: 0.35, faceMetal: 0.1, faceRough: 0.32, faceClearcoat: 1,
        sideColor: '#0b0c10', metal: 0.4, rough: 0.5,
        shine: true, shineColor: '#dfe6f5', shineInt: s.sweep, shineWidth: 0.32 },
      // duas metades com um vão no meio: é nesse vão que a fita de LED fica embutida
      ring('Moldura frente', 0.0975),
      ring('Moldura verso', -0.0975),
      { kind: 'shape', shape: 'Anel', name: 'Filete', scale: 0.9, ringWidth: 0.012, matLink: metal,
        depth: +(2 * (FACE + 0.004) / 0.9).toFixed(3), bevel: false },
      { kind: 'led', name: 'Fita de LED', ledRadius: 0.985, ledCount: 120, ledSize: 0.036, ledGlow: 0.35,
        ledBright: 0.95, ledPattern: 'Gradiente', ledSpeed: 1, ledBase: false,
        ledC1: s.led[0], ledC2: s.led[1], ledC3: s.led[2] },
    ];
  }

  // Recorta a imagem em volta da parte visível, com a logo exatamente no meio, e calcula o tamanho.
  // O centro precisa estar na própria imagem: o verso é a frente girada, então um deslocamento sairia dobrado lá.
  // Usa as mesmas regras do app: transparência; se não houver, diferença para a cor do canto.
  function centerLogo(img, src) {
    const k = Math.min(1, 400 / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(2, Math.round(img.naturalWidth * k)), h = Math.max(2, Math.round(img.naturalHeight * k));
    const ctx = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h).data;
    let opaque = true;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 250) { opaque = false; break; }
    const seen = (i) => (opaque
      ? (Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2])) * 3
      : d[i + 3]) >= 128;
    const pts = [];
    let x0 = w, x1 = 0, y0 = h, y1 = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!seen((y * w + x) * 4)) continue;
      pts.push(x, y);
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (!pts.length) return { img, src, scale: SAFE_RADIUS, opaque };
    const cx = (x0 + x1 + 1) / 2, cy = (y0 + y1 + 1) / 2;
    let r = 0;
    for (let i = 0; i < pts.length; i += 2) r = Math.max(r, Math.hypot(pts[i] + 0.5 - cx, pts[i + 1] + 0.5 - cy));
    const margin = 0.03 * Math.max(x1 - x0, y1 - y0) + 2;
    const cw = x1 - x0 + 1 + 2 * margin, ch = y1 - y0 + 1 + 2 * margin; // tamanho do recorte, na medida reduzida
    const q = Math.min(1 / k, 2000 / Math.max(cw, ch));                  // volta à resolução original (até 2000 px)
    const out = Object.assign(document.createElement('canvas'), { width: Math.round(cw * q), height: Math.round(ch * q) });
    const o = out.getContext('2d');
    if (opaque) { o.fillStyle = `rgb(${d[0]},${d[1]},${d[2]})`; o.fillRect(0, 0, out.width, out.height); }
    o.drawImage(img, out.width / 2 - cx * q, out.height / 2 - cy * q, w * q, h * q);
    const scale = +Math.min(4, SAFE_RADIUS / Math.max(r * 2 / Math.max(cw, ch), 0.05)).toFixed(3);
    const cut = out.toDataURL('image/png');
    return loadImage(cut).then((i) => ({ img: i, src: cut, scale, opaque }));
  }

  // Remove pela própria lista de camadas do app, para ele limpar tudo do jeito dele.
  function removeLayer(id) {
    const i = app.layers.findIndex((l) => l.p.id === id);
    if (i >= 0) document.querySelectorAll('#layers .layer')[i]?.querySelector('button')?.click();
  }

  const readFile = (file) => new Promise((ok, fail) => {
    const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = fail; r.readAsDataURL(file);
  });
  const loadImage = (src) => new Promise((ok, fail) => {
    const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src;
  });

  async function placeLogo(file, placeholderId) {
    try {
      const src = await readFile(file), m = await centerLogo(await loadImage(src), src);
      app.addLayer({
        ...logoBase(m.scale), name: file.name.replace(/\.[^.]+$/, ''),
        faceMetal: 0.25, faceRough: 0.3, faceClearcoat: 1,
      }, m.img, m.src);
      const logo = app.layers[app.layers.length - 1];
      removeLayer(placeholderId);
      app.select(logo);
      status(m.opaque
        ? 'Logo aplicada, mas a imagem não tem fundo transparente. Use "✂ Remover fundo" no painel da camada.'
        : 'Logo aplicada nos dois lados do medalhão. Se diminuir muito a logo, aumente a "Profundidade" dela.');
    } catch (e) {
      console.error(e);
      status('Não consegui abrir esta imagem. Tente um PNG com fundo transparente.');
    }
  }

  function pickLogo(placeholderId) {
    const input = Object.assign(document.createElement('input'), {
      type: 'file', accept: 'image/png,image/webp,image/jpeg,image/svg+xml',
    });
    input.onchange = () => input.files[0] && placeLogo(input.files[0], placeholderId);
    input.click();
  }

  const model = (name, icon, style) => ({
    group: GROUP, name, icon,
    layers: () => {
      const id = newId();
      pickLogo(id); // se cancelar a escolha, fica o texto, que também pode ser editado
      return [...medallion(style), {
        ...logoBase(0.62), kind: 'text', id, name: 'SUA LOGO', text: 'SUA\nLOGO', font: 'Anton',
        faceColor: style.text, faceMetal: 1, faceRough: 0.16, faceClearcoat: 0.3, faceGradient: 0,
      }];
    },
  });

  app.TEMPLATES.unshift(
    model('Ouro e preto + sua logo', '🏅', { metal: '#f0b429', face: '#07080a', text: '#f4c862', sweep: 0.12, led: ['#19ff2e', '#ffe600', '#ff1a1a'] }),
    model('Cromado e vermelho + sua logo', '🔴', { metal: '#dfe3ea', face: '#8f1216', text: '#f4c862', sweep: 0.18, led: ['#19ff2e', '#ffe600', '#ff1a1a'] }),
    model('Cromado e azul + sua logo', '🔵', { metal: '#dfe3ea', face: '#0a2a6b', text: '#eef2f8', sweep: 0.18, led: ['#00e5ff', '#2a5bff', '#c026ff'] }),
  );
})();
