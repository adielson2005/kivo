/*
 * Anúncio B · "Você tem 5 segundos" (~35 s)
 * Quiz que prende: o código aparece, 5 segundos de contagem (a pessoa responde de cabeça), a
 * resposta cai junto com o drop da música, um nível 2 e, no fim, o app: "toda aula tem pausas assim".
 */
(() => {
  const { S, END, W, E, el, play, rise, leave, popIn, popOut, slam, float, typeIn, mascot, scene, wipe, confetti, burst, videoCard, captions, shake, punch } = window.K;
  const COUNT = END.pergunta;
  const REVEAL = S.resposta;

  // ------------------------------------------------------------------ 1 · "Você tem 5 segundos"
  {
    const sc = scene();
    const out = S.pergunta - 0.2;
    const ring = el('div', 'abs', sc, { left: '240px', top: '250px', width: '600px', height: '600px' }, `
      <svg viewBox="0 0 200 200" width="600" height="600">
        <circle cx="100" cy="100" r="88" fill="none" stroke="#1E3063" stroke-width="10"/>
        <circle class="arc" cx="100" cy="100" r="88" fill="none" stroke="#FF7A2F" stroke-width="10" stroke-linecap="round"
          stroke-dasharray="552.9" stroke-dashoffset="552.9" transform="rotate(-90 100 100)"/>
      </svg>`);
    popIn(ring, 0.05, 0, 0.5);
    play(ring.querySelector('.arc'), [{ strokeDashoffset: 552.9 }, { strokeDashoffset: 0 }], 0.2, 1.4, E.inOut);
    const five = el('div', 'abs cx big', sc, { top: '320px', fontSize: '440px', color: '#FBF9F4' }, '5');
    slam(five, W('gancho', '5') - 0.08);
    shake(W('gancho', '5') + 0.2, 16, 0.4);
    const sec = el('div', 'abs cx', sc, { top: '880px', fontWeight: 800, fontSize: '70px', letterSpacing: '-0.03em', color: '#FF7A2F' }, 'segundos');
    rise(sec, W('gancho', 'segundos.') - 0.05, 0.45, 'translateY(40px) scale(.8)');
    [ring, five, sec].forEach((n) => leave(n, out, 'scale(.4) translateY(-400px)', 0.3));
  }

  // ------------------------------------------------------------------ 2 · o código e as alternativas
  const code = el('div', 'code', scene(), { left: '60px', top: '220px', width: '960px' });
  {
    const bar = el('div', 'bar', code, {}, '<b></b>teste.py');
    const pre1 = el('pre', '', code);
    rise(code, S.pergunta - 0.15, 0.55, 'translateY(-300px) scale(.9)', E.out);
    typeIn(pre1, '<span class="f">print</span>(<span class="s">"3"</span> <span class="op">+</span> <span class="s">"3"</span>)', S.pergunta + 0.15, 24);
    // Nível 2: a linha troca para "3" * 3.
    play(pre1, [{ opacity: 1 }, { opacity: 0 }], S.nivel2 - 0.1, 0.12, E.lin, 'forwards');
    const pre2 = el('pre', '', code, { position: 'absolute', left: '0', top: bar.offsetHeight ? `${bar.offsetHeight}px` : '83px' });
    typeIn(pre2, '<span class="f">print</span>(<span class="s">"3"</span> <span class="op">*</span> <span class="n">3</span>)', S.nivel2 + 0.05, 26);
    const tag = el('div', 'abs', code, { right: '30px', top: '18px', padding: '8px 20px', borderRadius: '999px', background: '#FF5C9A', color: '#0B1533', fontWeight: 800, fontSize: '30px' }, 'Nível 2');
    popIn(tag, S.nivel2, 0);
    leave(code, S.app - 0.32, 'translateY(-500px)', 0.3);
  }
  const opts = [['A', '6'], ['B', '33'], ['C', 'Erro']].map(([k, v], i) => {
    const o = el('div', 'opt', scene(), { left: `${60 + i * 330}px`, top: '540px', width: '300px' }, `<i>${k}</i>${v}`);
    popIn(o, S.pergunta + 0.9 + i * 0.22, 0, 0.45);
    return o;
  });

  // ------------------------------------------------------------------ 3 · contagem de 5 segundos
  {
    const sc = scene();
    const ring = el('div', 'abs', sc, { left: '330px', top: '740px', width: '420px', height: '420px' }, `
      <svg viewBox="0 0 200 200" width="420" height="420">
        <circle cx="100" cy="100" r="86" fill="#0B1533" stroke="#1E3063" stroke-width="12"/>
        <circle class="arc" cx="100" cy="100" r="86" fill="none" stroke="#FF7A2F" stroke-width="12" stroke-linecap="round"
          stroke-dasharray="540.4" stroke-dashoffset="0" transform="rotate(-90 100 100)"/>
      </svg>`);
    popIn(ring, COUNT - 0.15, 0, 0.45);
    play(ring.querySelector('.arc'), [{ strokeDashoffset: 0, stroke: '#FF7A2F' }, { strokeDashoffset: 380, stroke: '#FFD54A', offset: 0.6 }, { strokeDashoffset: 540.4, stroke: '#FF4D5E' }], COUNT + 0.1, 5.0, E.lin);
    for (let k = 0; k < 5; k += 1) {
      const n = el('div', 'abs cx big', sc, { top: '830px', fontSize: '230px', color: k >= 3 ? '#FF4D5E' : '#FBF9F4' }, String(5 - k));
      const at = COUNT + 0.1 + k;
      play(n, [{ opacity: 0, transform: 'scale(2.2)' }, { opacity: 1, transform: 'scale(1)', offset: 0.25 }, { opacity: 1, transform: 'scale(1)', offset: 0.85 }, { opacity: 0, transform: 'scale(.6)' }], at, 1.0, E.lin, 'both');
      punch(at, 0.015);
    }
    leave(ring, REVEAL - 0.1, 'scale(.3)', 0.2);
    // Legenda sem voz durante a contagem.
    const hint = el('div', 'abs cx', sc, { top: '1330px', fontWeight: 800, fontSize: '76px', letterSpacing: '-0.035em', textShadow: '0 6px 0 rgba(6,12,34,.7)' },
      'Responde nos <span style="color:#FFD54A">&nbsp;comentários!</span>');
    rise(hint, COUNT + 0.3, 0.45, 'translateY(40px) scale(.8)');
    leave(hint, REVEAL - 0.15, 'translateY(-30px)', 0.15);
    const m = mascot(sc, { pose: 'cover', face: 'curious', h: 380, x: 750, y: 830, talk: false });
    rise(m.box, COUNT + 0.2, 0.5, 'translateX(400px)');
    leave(m.box, REVEAL - 0.1, 'translateX(400px)', 0.2);
  }

  // ------------------------------------------------------------------ 4 · resposta: 33 (drop)
  {
    const sc = scene();
    const [a, b, c] = opts;
    play(b, [{ background: '#0B1533', borderColor: '#1E3063' }, { background: '#155E4A', borderColor: '#3DDC97' }], REVEAL - 0.02, 0.15, E.lin, 'forwards');
    play(b, [{ scale: '1' }, { scale: '1.12', offset: 0.4 }, { scale: '1' }], REVEAL, 0.45, E.soft, 'forwards');
    [a, c].forEach((o) => play(o, [{ opacity: 1 }, { opacity: 0.3 }], REVEAL, 0.25, E.lin, 'forwards'));
    const big = el('div', 'abs cx big', sc, { top: '760px', fontSize: '380px', color: '#3DDC97' }, '33');
    slam(big, REVEAL - 0.04);
    burst(sc, REVEAL + 0.02, 540, 940, 18, 200, ['#3DDC97', '#FFD54A']);
    confetti(sc, REVEAL + 0.05, 540, 900, 50);
    shake(REVEAL + 0.25, 20, 0.45);
    leave(big, S.explica - 0.25, 'scale(.5)', 0.22);
    opts.forEach((o, i) => leave(o, S.explica - 0.25 + i * 0.03, 'translateY(60px) scale(.8)', 0.22));
  }

  // ------------------------------------------------------------------ 5 · texto + texto gruda
  {
    const sc = scene();
    const at = S.explica;
    const out = S.nivel2 - 0.2;
    const block = (x, label) => {
      const wrap = el('div', 'abs', sc, { left: `${x}px`, top: '640px', width: '240px', textAlign: 'center' });
      el('div', 'mono', wrap, { height: '240px', borderRadius: '44px', background: '#FF7A2F', color: '#0B1533', fontSize: '170px', fontWeight: 800,
        display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 24px 60px rgba(0,0,0,.4)' }, '3');
      el('div', '', wrap, { marginTop: '22px', fontWeight: 800, fontSize: '42px', color: '#FFB27A' }, label);
      return wrap;
    };
    const b1 = block(180, '"texto"');
    const b2 = block(660, '"texto"');
    rise(b1, at - 0.05, 0.5, 'translateX(-500px) rotate(-20deg)');
    rise(b2, at + 0.1, 0.5, 'translateX(500px) rotate(20deg)');
    const plus = el('div', 'abs cx big', sc, { top: '660px', fontSize: '200px', color: '#FF5C9A' }, '+');
    popIn(plus, W('explica', 'mais') - 0.05, 0);
    const glue = W('explica', 'gruda.');
    play(plus, [{ opacity: 1 }, { opacity: 0, transform: 'scale(.2)' }], glue - 0.35, 0.2, E.in, 'forwards');
    play(b1, [{ transform: 'none' }, { transform: 'translateX(180px)' }], glue - 0.25, 0.3, E.in, 'forwards');
    play(b2, [{ transform: 'none' }, { transform: 'translateX(-180px)' }], glue - 0.25, 0.3, E.in, 'forwards');
    shake(glue + 0.05, 14, 0.3);
    const stamp = el('div', 'stamp', sc, { left: '0', right: '0', margin: '0 auto', width: 'fit-content', top: '1000px', color: '#FFD54A', background: '#0B1533' }, '"33"');
    slam(stamp, glue + 0.05, -4);
    [b1, b2, stamp].forEach((n) => leave(n, out, 'scale(.4)', 0.2));
  }

  // ------------------------------------------------------------------ 6 · nível 2 e 7 · 333
  {
    const sc = scene();
    const q = el('div', 'abs cx big', sc, { top: '640px', fontSize: '420px', color: '#FF5C9A' }, '?');
    popIn(q, END.nivel2 + 0.1, 0, 0.5);
    q.animate([{ scale: '1' }, { scale: '1.08' }], { delay: (END.nivel2 + 0.6) * 1000, duration: 450, iterations: 6, direction: 'alternate', easing: E.inOut, fill: 'both' });
    leave(q, S.resposta2 - 0.15, 'scale(.3)', 0.15);
    const m = mascot(sc, { pose: 'think', face: 'curious', h: 380, x: 740, y: 800 });
    rise(m.box, S.nivel2 + 0.2, 0.5, 'translateX(400px)');
    leave(m.box, S.resposta2 - 0.1, 'translateX(400px)', 0.2);

    const at = S.resposta2;
    const out = S.app - 0.32;
    for (let k = 0; k < 3; k += 1) {
      const d = el('div', 'abs mono', sc, { left: `${120 + k * 290}px`, top: '640px', width: '260px', height: '300px', borderRadius: '50px', background: '#FFD54A', color: '#0B1533',
        fontSize: '230px', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 24px 60px rgba(0,0,0,.4)' }, '3');
      slam(d, at - 0.05 + k * 0.16, k === 1 ? 3 : -3);
      leave(d, out + k * 0.03, 'translateY(-300px) scale(.5)', 0.25);
    }
    shake(at + 0.4, 12, 0.3);
    confetti(sc, at + 0.4, 540, 780, 30, 0.8);
  }

  // ------------------------------------------------------------------ 8 · no app, toda aula tem pausas assim
  {
    const sc = scene();
    const at = S.app;
    const out = S.gratis - 0.3;
    wipe(at - 0.32);
    const v = videoCard(sc, { x: 190, y: 220, w: 700, ratio: 1.34, shots: ['ep-pausa-palco'] });
    rise(v.card, at - 0.1, 0.7, 'translateY(700px) rotate(6deg) scale(.8)', E.out);
    float(v.card, 0, -10, 1.8);
    const xp = el('div', 'chip', sc, { left: '690px', top: '760px', background: '#FFD54A' }, '+10 XP');
    popIn(xp, W('app', 'XP') - 0.05, 6);
    const combo = el('div', 'chip', sc, { left: '70px', top: '960px', background: '#FF5C9A' }, 'Combo x2');
    popIn(combo, W('app', 'combo.') - 0.05, -5);
    leave(v.card, out, 'translateX(-900px)', 0.3);
    popOut(xp, out, 6);
    popOut(combo, out, -5);
  }

  // ------------------------------------------------------------------ 9 · 3 a 5 minutos, do zero, de graça
  {
    const sc = scene();
    const at = S.gratis;
    const out = S.cta - 0.3;
    [['3 a 5 min', 'por episódio', '#FF7A2F', W('gratis', '3')], ['Do zero', 'sem saber nada', '#2F6BFF', W('gratis', 'zero')], ['R$ 0', 'de graça', '#3DDC97', W('gratis', 'graça.')]]
      .forEach(([t, d, c, when], k) => {
        const card = el('div', 'abs', sc, { left: `${80 + (k % 2) * 60}px`, top: `${260 + k * 250}px`, padding: '28px 44px', borderRadius: '40px', background: c, color: '#0B1533',
          boxShadow: '0 24px 60px rgba(0,0,0,.4)', rotate: `${k % 2 ? 3 : -3}deg` },
          `<div style="font-weight:800;font-size:96px;letter-spacing:-0.05em;line-height:1">${t}</div><div style="font-weight:700;font-size:34px;margin-top:6px;opacity:.8">${d}</div>`);
        popIn(card, when - 0.1, 0, 0.5);
        leave(card, out + k * 0.03, 'translateX(-900px)', 0.28);
      });
    const m = mascot(sc, { pose: 'thumbsUp', face: 'happy', h: 440, x: 660, y: 560 });
    rise(m.box, at + 0.2, 0.6, 'translateX(400px) rotate(16deg)');
    leave(m.box, out, 'translateX(400px)');
  }

  // ------------------------------------------------------------------ 10 · convite
  {
    const sc = scene();
    const at = S.cta;
    const out = S.assinatura - 0.3;
    const bubble = el('div', 'abs', sc, { left: '110px', top: '240px', padding: '30px 46px', borderRadius: '44px 44px 44px 10px', background: '#FBF9F4', color: '#0B1533',
      fontWeight: 800, fontSize: '64px', letterSpacing: '-0.03em', boxShadow: '0 24px 60px rgba(0,0,0,.4)' }, 'Comenta aí: <span style="color:#FF7A2F">A, B ou C?</span>');
    popIn(bubble, W('cta', 'comenta') - 0.1, -3);
    const btn = el('div', 'pill abs', sc, { left: '0', right: '0', margin: '0 auto', width: 'fit-content', top: '470px', background: '#FF7A2F', color: '#0B1533',
      fontSize: '64px', padding: '32px 58px', boxShadow: '0 26px 60px rgba(255,122,47,.3)' }, 'Próxima aula: link na bio <span class="arrow" style="display:inline-block">→</span>');
    popIn(btn, W('cta', 'link') - 0.1, 2);
    btn.querySelector('.arrow').animate([{ transform: 'translateX(0)' }, { transform: 'translateX(18px)' }], { duration: 420, iterations: Infinity, direction: 'alternate', easing: E.inOut });
    const m = mascot(sc, { pose: 'celebrate', face: 'joy', h: 560, x: 307, y: 660, bounce: 28 });
    rise(m.box, at - 0.1, 0.7, 'translateY(800px)');
    confetti(sc, W('cta', 'bio.') - 0.05, 540, 820, 40);
    [bubble, btn, m.box].forEach((n) => leave(n, out, 'translateY(-80px) scale(.9)'));
  }

  // ------------------------------------------------------------------ 11 · assinatura
  {
    const sc = scene();
    const at = S.assinatura - 0.1;
    wipe(at - 0.25, ['#0B1533', '#FF7A2F']);
    const wrap = el('div', 'abs cx', sc, { top: '470px' });
    const logo = el('img', '', wrap, { width: '880px' });
    logo.src = 'marca/kivo-lab-horizontal-dark.svg';
    play(logo, [{ clipPath: 'inset(0 100% 0 0)', transform: 'translateY(30px)' }, { clipPath: 'inset(0 0% 0 0)', transform: 'none' }], at, 0.7, E.out);
    const tag = el('div', 'abs cx', sc, { top: '680px', fontWeight: 800, fontSize: '58px', letterSpacing: '-0.03em' }, 'Tecnologia se aprende <span style="color:#FF7A2F">&nbsp;fazendo.</span>');
    rise(tag, W('assinatura', 'tecnologia'), 0.5, 'translateY(40px)');
    const m = mascot(sc, { pose: 'wave', face: 'wink', h: 360, x: 390, y: 800, wave: true });
    rise(m.box, at + 0.6, 0.7, 'translateY(500px) scale(.6)');
  }

  captions();
  window.__start();
})();
