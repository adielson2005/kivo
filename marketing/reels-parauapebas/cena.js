/*
 * Animação do Reels (1080x1920). Tudo é Web Animations com atraso fixo, então qualquer
 * instante pode ser mostrado com window.__seek(t) — o render.mjs grava quadro a quadro.
 * Os tempos vêm da narração (linha.json, injetado como window.__LINHA).
 */
(() => {
  const LINHA = window.__LINHA;
  const ENV = window.__ENV || [];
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
    out: 'cubic-bezier(.16,1,.3,1)', // expo out
    inOut: 'cubic-bezier(.65,0,.35,1)',
    back: 'cubic-bezier(.34,1.56,.64,1)',
    in: 'cubic-bezier(.7,0,.84,0)',
    lin: 'linear',
  };
  const $ = (sel) => document.querySelector(sel);

  function el(tag, cls, parent, style = {}, html = '') {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    Object.assign(node.style, style);
    if (html) node.innerHTML = html;
    parent.appendChild(node);
    return node;
  }

  /** Animação com atraso: `fill: both` na entrada (escondido antes), `forwards` na saída. */
  function play(node, frames, at, dur, ease = E.out, fill = 'both', extra = {}) {
    return node.animate(frames, { delay: at * 1000, duration: Math.max(1, dur * 1000), easing: ease, fill, ...extra });
  }
  const show = (node, at, dur = 0.5, from = { opacity: 0, transform: 'translateY(40px)' }, ease = E.out) =>
    play(node, [from, { opacity: 1, transform: 'none' }], at, dur, ease);
  const hide = (node, at, dur = 0.35, to = { opacity: 0, transform: 'translateY(-30px)' }) =>
    play(node, [{ opacity: 1, transform: 'none' }, to], at, dur, E.in, 'forwards');
  const popIn = (node, at, rot = 0) =>
    play(node, [
      { opacity: 0, transform: `scale(.4) rotate(${rot - 12}deg)` },
      { opacity: 1, transform: `scale(1) rotate(${rot}deg)` },
    ], at, 0.55, E.back);
  const popOut = (node, at, rot = 0) =>
    play(node, [
      { opacity: 1, transform: `scale(1) rotate(${rot}deg)` },
      { opacity: 0, transform: `scale(.6) rotate(${rot}deg)` },
    ], at, 0.3, E.in, 'forwards');
  /** Movimento contínuo (flutuar), que também pode ser buscado no tempo. */
  const loop = (node, frames, period, offset = 0) =>
    node.animate(frames, { duration: period * 1000, iterations: Infinity, direction: 'alternate', easing: E.inOut, delay: -offset * 1000 });

  /** Título cinético: linhas com máscara, palavras subindo uma a uma. */
  function headline(parent, lines, at, end, { dark = false, top = 430, size = 96, stagger = 0.07 } = {}) {
    const box = el('div', `headline${dark ? ' dark' : ''}`, parent, { top: `${top}px`, fontSize: `${size}px` });
    let i = 0;
    const words = [];
    for (const line of lines) {
      const row = el('span', 'line', box);
      for (const part of line.split(' ')) {
        const accent = part.startsWith('*');
        const w = el('span', `w${accent ? ' accent' : ''}`, row, {}, `${part.replace('*', '')}&nbsp;`);
        play(w, [{ transform: 'translateY(115%) rotate(4deg)' }, { transform: 'translateY(0) rotate(0)' }], at + i * stagger, 0.75, E.out);
        words.push(w);
        i += 1;
      }
    }
    if (end != null) {
      words.forEach((w, k) =>
        play(w, [{ transform: 'translateY(0)' }, { transform: 'translateY(-115%)' }], end + k * 0.025, 0.4, E.in, 'forwards'));
    }
    return box;
  }

  // ---------------------------------------------------------------- fundo
  const shapes = $('#shapes');
  const blobs = [
    { c: '#FF7A2F', s: 460, x: 760, y: -120, o: 0.12 },
    { c: '#2F6BFF', s: 620, x: -260, y: 1180, o: 0.14 },
    { c: '#19B39E', s: 260, x: 820, y: 1500, o: 0.10 },
  ];
  blobs.forEach((b, k) => {
    const node = el('div', 'shape', shapes, { width: `${b.s}px`, height: `${b.s}px`, left: `${b.x}px`, top: `${b.y}px`, background: b.c, opacity: b.o });
    loop(node, [{ transform: 'translate(0,0)' }, { transform: `translate(${k % 2 ? 60 : -50}px, ${k % 2 ? -70 : 60}px)` }], 7 + k * 2, k);
  });
  play($('#dots-rect'), [{ transform: 'translate(0,0)' }, { transform: 'translate(54px, 108px)' }], 0, TOTAL, E.lin);

  // Fundo laranja (bloco das escolas) e volta ao azul.
  play($('#bg-orange'), [{ clipPath: 'circle(0% at 50% 62%)' }, { clipPath: 'circle(150% at 50% 62%)' }], S.sonho - 0.55, 0.9, E.inOut);
  play($('#bg-orange'), [{ clipPath: 'circle(150% at 50% 40%)' }, { clipPath: 'circle(0% at 50% 40%)' }], S.apoio - 0.5, 0.8, E.inOut, 'forwards');

  const scenes = $('#scenes');
  const scene = () => el('div', 'layer', scenes);

  // ---------------------------------------------------------------- A · gancho
  {
    const sc = scene();
    const out = END('gancho') - 0.1;
    headline(sc, ['Aprender', '*tecnologia', 'jogando,', 'no seu ritmo?'], S.gancho - 0.1, out, { size: 112 });
    const burst = el('div', 'shape', sc, { width: '760px', height: '760px', left: '160px', top: '1060px', background: '#13214A' });
    play(burst, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], S.gancho + 0.4, 1.1, E.out);
    play(burst, [{ transform: 'scale(1)' }, { transform: 'scale(0)' }], out, 0.45, E.in, 'forwards');
    const masc = el('img', 'abs', sc, { width: '560px', left: '260px', top: '1080px' });
    masc.src = 'marca/kivo-lab-mascote-laptop.svg';
    play(masc, [{ transform: 'translateY(700px) rotate(8deg)' }, { transform: 'translateY(0) rotate(0)' }], S.gancho + 0.55, 1.0, E.back);
    hide(masc, out, 0.35, { opacity: 0, transform: 'translateY(300px)' });
  }

  // ---------------------------------------------------------------- B · marca
  {
    const sc = scene();
    const at = S.marca;
    const out = S.aulas - 0.6;
    const wrap = el('div', 'abs center-x', sc, { top: '820px' });
    const logo = el('img', '', wrap, { width: '880px' });
    logo.src = 'marca/kivo-lab-horizontal-dark.svg';
    play(logo, [{ clipPath: 'inset(0 100% 0 0)', transform: 'scale(.92)' }, { clipPath: 'inset(0 0% 0 0)', transform: 'scale(1)' }], at + 0.12, 0.8, E.out);
    play(logo, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.08)' }], out, 0.35, E.in, 'forwards');
    // Raios que estouram a partir do símbolo.
    for (let k = 0; k < 12; k += 1) {
      const ray = el('div', 'abs', sc, { left: '184px', top: '890px', width: '120px', height: '10px', borderRadius: '5px',
        background: k % 3 === 0 ? '#FF7A2F' : '#7FA2FF', transformOrigin: '-60px 5px' });
      play(ray, [
        { transform: `rotate(${k * 30}deg) translateX(0) scaleX(0)`, opacity: 1 },
        { transform: `rotate(${k * 30}deg) translateX(110px) scaleX(1)`, opacity: 1, offset: 0.5 },
        { transform: `rotate(${k * 30}deg) translateX(220px) scaleX(0)`, opacity: 0 },
      ], at + 0.1, 0.8, E.out);
    }
    const tag = el('div', 'abs center-x', sc, { top: '1010px', fontWeight: 700, fontSize: '46px', color: '#7FA2FF' }, 'Tecnologia se aprende fazendo.');
    show(tag, at + 0.55, 0.6);
    hide(tag, out, 0.3);
  }

  // ---------------------------------------------------------------- celular (C a F)
  const phone = el('div', 'phone', scenes, { left: '380px', top: '760px' });
  const screen = el('div', 'screen', phone);
  const shots = {};
  for (const name of ['aula-explica', 'jogo-bug', 'jogo-algoritmo', 'dicionario-idiomas']) {
    const img = el('img', '', screen);
    img.src = `telas/${name}.png`;
    shots[name] = img;
  }
  // Troca de tela: a nova entra pela direita, a anterior sai pela esquerda.
  const swap = (from, to, at) => {
    play(shots[to], [{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], at, 0.6, E.inOut);
    play(shots[from], [{ transform: 'translateX(0)' }, { transform: 'translateX(-100%)', filter: 'brightness(.6)' }], at, 0.6, E.inOut, 'forwards');
  };
  // Antes de cada troca, as telas seguintes ficam fora (à direita).
  for (const name of ['jogo-bug', 'jogo-algoritmo', 'dicionario-idiomas']) shots[name].style.transform = 'translateX(100%)';
  play(phone, [{ transform: 'translateY(1300px) rotate(6deg)' }, { transform: 'translateY(0) rotate(0)' }], S.aulas - 0.35, 1.0, E.out);
  // Posições ao longo das cenas (deslocamento a partir de left: 380px).
  const moves = [
    [S.jogos - 0.3, 'translate(0,0)', 'translate(-120px, 0)'],
    [S.dicionario - 0.3, 'translate(-120px, 0)', 'translate(0, 0)'],
    [S.voz - 0.3, 'translate(0, 0)', 'translate(-120px, 150px)'],
  ];
  for (const [at, a, b] of moves) play(phone, [{ transform: a }, { transform: b }], at, 0.8, E.inOut, 'forwards', { composite: 'replace' });
  play(phone, [{ transform: 'translate(-120px, 150px)' }, { transform: 'translate(-120px, 1400px) rotate(-8deg)' }], S.gratis - 0.45, 0.6, E.in, 'forwards');
  swap('aula-explica', 'jogo-bug', S.jogos - 0.25);
  swap('jogo-bug', 'jogo-algoritmo', S.jogos + 2.2);
  swap('jogo-algoritmo', 'dicionario-idiomas', S.dicionario - 0.25);
  // Na cena da voz, volta para a aula (com o botão "Ouvir").
  play(shots['aula-explica'], [{ transform: 'translateX(-100%)', filter: 'brightness(1)' }, { transform: 'translateX(0)', filter: 'brightness(1)' }], S.voz - 0.25, 0.6, E.inOut, 'forwards');
  play(shots['dicionario-idiomas'], [{ transform: 'translateX(0)' }, { transform: 'translateX(100%)' }], S.voz - 0.25, 0.6, E.inOut, 'forwards');

  // ---------------------------------------------------------------- C · aulas
  {
    const sc = scene();
    const at = S.aulas - 0.05;
    const out = S.jogos - 0.55;
    headline(sc, ['Aulas', '*curtinhas'], at, out);
    const chips = [
      ['<span style="color:#FF7A2F">4 min</span><small>por aula</small>', 70, 860, -4],
      ['Linguagem<br>simples', 50, 1060, 3],
      ['Exemplos do<br>dia a dia', 80, 1290, -2],
    ];
    chips.forEach(([html, x, y, rot], k) => {
      const c = el('div', 'chip', sc, { left: `${x}px`, top: `${y}px` }, html);
      popIn(c, at + 0.8 + k * 0.45, rot);
      popOut(c, out - 0.05 + k * 0.04, rot);
    });
  }

  // ---------------------------------------------------------------- D · jogos
  {
    const sc = scene();
    const at = S.jogos;
    const out = S.dicionario - 0.55;
    headline(sc, ['Jogos que', '*ensinam'], at, out);
    const pills = [
      ['Lógica', '#E0A800', '#0B1533', 40, 860, -5],
      ['Programação', '#2F6BFF', '#FBF9F4', 560, 1010, 4],
      ['Inteligência artificial', '#7C5CFF', '#FBF9F4', 60, 1230, -3],
    ];
    pills.forEach(([txt, bgc, fg, x, y, rot], k) => {
      const p = el('div', 'pill abs', sc, { left: `${x}px`, top: `${y}px`, background: bgc, color: fg, boxShadow: '0 18px 40px rgba(6,12,34,.3)' }, txt);
      popIn(p, S.jogos + 0.9 + k * 0.5, rot);
      popOut(p, out + k * 0.04, rot);
    });
  }

  // ---------------------------------------------------------------- E · dicionário
  {
    const sc = scene();
    const at = S.dicionario;
    const out = S.voz - 0.55;
    headline(sc, ['Dicionário em', '*5 idiomas'], at, out);
    const words = [['algorithm', 'Inglês'], ['algoritmo', 'Espanhol'], ['algorithme', 'Francês'], ['算法', 'Mandarim']];
    words.forEach(([w, lang], k) => {
      const c = el('div', 'chip', sc, { left: `${50 + (k % 2) * 30}px`, top: `${830 + k * 170}px` }, `${w}<small>${lang}</small>`);
      popIn(c, S.dicionario + 1.0 + k * 0.35, k % 2 ? 3 : -3);
      popOut(c, out + k * 0.04, k % 2 ? 3 : -3);
    });
  }

  // ---------------------------------------------------------------- F · voz
  let bars = [];
  const barsAt = S.voz - 0.05;
  const barsOut = S.gratis - 0.55;
  {
    const sc = scene();
    const out = barsOut;
    headline(sc, ['A voz da *Dora', 'lê para você'], barsAt, out, { size: 88 });
    const box = el('div', 'bars', sc, { left: '0', right: '0', top: '700px', justifyContent: 'center', height: '150px' });
    for (let k = 0; k < 15; k += 1) bars.push(el('i', '', box));
    show(box, barsAt + 0.3, 0.5, { opacity: 0, transform: 'scaleY(0)' });
    hide(box, out, 0.3, { opacity: 0, transform: 'scaleY(0)' });
    // Anel pulsando em volta do botão "Ouvir" do celular.
    for (let k = 0; k < 3; k += 1) {
      const ring = el('div', 'abs', sc, { left: '622px', top: '981px', width: '200px', height: '110px', borderRadius: '60px', border: '6px solid #FF7A2F', opacity: 0 });
      play(ring, [{ opacity: 0, transform: 'scale(.8)' }, { opacity: 0.9, transform: 'scale(1)', offset: 0.2 }, { opacity: 0, transform: 'scale(1.6)' }],
        S.voz + 0.6 + k * 0.7, 1.4, E.out, 'none');
      if (k < 2) play(ring, [{ opacity: 0, transform: 'scale(.8)' }, { opacity: 0.9, transform: 'scale(1)', offset: 0.2 }, { opacity: 0, transform: 'scale(1.6)' }],
        S.voz + 1.8 + k * 0.5, 1.2, E.out, 'none');
    }
    const devices = [['No celular', 60, 1180, -4], ['No computador', 640, 1380, 3]];
    devices.forEach(([txt, x, y, rot], k) => {
      const c = el('div', 'chip', sc, { left: `${x}px`, top: `${y}px` }, txt);
      popIn(c, S.voz + 2.1 + k * 0.4, rot);
      popOut(c, out + k * 0.04, rot);
    });
  }

  // ---------------------------------------------------------------- G · grátis e LGPD
  {
    const sc = scene();
    const at = S.gratis;
    const out = S.sonho - 0.7;
    headline(sc, ['O básico é', '*grátis para', '*sempre'], at, out);
    const shield = el('div', 'abs', sc, { left: '300px', top: '860px', width: '480px', height: '560px' }, `
      <svg viewBox="0 0 240 280" width="480" height="560">
        <path d="M120 10 L220 48 V130 C220 200 175 248 120 270 C65 248 20 200 20 130 V48 Z" fill="#1E3063" stroke="#7FA2FF" stroke-width="8"/>
        <path id="check" d="M72 140 L108 176 L172 104" fill="none" stroke="#19B39E" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"
          stroke-dasharray="200" stroke-dashoffset="200"/>
      </svg>`);
    play(shield, [{ transform: 'scale(0) rotate(-20deg)' }, { transform: 'scale(1) rotate(0)' }], S.gratis + 0.9, 0.8, E.back);
    play(shield.querySelector('#check'), [{ strokeDashoffset: 200 }, { strokeDashoffset: 0 }], S.gratis + 1.5, 0.6, E.out);
    hide(shield, out, 0.35, { opacity: 0, transform: 'scale(.7)' });
    const lgpd = el('div', 'pill abs', sc, { left: '0', right: '0', margin: '0 auto', width: 'fit-content', top: '1460px', background: '#19B39E', color: '#06231F' },
      'Dados protegidos · LGPD');
    show(lgpd, S.gratis + 2.2, 0.6, { opacity: 0, transform: 'translateY(40px) scale(.9)' }, E.back);
    hide(lgpd, out, 0.3);
    const thumbs = el('img', 'abs', sc, { width: '300px', left: '760px', top: '1120px' });
    thumbs.src = 'marca/kivo-lab-mascote-thumbsUp.svg';
    play(thumbs, [{ transform: 'translateX(400px) rotate(20deg)' }, { transform: 'translateX(0) rotate(0)' }], S.gratis + 1.2, 0.8, E.back);
    hide(thumbs, out, 0.3, { opacity: 0, transform: 'translateX(300px)' });
  }

  // ---------------------------------------------------------------- H · Parauapebas (fundo laranja)
  {
    const sc = scene();
    const at = S.sonho + 0.05;
    const mid = S.escolas - 0.3;
    const out = S.apoio - 0.6;
    headline(sc, ['Nosso sonho:', 'escolas de', '*Parauapebas'], at, out, { dark: true, size: 100 });
    // Pino do mapa que cai e quica.
    const pin = el('div', 'abs', sc, { left: '410px', top: '880px', width: '260px', height: '340px' }, `
      <svg viewBox="0 0 130 170" width="260" height="340">
        <path d="M65 6 C33 6 10 30 10 61 C10 103 65 162 65 162 C65 162 120 103 120 61 C120 30 97 6 65 6 Z" fill="#0B1533"/>
        <circle cx="65" cy="61" r="22" fill="#FBF9F4"/>
      </svg>`);
    play(pin, [
      { transform: 'translateY(-1500px)', opacity: 1 },
      { transform: 'translateY(0)', offset: 0.6 },
      { transform: 'translateY(-60px)', offset: 0.78 },
      { transform: 'translateY(0)' },
    ], S.sonho + 0.9, 1.1, E.inOut);
    const ripple = el('div', 'abs', sc, { left: '390px', top: '1200px', width: '300px', height: '70px', borderRadius: '50%', border: '6px solid #0B1533', opacity: 0 });
    play(ripple, [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 0.6, transform: 'scale(1)', offset: 0.3 }, { opacity: 0, transform: 'scale(1.8)' }], S.sonho + 1.55, 1.2, E.out, 'none');
    hide(pin, mid, 0.35, { opacity: 0, transform: 'translateY(-80px) scale(.6)' });

    // Aulas + aplicativo, gratuitos.
    const book = '<svg width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="#0B1533" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2z"/><path d="M22 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z"/></svg>';
    const app = '<svg width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="#0B1533" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/></svg>';
    const c1 = el('div', 'icon-card', sc, { left: '110px', top: '880px', width: '360px' }, `${book}<span>Aulas</span>`);
    const plus = el('div', 'abs', sc, { left: '500px', top: '960px', fontWeight: 800, fontSize: '120px', color: '#0B1533' }, '+');
    const c2 = el('div', 'icon-card', sc, { left: '610px', top: '880px', width: '360px' }, `${app}<span>Aplicativo</span>`);
    popIn(c1, S.escolas + 0.1, -3);
    popIn(plus, S.escolas + 0.45, 0);
    popIn(c2, S.escolas + 0.7, 3);
    const stamp = el('div', 'stamp', sc, { left: '0', right: '0', margin: '0 auto', width: 'fit-content', top: '1270px', background: '#FBF9F4' }, 'gratuitos');
    play(stamp, [{ opacity: 0, transform: 'scale(2.4) rotate(-6deg)' }, { opacity: 1, transform: 'scale(1) rotate(-6deg)' }], S.escolas + 1.7, 0.4, E.in);
    [c1, plus, c2].forEach((n, k) => popOut(n, out + k * 0.04, 0));
    popOut(stamp, out + 0.1, -6);
    const point = el('img', 'abs', sc, { width: '330px', left: '40px', top: '1460px' });
    point.src = 'marca/kivo-lab-mascote-point.svg';
    play(point, [{ transform: 'translateY(600px)' }, { transform: 'translateY(0)' }], S.escolas + 0.4, 0.8, E.back);
    hide(point, out, 0.3, { opacity: 0, transform: 'translateY(300px)' });
  }

  // ---------------------------------------------------------------- I · patrocínio e apoio
  {
    const sc = scene();
    const at = S.apoio + 0.05;
    const out = S.convite - 0.55;
    headline(sc, ['Buscamos', '*patrocínio', 'e apoio'], at, out);
    const heart = el('div', 'abs', sc, { left: '340px', top: '900px', width: '400px', height: '370px' }, `
      <svg viewBox="0 0 24 22" width="400" height="370"><path d="M12 21s-8.5-5.3-10.6-10.1C-0.2 7.2 2.1 2.5 6.4 2.5c2.3 0 4 1.3 5.6 3.3 1.6-2 3.3-3.3 5.6-3.3 4.3 0 6.6 4.7 5 8.4C20.5 15.7 12 21 12 21z" fill="#FF7A2F"/></svg>`);
    play(heart, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], S.apoio + 0.3, 0.7, E.back);
    loop(heart.firstElementChild, [{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }], 0.3);
    hide(heart, out, 0.3, { opacity: 0, transform: 'scale(.6)' });
    const who = [['Empresas', 60, 1330, -4], ['Instituições', 590, 1300, 3], ['Comunidade', 330, 1480, -2]];
    who.forEach(([txt, x, y, rot], k) => {
      const c = el('div', 'chip', sc, { left: `${x}px`, top: `${y}px` }, txt);
      popIn(c, S.apoio + 0.9 + k * 0.35, rot);
      popOut(c, out + k * 0.04, rot);
    });
  }

  // ---------------------------------------------------------------- J · convite
  {
    const sc = scene();
    const at = S.convite;
    const out = S.assinatura - 0.6;
    headline(sc, ['Quer fazer', '*parte?'], at, out, { size: 124 });
    const btn = el('div', 'pill abs', sc, { left: '0', right: '0', margin: '0 auto', width: 'fit-content', top: '880px', background: '#FF7A2F', color: '#0B1533', fontSize: '56px', padding: '30px 52px' },
      'Fale com a gente <span class="arrow" style="display:inline-block">→</span>');
    show(btn, S.convite + 1.1, 0.6, { opacity: 0, transform: 'translateY(50px) scale(.9)' }, E.back);
    loop(btn.querySelector('.arrow'), [{ transform: 'translateX(0)' }, { transform: 'translateX(14px)' }], 0.45);
    hide(btn, out, 0.3);
    const cel = el('img', 'abs', sc, { width: '520px', left: '280px', top: '1140px' });
    cel.src = 'marca/kivo-lab-mascote-celebrate.svg';
    play(cel, [{ transform: 'translateY(800px)' }, { transform: 'translateY(0)' }], S.convite + 0.3, 0.9, E.back);
    hide(cel, out, 0.3, { opacity: 0, transform: 'translateY(400px)' });
  }

  // ---------------------------------------------------------------- K · assinatura
  {
    const sc = scene();
    const at = S.assinatura - 0.1;
    const wrap = el('div', 'abs center-x', sc, { top: '760px' });
    const logo = el('img', '', wrap, { width: '900px' });
    logo.src = 'marca/kivo-lab-horizontal-dark.svg';
    play(logo, [{ clipPath: 'inset(0 100% 0 0)', transform: 'translateY(30px)' }, { clipPath: 'inset(0 0% 0 0)', transform: 'translateY(0)' }], at, 0.9, E.out);
    const tag = el('div', 'abs center-x', sc, { top: '960px', fontWeight: 700, fontSize: '54px', color: '#F7F4EC' }, 'Tecnologia se aprende fazendo.');
    show(tag, at + 0.7, 0.7);
    const line = el('div', 'abs', sc, { left: '390px', top: '1080px', width: '300px', height: '10px', borderRadius: '5px', background: '#FF7A2F' });
    play(line, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], at + 1.0, 0.7, E.out);
    const wink = el('img', 'abs', sc, { width: '300px', left: '390px', top: '1200px' });
    wink.src = 'marca/kivo-lab-mascote-cabeca-wink.svg';
    play(wink, [{ transform: 'translateY(300px) scale(.6)', opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], at + 1.2, 0.8, E.back);
  }

  // ---------------------------------------------------------------- legendas (karaokê)
  const capBox = $('#caption');
  const light = new Set(['sonho', 'escolas']);
  LINHA.linhas.forEach((l, idx) => {
    const next = LINHA.linhas[idx + 1];
    const cap = el('div', `cap${light.has(l.id) ? ' on-light' : ''}`, capBox);
    const words = l.text.split(' ');
    const total = l.text.length;
    let pos = 0;
    for (const w of words) {
      const span = el('span', 'cw', cap, {}, `${w} `);
      const t = l.start + 0.05 + (pos / total) * l.dur * 0.93;
      const on = light.has(l.id) ? '#0B1533' : '#F7F4EC';
      play(span, [{ color: light.has(l.id) ? 'rgba(11,21,51,.38)' : 'rgba(247,244,236,.38)' }, { color: on }], t, 0.12, E.lin);
      pos += w.length + 1;
    }
    // Uma legenda sai antes da próxima entrar (sem duas sobrepostas).
    const end = next ? Math.min(next.start - 0.28, l.start + l.dur + 0.5) : l.start + l.dur + 0.8;
    play(cap, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], l.start - 0.1, 0.25, E.out);
    play(cap, [{ opacity: 1 }, { opacity: 0 }], end, 0.15, E.lin, 'forwards');
  });

  // ---------------------------------------------------------------- controle de tempo
  function updateBars(t) {
    const f = Math.min(ENV.length - 1, Math.max(0, Math.round(t * FPS)));
    const level = ENV[f] || 0;
    const visible = t > barsAt && t < barsOut + 0.4;
    bars.forEach((b, k) => {
      const shape = 0.55 + 0.45 * Math.sin(k * 0.9 + t * 7.5) * Math.cos(k * 0.37 - t * 3.1);
      const center = 1 - Math.abs(k - 7) / 9;
      const h = visible ? 18 + 130 * level * Math.max(0.15, shape) * (0.5 + center) : 18;
      b.style.height = `${Math.min(150, h)}px`;
    });
  }

  window.__seek = (t) => {
    for (const a of document.getAnimations()) {
      a.pause();
      a.currentTime = t * 1000;
    }
    updateBars(t);
  };
  window.__total = TOTAL;
  Promise.all([document.fonts.ready, ...[...document.images].map((i) => (i.complete ? null : new Promise((r) => { i.onload = r; i.onerror = r; })))])
    .then(() => { window.__seek(0); window.__ready = true; });
})();
