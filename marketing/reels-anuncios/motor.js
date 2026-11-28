/*
 * Motor comum dos anúncios (1080x1920, 60 fps). Tudo é Web Animations com atraso fixo, mais um
 * pouco de cálculo por quadro (boca do mascote, câmera), então qualquer instante sai igual com
 * window.__seek(t). Entradas: window.__LINHA (frases e palavras), __ENV (volume da voz por quadro)
 * e __MASCOTE (mascote do app em camadas). Cada vídeo escreve as cenas em cena.js usando window.K.
 */
(() => {
  const LINHA = window.__LINHA;
  const ENV = window.__ENV || [];
  const M = window.__MASCOTE;
  const FPS = LINHA.fps;
  const TOTAL = LINHA.total;
  const S = {};
  const END = {};
  for (const l of LINHA.linhas) {
    S[l.id] = l.start;
    END[l.id] = l.start + l.dur;
  }
  /** Tempo em que a palavra `word` (da frase `id`) começa a ser dita. */
  const W = (id, word, nth = 0) => {
    const l = LINHA.linhas.find((x) => x.id === id);
    const plain = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
    const hits = l.words.filter((w) => plain(w.w) === plain(word));
    return (hits[nth] || hits[0] || l.words[0]).s;
  };

  const E = {
    out: 'cubic-bezier(.16,1,.3,1)',
    inOut: 'cubic-bezier(.65,0,.35,1)',
    back: 'cubic-bezier(.34,1.56,.64,1)',
    soft: 'cubic-bezier(.22,1,.36,1)',
    in: 'cubic-bezier(.7,0,.84,0)',
    lin: 'linear',
  };
  const $ = (sel) => document.querySelector(sel);
  let seed = 11;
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
  /** Aparece no instante `at` com movimento (nada aparece antes da hora). */
  const rise = (node, at, dur, from, ease = E.back) =>
    play(node, [{ opacity: 0, transform: from }, { opacity: 1, offset: 0.15 }, { opacity: 1, transform: 'none' }], at, dur, ease);
  const leave = (node, at, to = 'translateY(-60px) scale(.9)', dur = 0.3) =>
    play(node, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: to }], at, dur, E.in, 'forwards');
  const popIn = (node, at, rot = 0, dur = 0.55) =>
    play(node, [
      { opacity: 0, transform: `scale(.2) rotate(${rot - 16}deg)` },
      { opacity: 1, transform: `scale(1.1) rotate(${rot + 3}deg)`, offset: 0.6 },
      { opacity: 1, transform: `scale(1) rotate(${rot}deg)` },
    ], at, dur, E.soft);
  const popOut = (node, at, rot = 0) =>
    play(node, [{ opacity: 1, transform: `scale(1) rotate(${rot}deg)` }, { opacity: 0, transform: `scale(.4) rotate(${rot}deg)` }], at, 0.25, E.in, 'forwards');
  /** Carimbo: cai grande e bate. */
  const slam = (node, at, rot = 0) =>
    play(node, [{ opacity: 0, transform: `scale(2.8) rotate(${rot}deg)` }, { opacity: 1, transform: `scale(.94) rotate(${rot}deg)`, offset: 0.75 }, { opacity: 1, transform: `scale(1) rotate(${rot}deg)` }], at, 0.32, E.in);
  const float = (node, dx, dy, period, offset = 0) =>
    node.animate([{ translate: '0 0' }, { translate: `${dx}px ${dy}px` }], {
      duration: period * 1000, iterations: Infinity, direction: 'alternate', easing: E.inOut, delay: -offset * 1000,
    });
  /** Texto que se escreve letra por letra (spans com opacidade em degrau). */
  function typeIn(node, html, at, cps = 16) {
    node.innerHTML = '';
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    let k = 0;
    const walk = (src, dst) => {
      for (const child of [...src.childNodes]) {
        if (child.nodeType === 3) {
          for (const ch of child.textContent) {
            const span = el('span', '', dst, {}, ch === ' ' ? '&nbsp;' : ch.replace('<', '&lt;'));
            play(span, [{ opacity: 0 }, { opacity: 1 }], at + k / cps, 0.01, E.lin);
            k += 1;
          }
        } else {
          const copy = el(child.tagName, child.className, dst);
          walk(child, copy);
        }
      }
    };
    walk(tmp, node);
    return at + k / cps;
  }

  // ------------------------------------------------------------------ mascote falante
  const mascots = [];
  const MOUTH = `<svg viewBox="0 0 200 240" xmlns="http://www.w3.org/2000/svg">
    <path class="smile" d="M89 116 Q100 126 111 116" fill="none" stroke="#D6E3FF" stroke-width="5.5" stroke-linecap="round"/>
    <g class="open" style="transform-box: fill-box; transform-origin: 50% 20%">
      <path d="M88 113 Q100 111 112 113 Q111 130 100 131 Q89 130 88 113 Z" fill="#D6E3FF"/>
      <ellipse cx="100" cy="125" rx="6.5" ry="3.6" fill="#FF7A2F" opacity=".9"/>
    </g></svg>`;
  function mascot(parent, { pose, face = 'happy', h = 600, x = 0, y = 0, flip = false, wave = false, bounce = 0, talk = true }) {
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
    const mouth = pose === 'cover' ? null : layer(MOUTH, head);
    layer(P.props);
    const front = P.front.map((s) => layer(s));
    const extras = P.extras ? layer(P.extras) : null;
    for (const a of front) a.style.transformOrigin = `${(136 / 200) * 100}% ${(148 / 240) * 100}%`;
    for (const a of back) a.style.transformOrigin = `${(64 / 200) * 100}% ${(148 / 240) * 100}%`;
    const m = { box, inner, head, eyes, open: mouth?.querySelector('.open'), smile: mouth?.querySelector('.smile'), front, back, extras, wave, bounce, talk, phase: rand() * 6 };
    mascots.push(m);
    return m;
  }
  function updateMascots(t) {
    const f = Math.min(ENV.length - 1, Math.max(0, Math.round(t * FPS)));
    const v = ENV[f] || 0;
    for (const m of mascots) {
      const k = m.phase;
      const tv = m.talk ? v : 0;
      const bob = Math.sin((t + k) * 2.6) * 6;
      const hop = m.bounce ? -Math.abs(Math.sin((t + k) * 5.6)) * m.bounce : 0;
      m.inner.style.transform = `translateY(${bob + hop}px) rotate(${Math.sin((t + k) * 1.4) * 1.5}deg)`;
      m.head.style.transform = `rotate(${Math.sin((t + k) * 5.5) * 3.5 * tv + Math.sin((t + k) * 1.7) * 1.6}deg) translateY(${-tv * 7}px)`;
      if (m.open) {
        const open = Math.min(1, tv * 1.25);
        m.open.style.transform = `scaleY(${Math.max(0.02, open)}) scaleX(${0.75 + 0.25 * open})`;
        m.open.style.opacity = open > 0.06 ? '1' : '0';
        m.smile.style.opacity = open > 0.06 ? '0' : '1';
      }
      const cycle = ((t + k) * 1000) % 3100;
      m.eyes.style.transform = cycle < 110 ? `scaleY(${0.12 + (Math.abs(cycle - 55) / 55) * 0.88})` : 'none';
      for (const a of m.front) a.style.transform = `rotate(${m.wave ? Math.sin((t + k) * 8) * 14 : Math.sin((t + k) * 2) * 3}deg)`;
      for (const a of m.back) a.style.transform = `rotate(${Math.sin((t + k) * 2.2) * 3}deg)`;
      if (m.extras) m.extras.style.transform = `translateY(${Math.sin((t + k) * 4) * 4}px)`;
    }
  }

  // ------------------------------------------------------------------ peças prontas
  const scenes = $('#scenes');
  const scene = () => el('div', 'layer', scenes);

  /** Faixa inclinada que varre a tela (corte de cena, estilo After Effects). */
  function wipe(at, colors = ['#FF7A2F', '#2F6BFF']) {
    colors.forEach((c, i) => {
      const bar = el('div', 'wipe', $('#wipes'), { background: c });
      play(bar, [{ transform: 'skewX(-14deg) translateX(-130%)' }, { transform: 'skewX(-14deg) translateX(130%)' }], at + i * 0.07, 0.62, E.inOut, 'both');
    });
  }

  function confetti(parent, at, x, y, count = 44, spread = 1) {
    const colors = ['#FF7A2F', '#2F6BFF', '#3DDC97', '#FBF9F4', '#FFD54A', '#FF5C9A', '#5FE0E8'];
    for (let k = 0; k < count; k += 1) {
      const c = el('div', 'confetti', parent, { left: `${x}px`, top: `${y}px`, background: colors[k % colors.length] });
      const ang = rand() * Math.PI * 2;
      const dist = (300 + rand() * 480) * spread;
      const dx = Math.cos(ang) * dist;
      const dy = Math.sin(ang) * dist * 0.8 - 260;
      const rot = (rand() - 0.5) * 900;
      play(c, [
        { transform: 'translate(0,0) rotate(0) scale(.4)', opacity: 0 },
        { opacity: 1, offset: 0.04 },
        { transform: `translate(${dx}px, ${dy}px) rotate(${rot * 0.6}deg) scale(1)`, opacity: 1, offset: 0.42 },
        { transform: `translate(${dx * 1.15}px, ${dy + 1000}px) rotate(${rot}deg) scale(1)`, opacity: 0 },
      ], at + rand() * 0.12, 2.2, 'cubic-bezier(.2,.7,.4,1)', 'both');
    }
  }

  /** Raios que explodem de um ponto (entrada da marca, acerto). */
  function burst(parent, at, x, y, n = 16, len = 150, colors = ['#FF7A2F', '#7FA2FF']) {
    for (let k = 0; k < n; k += 1) {
      const ray = el('div', 'abs', parent, { left: `${x}px`, top: `${y - 6}px`, width: `${len}px`, height: '12px', borderRadius: '6px',
        background: colors[k % colors.length], transformOrigin: '0 6px' });
      const a = (k * 360) / n;
      play(ray, [
        { transform: `rotate(${a}deg) translateX(40px) scaleX(0)`, opacity: 1 },
        { transform: `rotate(${a}deg) translateX(${len}px) scaleX(1)`, opacity: 1, offset: 0.5 },
        { transform: `rotate(${a}deg) translateX(${len * 2.6}px) scaleX(0)`, opacity: 0 },
      ], at, 0.7, E.out);
    }
  }

  function phone(parent, { x, y, scale = 1, shots = [] }) {
    const wrap = el('div', 'abs', parent, { left: `${x}px`, top: `${y}px`, width: `${560 * scale}px`, height: `${1212 * scale}px` });
    const ph = el('div', 'phone', wrap, { left: '0', top: '0', transform: `scale(${scale})`, transformOrigin: '0 0' });
    const screen = el('div', 'screen', ph);
    const imgs = {};
    shots.forEach((name, i) => {
      const img = el('img', '', screen);
      img.src = `telas/${name}.png`;
      if (i) img.style.transform = 'translateX(100%)';
      imgs[name] = img;
    });
    const swap = (from, to, at) => {
      play(imgs[to], [{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], at, 0.5, E.inOut);
      play(imgs[from], [{ transform: 'translateX(0)', filter: 'brightness(1)' }, { transform: 'translateX(-35%)', filter: 'brightness(.5)' }], at, 0.5, E.inOut, 'forwards');
    };
    return { wrap, ph, screen, imgs, swap };
  }

  /** O "vídeo" do episódio (o palco do app) como um cartão grande, trocando de tela. */
  function videoCard(parent, { x, y, w, shots, ratio }) {
    const card = el('div', 'card-video', parent, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${w * ratio}px` });
    const imgs = {};
    shots.forEach((name, i) => {
      const img = el('img', '', card);
      img.src = `telas/${name}.png`;
      if (i) img.style.opacity = '0';
      imgs[name] = img;
    });
    const cut = (from, to, at) => {
      play(imgs[to], [{ opacity: 0, transform: 'scale(1.08)' }, { opacity: 1, transform: 'scale(1)' }], at, 0.35, E.out);
      play(imgs[from], [{ opacity: 1 }, { opacity: 0 }], at + 0.2, 0.2, E.lin, 'forwards');
    };
    return { card, imgs, cut };
  }

  // ------------------------------------------------------------------ fundo
  const shapes = $('#shapes');
  [
    { c: '#FF7A2F', s: 460, x: 780, y: -160, o: 0.12 },
    { c: '#2F6BFF', s: 700, x: -330, y: 1180, o: 0.16 },
    { c: '#19B39E', s: 260, x: 860, y: 1600, o: 0.1 },
  ].forEach((b, k) => {
    const node = el('div', 'shape', shapes, { width: `${b.s}px`, height: `${b.s}px`, left: `${b.x}px`, top: `${b.y}px`, background: b.c, opacity: b.o });
    float(node, k % 2 ? 70 : -60, k % 2 ? -80 : 70, 6 + k * 1.7, k);
  });
  play($('#grid-rect'), [{ transform: 'translate(0,0)' }, { transform: 'translate(60px, 180px)' }], 0, TOTAL, E.lin);

  // ------------------------------------------------------------------ legendas
  const TONES = ['#FF7A2F', '#FFD54A', '#5FE0E8', '#3DDC97', '#FF5C9A'];
  const plainW = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
  function captions({ skip = [] } = {}) {
    const box = $('#captions');
    const chunks = [];
    let tone = 0;
    for (const l of LINHA.linhas) {
      if (skip.includes(l.id)) continue;
      const hi = new Set((l.destaque || []).map(plainW));
      let cur = null;
      l.words.forEach((w) => {
        const len = cur ? cur.words.reduce((a, x) => a + x.w.length + 1, 0) : 0;
        if (!cur || len + w.w.length > 20 || cur.words.length >= 4 || /[.,?!:]$/.test(cur.words[cur.words.length - 1].w)) {
          cur = { line: l, words: [] };
          chunks.push(cur);
        }
        const isHi = hi.has(plainW(w.w));
        cur.words.push({ ...w, hi: isHi, color: isHi ? TONES[tone++ % TONES.length] : null });
      });
    }
    chunks.forEach((c, i) => {
      const next = chunks[i + 1];
      const last = c.words[c.words.length - 1].e;
      const end = next ? Math.min(next.words[0].s - 0.12, last + 0.6) : last + 0.9;
      const node = el('div', 'chunk', box);
      c.words.forEach((w) => {
        const span = el('span', 'w', node, {}, w.w);
        play(span, [
          { opacity: 0, transform: 'translateY(40px) scale(.5) rotate(-4deg)' },
          { opacity: 1, transform: 'translateY(-6px) scale(1.1)', offset: 0.6 },
          { opacity: 1, transform: 'none' },
        ], w.s - 0.06, 0.24, E.soft);
        if (w.hi) {
          play(span, [{ color: '#FBF9F4' }, { color: w.color }], w.s, 0.08, E.lin, 'forwards');
          span.animate([{ scale: '1' }, { scale: '1.18', offset: 0.4 }, { scale: '1' }], { delay: (w.s + 0.03) * 1000, duration: 360, easing: E.soft, fill: 'both' });
        }
      });
      play(node, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-24px) scale(.96)' }], end, 0.12, E.in, 'forwards');
    });
  }

  // ------------------------------------------------------------------ câmera
  const camera = $('#camera');
  const shakes = [];
  const punches = [];
  const shake = (at, amp = 16, dur = 0.45) => shakes.push({ at, amp, dur });
  const punch = (at, amt = 0.05) => punches.push({ at, amt });
  const cuts = LINHA.linhas.map((l) => l.start);
  function frame(t) {
    updateMascots(t);
    let k = 0;
    while (k + 1 < cuts.length && t >= cuts[k + 1] - 0.3) k += 1;
    const start = cuts[k] - 0.3;
    const endc = (cuts[k + 1] ?? TOTAL) - 0.3;
    const p = Math.min(1, Math.max(0, (t - start) / (endc - start)));
    let scale = 1 + 0.035 * (1 - (1 - p) ** 2);
    let sx = 0;
    let sy = 0;
    let rot = 0;
    for (const s of shakes) {
      const dt = t - s.at;
      if (dt > 0 && dt < s.dur) {
        const a = (1 - dt / s.dur) * s.amp;
        sx += Math.sin(dt * 90) * a;
        sy += Math.cos(dt * 70) * a;
        rot += Math.sin(dt * 50) * a * 0.04;
      }
    }
    for (const pu of punches) {
      const dt = t - pu.at;
      if (dt > 0 && dt < 0.5) scale += pu.amt * Math.sin((dt / 0.5) * Math.PI) * (1 - dt / 0.5);
    }
    camera.style.transform = `translate(${sx}px, ${sy}px) rotate(${rot}deg) scale(${scale})`;
    if (window.__frame) window.__frame(t);
  }

  window.K = { S, END, W, E, TOTAL, el, play, rise, leave, popIn, popOut, slam, float, typeIn, mascot, scene, wipe, confetti, burst, phone, videoCard, captions, shake, punch, rand };
  window.__seek = (t) => {
    for (const a of document.getAnimations()) {
      a.pause();
      a.currentTime = t * 1000;
    }
    frame(t);
  };
  window.__start = () =>
    Promise.all([document.fonts.ready, ...[...document.images].map((i) => (i.complete ? null : new Promise((r) => { i.onload = r; i.onerror = r; })))])
      .then(() => { window.__seek(0); window.__ready = true; });
})();
