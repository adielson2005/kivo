/*
 * Reels v2 (1080x1920, 60 fps). Tudo é Web Animations com atraso fixo + um pouco de cálculo por
 * quadro (boca do mascote, piscar, câmera), então qualquer instante sai igual com window.__seek(t).
 * Tempos: linha.json (frases e palavras da narração) -> window.__LINHA; volume da voz por quadro ->
 * window.__ENV; mascote em camadas (mesmo desenho do app) -> window.__MASCOTE.
 */
(() => {
  const LINHA = window.__LINHA;
  const ENV = window.__ENV || [];
  const M = window.__MASCOTE;
  const FPS = LINHA.fps;
  const TOTAL = LINHA.total;
  const S = {};
  const D = {};
  for (const l of LINHA.linhas) {
    S[l.id] = l.start;
    D[l.id] = l.dur;
  }
  const END = (id) => S[id] + D[id];

  const E = {
    out: 'cubic-bezier(.16,1,.3,1)',
    inOut: 'cubic-bezier(.65,0,.35,1)',
    back: 'cubic-bezier(.34,1.56,.64,1)',
    soft: 'cubic-bezier(.22,1,.36,1)',
    in: 'cubic-bezier(.7,0,.84,0)',
    lin: 'linear',
  };
  const $ = (sel) => document.querySelector(sel);
  let seed = 7;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  function el(tag, cls, parent, style = {}, html = '') {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    Object.assign(node.style, style);
    if (html) node.innerHTML = html;
    parent.appendChild(node);
    return node;
  }
  function play(node, frames, at, dur, ease = E.out, fill = 'both', extra = {}) {
    return node.animate(frames, { delay: at * 1000, duration: Math.max(1, dur * 1000), easing: ease, fill, ...extra });
  }
  const show = (node, at, dur = 0.55, from = { opacity: 0, transform: 'translateY(50px)' }, ease = E.out) =>
    play(node, [from, { opacity: 1, transform: 'none' }], at, dur, ease);
  const hide = (node, at, dur = 0.35, to = { opacity: 0, transform: 'translateY(-40px)' }) =>
    play(node, [{ opacity: 1, transform: 'none' }, to], at, dur, E.in, 'forwards');
  const popIn = (node, at, rot = 0) =>
    play(node, [
      { opacity: 0, transform: `scale(.3) rotate(${rot - 14}deg)` },
      { opacity: 1, transform: `scale(1.06) rotate(${rot + 2}deg)`, offset: 0.65 },
      { opacity: 1, transform: `scale(1) rotate(${rot}deg)` },
    ], at, 0.6, E.soft);
  const popOut = (node, at, rot = 0) =>
    play(node, [{ opacity: 1, transform: `scale(1) rotate(${rot}deg)` }, { opacity: 0, transform: `scale(.5) rotate(${rot}deg)` }], at, 0.28, E.in, 'forwards');
  /** Entrada com movimento e fade (nada aparece antes da hora, mesmo fora da tela). */
  const rise = (node, at, dur, from, ease = E.back) =>
    play(node, [{ opacity: 0, transform: from }, { opacity: 1, offset: 0.18 }, { opacity: 1, transform: 'none' }], at, dur, ease);
  /** Flutuar sem parar (também pode ser buscado no tempo). */
  const float = (node, dx, dy, period, offset = 0) =>
    node.animate([{ translate: '0 0' }, { translate: `${dx}px ${dy}px` }], {
      duration: period * 1000, iterations: Infinity, direction: 'alternate', easing: E.inOut, delay: -offset * 1000,
    });

  // ------------------------------------------------------------------ mascote falante
  const mascots = [];
  const MOUTH = `<svg viewBox="0 0 200 240" xmlns="http://www.w3.org/2000/svg">
    <path class="smile" d="M89 116 Q100 126 111 116" fill="none" stroke="#D6E3FF" stroke-width="5.5" stroke-linecap="round"/>
    <g class="open" style="transform-box: fill-box; transform-origin: 50% 20%">
      <path d="M88 113 Q100 111 112 113 Q111 130 100 131 Q89 130 88 113 Z" fill="#D6E3FF"/>
      <ellipse cx="100" cy="125" rx="6.5" ry="3.6" fill="#FF7A2F" opacity=".9"/>
    </g></svg>`;

  /**
   * Mascote em camadas: sombra, braços de trás, corpo, cabeça (+ olhos e boca), acessórios,
   * braços da frente e efeitos. A boca segue a voz; os olhos piscam; a cabeça balança ao falar.
   */
  function mascot(parent, { pose, face = 'happy', h = 600, x = 0, y = 0, flip = false, wave = false, bounce = 0 }) {
    const w = (h * 200) / 240;
    const box = el('div', 'mascot', parent, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
    const body = el('div', 'layer', box, { transform: flip ? 'scaleX(-1)' : '' });
    const inner = el('div', 'layer', body, { transformOrigin: '50% 95%' });
    const P = M.poses[pose];
    const layer = (svg, parentNode = inner) => el('div', 'ml', parentNode, {}, svg);
    layer(P.shadow, body);
    const back = P.back.map((s) => layer(s));
    layer(P.body);
    const head = el('div', 'ml', inner, { transformOrigin: '50% 58%' });
    layer(P.head, head);
    const eyes = layer(M.eyes[face], head);
    eyes.style.transformOrigin = '50% 40%';
    const mouth = layer(MOUTH, head);
    layer(P.props);
    const front = P.front.map((s) => layer(s));
    const extras = P.extras ? layer(P.extras) : null;
    // Pivô do braço que acena: ombro direito (136, 148) no viewBox 200x240.
    for (const a of front) a.style.transformOrigin = `${(136 / 200) * 100}% ${(148 / 240) * 100}%`;
    for (const a of back) a.style.transformOrigin = `${(64 / 200) * 100}% ${(148 / 240) * 100}%`;
    const m = { box, inner, head, eyes, open: mouth.querySelector('.open'), smile: mouth.querySelector('.smile'), front, back, extras, wave, bounce, phase: rand() * 6 };
    mascots.push(m);
    return m;
  }

  function updateMascots(t) {
    const f = Math.min(ENV.length - 1, Math.max(0, Math.round(t * FPS)));
    const v = ENV[f] || 0;
    for (const m of mascots) {
      const k = m.phase;
      // Respira e balança a cabeça um pouco mais quando fala.
      const bob = Math.sin((t + k) * 2.4) * 5;
      const hop = m.bounce ? -Math.abs(Math.sin((t + k) * 5.2)) * m.bounce : 0;
      m.inner.style.transform = `translateY(${bob + hop}px) rotate(${Math.sin((t + k) * 1.3) * 1.2}deg)`;
      m.head.style.transform = `rotate(${Math.sin((t + k) * 5.5) * 3.2 * v + Math.sin((t + k) * 1.7) * 1.5}deg) translateY(${-v * 6}px)`;
      // Boca: abre com o volume da voz.
      const open = Math.min(1, v * 1.25);
      m.open.style.transform = `scaleY(${Math.max(0.02, open)}) scaleX(${0.75 + 0.25 * open})`;
      m.open.style.opacity = open > 0.06 ? '1' : '0';
      m.smile.style.opacity = open > 0.06 ? '0' : '1';
      // Pisca a cada ~3 s.
      const cycle = ((t + k) * 1000) % 3200;
      m.eyes.style.transform = cycle < 110 ? `scaleY(${0.12 + (Math.abs(cycle - 55) / 55) * 0.88})` : 'none';
      for (const a of m.front) a.style.transform = `rotate(${m.wave ? Math.sin((t + k) * 8) * 14 : Math.sin((t + k) * 2) * 3}deg)`;
      for (const a of m.back) a.style.transform = `rotate(${Math.sin((t + k) * 2.2) * 3}deg)`;
      if (m.extras) m.extras.style.transform = `translateY(${Math.sin((t + k) * 4) * 4}px)`;
    }
    return v;
  }

  // ------------------------------------------------------------------ ícones
  const ICON = {
    code: '<svg width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/></svg>',
    game: '<svg width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 12h4M8 10v4"/><circle cx="15" cy="13" r="1" fill="currentColor"/><circle cx="18" cy="11" r="1" fill="currentColor"/><path d="M17.3 5H6.7a4 4 0 0 0-4 3.6c0 .1-.7 6.5-.7 7.3a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.4-1.4a2 2 0 0 1 1.4-.6h4.4a2 2 0 0 1 1.4.6l1.4 1.4c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-.8-.7-7.2-.7-7.3A4 4 0 0 0 17.3 5z"/></svg>',
    bulb: '<svg width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6M10 22h4"/></svg>',
    trophy: '<svg width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.7V17c0 .6-.5 1-1 1.2C7.8 18.8 7 20.2 7 22M14 14.7V17c0 .6.5 1 1 1.2 1.2.5 2 2 2 3.8M18 2H6v7a6 6 0 0 0 12 0V2z"/></svg>',
    speaker: '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>',
    book: '<svg width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="#0B1533" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2z"/><path d="M22 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z"/></svg>',
    phone: '<svg width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="#0B1533" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/></svg>',
  };
  const iconTile = (parent, name, x, y, bg, fg, size = 170, rot = 0) =>
    el('div', 'abs', parent, {
      left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${size}px`, borderRadius: `${size * 0.3}px`, background: bg, color: fg,
      display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 24px 50px rgba(0,0,0,.35)', rotate: `${rot}deg`,
    }, ICON[name]);

  // ------------------------------------------------------------------ fundo
  const shapes = $('#shapes');
  [
    { c: '#FF7A2F', s: 480, x: 760, y: -140, o: 0.13 },
    { c: '#2F6BFF', s: 680, x: -300, y: 1160, o: 0.16 },
    { c: '#19B39E', s: 280, x: 840, y: 1560, o: 0.1 },
    { c: '#7FA2FF', s: 200, x: 60, y: 160, o: 0.08 },
  ].forEach((b, k) => {
    const node = el('div', 'shape', shapes, { width: `${b.s}px`, height: `${b.s}px`, left: `${b.x}px`, top: `${b.y}px`, background: b.c, opacity: b.o });
    float(node, k % 2 ? 70 : -60, k % 2 ? -80 : 70, 6 + k * 1.7, k);
  });
  play($('#dots-rect'), [{ transform: 'translate(0,0)' }, { transform: 'translate(54px, 162px)' }], 0, TOTAL, E.lin);
  play($('#bg-orange'), [{ clipPath: 'circle(0% at 50% 30%)' }, { clipPath: 'circle(150% at 50% 30%)' }], S.sonho - 0.5, 0.8, E.inOut);
  play($('#bg-orange'), [{ clipPath: 'circle(150% at 50% 35%)' }, { clipPath: 'circle(0% at 50% 35%)' }], S.apoio - 0.45, 0.75, E.inOut, 'forwards');

  const scenes = $('#scenes');
  const scene = () => el('div', 'layer', scenes);

  // ------------------------------------------------------------------ A · gancho
  {
    const sc = scene();
    const out = S.marca - 0.32;
    const sun = el('div', 'shape', sc, { width: '820px', height: '820px', left: '130px', top: '300px', background: '#13214A' });
    play(sun, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], -0.25, 0.9, E.out);
    play(sun, [{ opacity: 1 }, { opacity: 0 }], S.marca, 0.2, E.lin, 'forwards');
    const flash = el('div', 'shape', sc, { width: '820px', height: '820px', left: '130px', top: '300px', background: '#FF7A2F' });
    play(flash, [{ transform: 'scale(0)' }, { transform: 'scale(3.4)' }], out - 0.05, 0.4, E.in, 'both');
    play(flash, [{ opacity: 1 }, { opacity: 0 }], S.marca + 0.02, 0.3, E.lin, 'forwards');
    const m = mascot(sc, { pose: 'wave', face: 'joy', h: 820, x: 198, y: 330, wave: true });
    rise(m.box, -0.3, 0.85, 'translateY(700px) scale(.55) rotate(10deg)');
    play(m.box, [{ transform: 'none', opacity: 1 }, { transform: 'scale(1.5) translateY(-60px)', opacity: 0 }], out, 0.32, E.in, 'forwards');
    [['code', 90, 400, '#2F6BFF', '#FBF9F4', -10], ['game', 830, 360, '#FF7A2F', '#0B1533', 8],
      ['bulb', 70, 900, '#FBF9F4', '#0B1533', 6], ['trophy', 840, 880, '#19B39E', '#06231F', -6]].forEach(([n, x, y, bg, fg, r], k) => {
      const tile = iconTile(sc, n, x, y, bg, fg, 170, r);
      popIn(tile, S.gancho + 0.35 + k * 0.22, 0);
      float(tile, k % 2 ? 10 : -12, k % 2 ? -18 : 16, 1.6 + k * 0.3, k);
      popOut(tile, out - 0.08 + k * 0.03, 0);
    });
  }

  // ------------------------------------------------------------------ B · marca
  {
    const sc = scene();
    const at = S.marca;
    const out = S.aulas - 0.45;
    const wrap = el('div', 'abs center-x', sc, { top: '560px' });
    const logo = el('img', '', wrap, { width: '900px' });
    logo.src = 'marca/kivo-lab-horizontal-dark.svg';
    play(logo, [{ clipPath: 'inset(0 100% 0 0)', transform: 'scale(.86)', filter: 'blur(12px)' }, { clipPath: 'inset(0 0% 0 0)', transform: 'scale(1)', filter: 'blur(0)' }], at - 0.02, 0.7, E.out);
    play(logo, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.25)', filter: 'blur(10px)' }], out, 0.32, E.in, 'forwards');
    for (let k = 0; k < 16; k += 1) {
      const ray = el('div', 'abs', sc, { left: '196px', top: '636px', width: '140px', height: '12px', borderRadius: '6px',
        background: k % 3 === 0 ? '#FF7A2F' : '#7FA2FF', transformOrigin: '-70px 6px' });
      play(ray, [
        { transform: `rotate(${k * 22.5}deg) translateX(0) scaleX(0)`, opacity: 1 },
        { transform: `rotate(${k * 22.5}deg) translateX(140px) scaleX(1)`, opacity: 1, offset: 0.5 },
        { transform: `rotate(${k * 22.5}deg) translateX(300px) scaleX(0)`, opacity: 0 },
      ], at + 0.05, 0.75, E.out);
    }
    const tag = el('div', 'abs center-x', sc, { top: '790px', fontWeight: 700, fontSize: '50px', color: '#7FA2FF' }, 'Tecnologia se aprende fazendo.');
    show(tag, at + 0.4, 0.55);
    hide(tag, out, 0.3);
  }

  // ------------------------------------------------------------------ celular (C a E)
  const phoneWrap = el('div', 'abs', scenes, { left: '70px', top: '230px', width: '404px', height: '873px' });
  const phone = el('div', 'phone', phoneWrap, { left: '0', top: '0', transform: 'scale(.72)', transformOrigin: '0 0' });
  const screen = el('div', 'screen', phone);
  const shots = {};
  for (const name of ['aula-explica', 'jogo-bug', 'jogo-memoria', 'dicionario-idiomas']) {
    const img = el('img', '', screen);
    img.src = `telas/${name}.png`;
    shots[name] = img;
    if (name !== 'aula-explica') img.style.transform = 'translateX(100%)';
  }
  const swap = (from, to, at) => {
    play(shots[to], [{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], at, 0.55, E.inOut);
    play(shots[from], [{ transform: 'translateX(0)', filter: 'brightness(1)' }, { transform: 'translateX(-35%)', filter: 'brightness(.55)' }], at, 0.55, E.inOut, 'forwards');
  };
  rise(phoneWrap, S.aulas - 0.4, 0.95, 'translateY(1400px) rotate(10deg)', E.out);
  play(phoneWrap, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(1500px) rotate(-12deg)', opacity: 0 }], S.voz - 0.45, 0.55, E.in, 'forwards');
  float(phone, 0, -14, 1.9);
  swap('aula-explica', 'jogo-bug', S.jogos - 0.25);
  swap('jogo-bug', 'jogo-memoria', S.jogos + 1.9);
  swap('jogo-memoria', 'dicionario-idiomas', S.dicionario - 0.25);

  /** Mascote do lado do celular: entra, fala e sai. */
  const sideMascot = (pose, face, at, out, opts = {}) => {
    const sc = scene();
    const m = mascot(sc, { pose, face, h: 440, x: 640, y: 690, ...opts });
    rise(m.box, at, 0.6, 'translateX(520px) rotate(14deg)');
    play(m.box, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(160px) scale(.7)', opacity: 0 }], out, 0.28, E.in, 'forwards');
    return sc;
  };

  // ------------------------------------------------------------------ C · aulas
  {
    const sc = sideMascot('thumbsUp', 'happy', S.aulas - 0.1, S.jogos - 0.4);
    const out = S.jogos - 0.45;
    [['<span style="color:#FF7A2F">4 min</span><small>por aula</small>', 540, 300, -4],
      ['Linguagem<br>simples', 590, 470, 3],
      ['Exemplos do<br>dia a dia', 520, 650, -3]].forEach(([html, x, y, rot], k) => {
      const c = el('div', 'chip', sc, { left: `${x}px`, top: `${y}px` }, html);
      popIn(c, S.aulas + 0.9 + k * 0.45, rot);
      float(c, 0, -10, 1.4 + k * 0.2, k);
      popOut(c, out + k * 0.04, rot);
    });
  }

  // ------------------------------------------------------------------ D · jogos
  {
    const sc = sideMascot('laptop', 'focus', S.jogos - 0.15, S.dicionario - 0.4);
    const out = S.dicionario - 0.45;
    [['Lógica', '#E0A800', '#0B1533', 560, 300, -5], ['Programação', '#2F6BFF', '#FBF9F4', 520, 460, 4], ['Inteligência<br>artificial', '#7C5CFF', '#FBF9F4', 560, 610, -3]]
      .forEach(([txt, bgc, fg, x, y, rot], k) => {
        const p = el('div', 'chip', sc, { left: `${x}px`, top: `${y}px`, background: bgc, color: fg }, txt);
        popIn(p, S.jogos + 1.0 + k * 0.5, rot);
        float(p, 0, -10, 1.3 + k * 0.2, k);
        popOut(p, out + k * 0.04, rot);
      });
  }

  // ------------------------------------------------------------------ E · dicionário
  {
    const sc = sideMascot('think', 'curious', S.dicionario - 0.15, S.voz - 0.4);
    const out = S.voz - 0.45;
    [['algorithm', 'Inglês'], ['algoritmo', 'Espanhol'], ['algorithme', 'Francês'], ['算法', 'Mandarim']].forEach(([w, lang], k) => {
      const c = el('div', 'chip', sc, { left: `${530 + (k % 2) * 60}px`, top: `${250 + k * 118}px`, fontSize: '38px', padding: '14px 26px' }, `${w}<small>${lang}</small>`);
      popIn(c, S.dicionario + 0.9 + k * 0.35, k % 2 ? 3 : -3);
      popOut(c, out + k * 0.04, k % 2 ? 3 : -3);
    });
  }

  // ------------------------------------------------------------------ F · voz (a Dora fala com a gente)
  const voiceRings = [];
  let doraWin = [0, 0];
  {
    const sc = scene();
    const at = S.voz - 0.2;
    const out = S.gratis - 0.4;
    doraWin = [at, out + 0.3];
    const cx = 540;
    const cy = 640;
    for (let k = 0; k < 3; k += 1) {
      const r = el('div', 'ring', sc, { left: `${cx - 300}px`, top: `${cy - 300}px`, width: '600px', height: '600px', opacity: 0 });
      voiceRings.push(r);
    }
    const m = mascot(sc, { pose: 'wave', face: 'happy', h: 820, x: 198, y: 300, wave: true });
    rise(m.box, at, 0.8, 'translateY(900px) scale(.6)');
    play(m.box, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(-700px) rotate(-14deg)', opacity: 0 }], out, 0.4, E.in, 'forwards');
    const tag = el('div', 'pill abs', sc, { left: '0', right: '0', margin: '0 auto', width: 'fit-content', top: '200px', background: '#FF7A2F', color: '#0B1533', fontSize: '58px', padding: '20px 44px' }, 'Oi, eu sou a Dora!');
    popIn(tag, S.voz + 0.25, 4);
    popOut(tag, out, 4);
    const listen = el('div', 'pill abs', sc, { left: '60px', top: '820px', background: '#FBF9F4', color: '#2457E6', fontSize: '44px', padding: '18px 34px', boxShadow: '0 20px 44px rgba(0,0,0,.35)' }, `${ICON.speaker}<span>Ouvir</span>`);
    popIn(listen, S.voz + 1.6, -4);
    popOut(listen, out, -4);
    [['No celular', 650, 860, 3], ['No computador', 600, 980, -3]].forEach(([txt, x, y, rot], k) => {
      const c = el('div', 'chip', sc, { left: `${x}px`, top: `${y}px` }, txt);
      popIn(c, S.voz + 2.1 + k * 0.35, rot);
      popOut(c, out + k * 0.04, rot);
    });
  }

  // ------------------------------------------------------------------ G · grátis e LGPD
  {
    const sc = scene();
    const at = S.gratis - 0.1;
    const out = S.sonho - 0.55;
    const shield = el('div', 'abs', sc, { left: '110px', top: '270px', width: '440px', height: '520px' }, `
      <svg viewBox="0 0 240 280" width="440" height="520">
        <path d="M120 10 L220 48 V130 C220 200 175 248 120 270 C65 248 20 200 20 130 V48 Z" fill="#1E3063" stroke="#7FA2FF" stroke-width="8"/>
        <path class="check" d="M72 140 L108 176 L172 104" fill="none" stroke="#19B39E" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="200" stroke-dashoffset="200"/>
      </svg>`);
    play(shield, [{ transform: 'scale(0) rotate(-25deg)' }, { transform: 'scale(1) rotate(0)' }], at + 0.2, 0.8, E.back);
    play(shield.querySelector('.check'), [{ strokeDashoffset: 200 }, { strokeDashoffset: 0 }], S.gratis + 2.2, 0.55, E.out);
    hide(shield, out, 0.3, { opacity: 0, transform: 'scale(.6)' });
    const coin = el('div', 'abs', sc, { left: '640px', top: '300px', width: '320px', height: '320px', borderRadius: '50%', background: '#FF7A2F', color: '#0B1533',
      display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '104px', letterSpacing: '-0.04em', boxShadow: '0 30px 60px rgba(0,0,0,.35)' }, 'R$&nbsp;0');
    rise(coin, S.gratis + 0.45, 0.85, 'scale(0) rotate(-200deg)');
    float(coin, 0, -16, 1.5);
    popOut(coin, out, 0);
    const lgpd = el('div', 'pill abs', sc, { left: '120px', top: '830px', background: '#19B39E', color: '#06231F' }, 'Dados protegidos · LGPD');
    show(lgpd, S.gratis + 2.4, 0.55, { opacity: 0, transform: 'translateY(40px) scale(.8)' }, E.back);
    hide(lgpd, out, 0.3);
    const m = mascot(sc, { pose: 'thumbsUp', face: 'happy', h: 430, x: 690, y: 690 });
    rise(m.box, S.gratis + 1.0, 0.7, 'translateX(500px) rotate(18deg)');
    hide(m.box, out, 0.3, { opacity: 0, transform: 'translateX(300px)' });
  }

  // ------------------------------------------------------------------ H · Parauapebas (fundo laranja)
  {
    const sc = scene();
    const at = S.sonho;
    const mid = S.escolas - 0.25;
    const out = S.apoio - 0.5;
    const pin = el('div', 'abs', sc, { left: '410px', top: '250px', width: '260px', height: '340px' }, `
      <svg viewBox="0 0 130 170" width="260" height="340">
        <path d="M65 6 C33 6 10 30 10 61 C10 103 65 162 65 162 C65 162 120 103 120 61 C120 30 97 6 65 6 Z" fill="#0B1533"/>
        <circle cx="65" cy="61" r="22" fill="#FBF9F4"/>
      </svg>`);
    play(pin, [
      { transform: 'translateY(-1400px)', opacity: 0 },
      { opacity: 1, offset: 0.05 },
      { transform: 'translateY(0) scaleY(1)', offset: 0.6 },
      { transform: 'translateY(0) scaleY(.82)', offset: 0.7 },
      { transform: 'translateY(-50px) scaleY(1.04)', offset: 0.84 },
      { transform: 'translateY(0) scaleY(1)' },
    ], at + 0.5, 1.1, E.inOut);
    const ripple = el('div', 'abs', sc, { left: '390px', top: '560px', width: '300px', height: '80px', borderRadius: '50%', border: '7px solid #0B1533', opacity: 0 });
    play(ripple, [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 0.7, transform: 'scale(1)', offset: 0.3 }, { opacity: 0, transform: 'scale(2)' }], at + 1.15, 1.2, E.out, 'none');
    const city = el('div', 'pill abs', sc, { left: '400px', top: '680px', background: '#0B1533', color: '#FBF9F4', fontSize: '58px' }, 'Parauapebas · PA');
    popIn(city, at + 1.6, -2);
    hide(pin, mid, 0.3, { opacity: 0, transform: 'translateY(-90px) scale(.6)' });
    popOut(city, mid, -2);

    const c1 = el('div', 'icon-card', sc, { left: '90px', top: '270px', width: '380px' }, `${ICON.book}<span>Aulas</span>`);
    const plus = el('div', 'abs', sc, { left: '492px', top: '360px', fontWeight: 800, fontSize: '120px', color: '#0B1533' }, '+');
    const c2 = el('div', 'icon-card', sc, { left: '610px', top: '270px', width: '380px' }, `${ICON.phone}<span>Aplicativo</span>`);
    popIn(c1, S.escolas + 0.1, -3);
    popIn(plus, S.escolas + 0.5, 0);
    popIn(c2, S.escolas + 0.8, 3);
    const stamp = el('div', 'stamp', sc, { left: '0', right: '0', margin: '0 auto', width: 'fit-content', top: '660px' }, 'gratuitos');
    play(stamp, [{ opacity: 0, transform: 'scale(2.6) rotate(-6deg)' }, { opacity: 1, transform: 'scale(1) rotate(-6deg)' }], S.escolas + 1.6, 0.32, E.in);
    [c1, plus, c2].forEach((n, k) => popOut(n, out + k * 0.04, 0));
    popOut(stamp, out + 0.1, -6);
    const m = mascot(sc, { pose: 'point', face: 'wink', h: 420, x: 30, y: 760 });
    rise(m.box, at + 0.9, 0.75, 'translateY(600px)');
    hide(m.box, out, 0.3, { opacity: 0, transform: 'translateY(300px)' });
  }

  // ------------------------------------------------------------------ I · patrocínio e apoio
  {
    const sc = scene();
    const at = S.apoio;
    const out = S.convite - 0.42;
    const heart = el('div', 'abs', sc, { left: '120px', top: '260px', width: '420px', height: '390px' }, `
      <svg viewBox="0 0 24 22" width="420" height="390"><path d="M12 21s-8.5-5.3-10.6-10.1C-0.2 7.2 2.1 2.5 6.4 2.5c2.3 0 4 1.3 5.6 3.3 1.6-2 3.3-3.3 5.6-3.3 4.3 0 6.6 4.7 5 8.4C20.5 15.7 12 21 12 21z" fill="#FF7A2F"/></svg>`);
    rise(heart, at + 0.2, 0.7, 'scale(0)');
    heart.firstElementChild.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)', offset: 0.15 }, { transform: 'scale(1)', offset: 0.3 }, { transform: 'scale(1.05)', offset: 0.45 }, { transform: 'scale(1)' }],
      { duration: 900, iterations: Infinity });
    hide(heart, out, 0.3, { opacity: 0, transform: 'scale(.6)' });
    [['Empresas', 80, 700, -4], ['Instituições', 60, 830, 3], ['Comunidade', 110, 960, -2]].forEach(([txt, x, y, rot], k) => {
      const c = el('div', 'chip', sc, { left: `${x}px`, top: `${y}px` }, txt);
      popIn(c, at + 1.0 + k * 0.35, rot);
      float(c, 0, -10, 1.3 + k * 0.2, k);
      popOut(c, out + k * 0.04, rot);
    });
    const m = mascot(sc, { pose: 'wave', face: 'happy', h: 600, x: 560, y: 460, wave: true });
    rise(m.box, at + 0.35, 0.7, 'translateX(560px) rotate(16deg)');
    hide(m.box, out, 0.3, { opacity: 0, transform: 'translateX(400px)' });
  }

  // ------------------------------------------------------------------ J · convite
  {
    const sc = scene();
    const at = S.convite;
    const out = S.assinatura - 0.45;
    const btn = el('div', 'pill abs', sc, { left: '0', right: '0', margin: '0 auto', width: 'fit-content', top: '250px', background: '#FF7A2F', color: '#0B1533', fontSize: '62px', padding: '32px 58px', boxShadow: '0 26px 60px rgba(255,122,47,.35)' },
      'Fale com a gente <span class="arrow" style="display:inline-block">→</span>');
    show(btn, at + 1.05, 0.6, { opacity: 0, transform: 'translateY(60px) scale(.85)' }, E.back);
    btn.querySelector('.arrow').animate([{ transform: 'translateX(0)' }, { transform: 'translateX(16px)' }], { duration: 450, iterations: Infinity, direction: 'alternate', easing: E.inOut });
    hide(btn, out, 0.3);
    const m = mascot(sc, { pose: 'celebrate', face: 'joy', h: 720, x: 240, y: 420, bounce: 34 });
    rise(m.box, at - 0.1, 0.8, 'translateY(900px)');
    hide(m.box, out, 0.3, { opacity: 0, transform: 'translateY(400px)' });
    // Confete.
    const colors = ['#FF7A2F', '#2F6BFF', '#19B39E', '#FBF9F4', '#E0A800', '#7C5CFF'];
    for (let k = 0; k < 46; k += 1) {
      const c = el('div', 'confetti', sc, { left: '530px', top: '700px', background: colors[k % colors.length] });
      const ang = rand() * Math.PI * 2;
      const dist = 380 + rand() * 520;
      const dx = Math.cos(ang) * dist;
      const dy = Math.sin(ang) * dist * 0.8 - 250;
      const rot = (rand() - 0.5) * 900;
      play(c, [
        { transform: 'translate(0,0) rotate(0) scale(.4)', opacity: 0 },
        { opacity: 1, offset: 0.04 },
        { transform: `translate(${dx}px, ${dy}px) rotate(${rot * 0.6}deg) scale(1)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${dx * 1.15}px, ${dy + 900}px) rotate(${rot}deg) scale(1)`, opacity: 0 },
      ], at + 0.55 + rand() * 0.15, 2.2, 'cubic-bezier(.2,.7,.4,1)', 'both');
    }
  }

  // ------------------------------------------------------------------ K · assinatura
  {
    const sc = scene();
    const at = S.assinatura - 0.1;
    const wrap = el('div', 'abs center-x', sc, { top: '420px' });
    const logo = el('img', '', wrap, { width: '900px' });
    logo.src = 'marca/kivo-lab-horizontal-dark.svg';
    play(logo, [{ clipPath: 'inset(0 100% 0 0)', transform: 'translateY(30px)' }, { clipPath: 'inset(0 0% 0 0)', transform: 'translateY(0)' }], at, 0.85, E.out);
    const tag = el('div', 'abs center-x', sc, { top: '620px', fontWeight: 700, fontSize: '56px', color: '#F7F4EC' }, 'Tecnologia se aprende fazendo.');
    show(tag, at + 0.6, 0.65);
    const line = el('div', 'abs', sc, { left: '390px', top: '740px', width: '300px', height: '10px', borderRadius: '5px', background: '#FF7A2F' });
    play(line, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], at + 0.9, 0.7, E.out);
    const m = mascot(sc, { pose: 'wave', face: 'wink', h: 360, x: 390, y: 770, wave: true });
    rise(m.box, at + 1.0, 0.8, 'translateY(500px) scale(.6)');
  }

  // ------------------------------------------------------------------ legendas grandes
  const capBox = $('#captions');
  const orange = new Set(['sonho', 'escolas']);
  const chunks = [];
  for (const l of LINHA.linhas) {
    const hi = new Set((l.destaque || []).map((w) => w.toLowerCase()));
    let cur = null;
    l.words.forEach((w, i) => {
      const len = cur ? cur.words.reduce((a, x) => a + x.w.length + 1, 0) : 0;
      if (!cur || len + w.w.length > 24 || cur.words.length >= 4 || /[.,?!]$/.test(cur.words[cur.words.length - 1].w)) {
        cur = { line: l, words: [] };
        chunks.push(cur);
      }
      cur.words.push({ ...w, hi: hi.has(w.w.toLowerCase()) });
    });
  }
  chunks.forEach((c, i) => {
    const next = chunks[i + 1];
    const first = c.words[0].s;
    const last = c.words[c.words.length - 1].e;
    const sameLine = next && next.line === c.line;
    const end = next ? Math.min(next.words[0].s - 0.2, sameLine ? next.words[0].s - 0.2 : last + 0.7) : last + 1.2;
    const node = el('div', `chunk${orange.has(c.line.id) ? ' on-orange' : ''}`, capBox);
    c.words.forEach((w) => {
      const span = el('span', `w${w.hi ? ' hi' : ''}`, node, {}, w.w);
      const at = w.s - 0.07;
      play(span, [
        { opacity: 0, transform: 'translateY(46px) scale(.55)' },
        { opacity: 1, transform: 'translateY(-6px) scale(1.08)', offset: 0.6 },
        { opacity: 1, transform: 'none' },
      ], at, 0.26, E.soft);
      if (!w.hi) {
        const on = orange.has(c.line.id) ? '#0B1533' : '#FF7A2F';
        const off = '#FBF9F4';
        play(span, [{ color: off }, { color: on }], w.s, 0.05, E.lin, 'forwards');
        play(span, [{ color: on }, { color: off }], Math.max(w.s + 0.08, w.e), 0.12, E.lin, 'forwards');
      } else {
        span.animate([{ scale: '1' }, { scale: '1.14', offset: 0.4 }, { scale: '1' }], { delay: (w.s + 0.05) * 1000, duration: 380, easing: E.soft, fill: 'both' });
      }
    });
    play(node, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-26px) scale(.96)' }], end, 0.14, E.in, 'forwards');
  });

  // ------------------------------------------------------------------ câmera, anéis da voz e progresso
  const camera = $('#camera');
  const cuts = ['gancho', 'marca', 'aulas', 'jogos', 'dicionario', 'voz', 'gratis', 'sonho', 'escolas', 'apoio', 'convite', 'assinatura'].map((id) => S[id]);
  const progress = $('#progress');
  function frame(t) {
    const v = updateMascots(t);
    // Leve zoom contínuo em cada cena (sensação de câmera viva) + tremida na marca.
    let k = 0;
    while (k + 1 < cuts.length && t >= cuts[k + 1] - 0.35) k += 1;
    const start = cuts[k] - 0.35;
    const endc = (cuts[k + 1] ?? TOTAL) - 0.35;
    const p = Math.min(1, Math.max(0, (t - start) / (endc - start)));
    let scale = 1 + 0.04 * (1 - (1 - p) ** 2);
    let sx = 0;
    let sy = 0;
    const dt = t - S.marca;
    if (dt > 0 && dt < 0.45) {
      const a = (1 - dt / 0.45) * 16;
      sx = Math.sin(dt * 90) * a;
      sy = Math.cos(dt * 70) * a;
      scale += 0.03 * (1 - dt / 0.45);
    }
    camera.style.transform = `translate(${sx}px, ${sy}px) scale(${scale})`;
    // Anéis que pulsam com a voz da Dora.
    const on = t > doraWin[0] && t < doraWin[1];
    voiceRings.forEach((r, i) => {
      const ph = ((t * 0.9 + i / 3) % 1);
      r.style.opacity = on ? String((1 - ph) * (0.25 + 0.6 * v)) : '0';
      r.style.transform = `scale(${0.75 + ph * 0.9 + v * 0.08})`;
    });
    progress.style.transform = `scaleX(${Math.min(1, t / (TOTAL - 1.5))})`;
  }

  window.__seek = (t) => {
    for (const a of document.getAnimations()) {
      a.pause();
      a.currentTime = t * 1000;
    }
    frame(t);
  };
  window.__total = TOTAL;
  Promise.all([document.fonts.ready, ...[...document.images].map((i) => (i.complete ? null : new Promise((r) => { i.onload = r; i.onerror = r; })))])
    .then(() => { window.__seek(0); window.__ready = true; });
})();
