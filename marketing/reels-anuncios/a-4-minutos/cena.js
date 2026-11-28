/*
 * Anúncio A · "E se 4 minutos virassem programação?" (~27 s)
 * Gancho: o feed rolando sem parar e o tempo de tela subindo; virada: o feed congela e vira um
 * relógio de 4 minutos; drop na marca; depois o app de verdade (episódio, jogo, idades), grátis e
 * o convite.
 */
(() => {
  const { S, END, W, E, el, play, rise, leave, popIn, popOut, slam, float, mascot, scene, wipe, confetti, burst, phone, videoCard, captions, shake, punch } = window.K;

  // ------------------------------------------------------------------ 1 · feed infinito + tempo de tela
  {
    const sc = scene();
    const out = S.marca - 0.3;
    const ph = phone(sc, { x: 302, y: 190, scale: 0.85 });
    rise(ph.wrap, -0.2, 0.7, 'translateY(500px) rotate(8deg)', E.out);
    float(ph.ph, 0, -10, 1.8);
    // Posts genéricos (sem marca nenhuma): avatar, duas linhas e uma imagem colorida.
    const feed = el('div', 'feed', ph.screen, { padding: '120px 24px 0', background: '#F7F4EC' });
    const tints = ['#FFB27A', '#7FA2FF', '#3DDC97', '#FFD54A', '#FF8FB8', '#9AD7FF', '#C7B8FF', '#FFC59E'];
    for (let k = 0; k < 26; k += 1) {
      const post = el('div', '', feed, { marginBottom: '34px' });
      const head = el('div', '', post, { display: 'flex', alignItems: 'center', gap: '18px', marginBottom: '16px' });
      el('div', '', head, { width: '64px', height: '64px', borderRadius: '50%', background: tints[(k + 3) % 8] });
      const lines = el('div', '', head, { flex: '1' });
      el('div', '', lines, { width: `${50 + ((k * 37) % 40)}%`, height: '16px', borderRadius: '8px', background: '#D9D3C6', marginBottom: '10px' });
      el('div', '', lines, { width: '30%', height: '14px', borderRadius: '7px', background: '#E6E0D4' });
      el('div', '', post, { height: `${380 + ((k * 53) % 160)}px`, borderRadius: '28px', background: tints[k % 8] });
    }
    // Rola rápido e para de uma vez quando a virada começa.
    play(feed, [{ transform: 'translateY(0)' }, { transform: 'translateY(-9000px)' }], 0, S.virada + 0.15, 'cubic-bezier(.45,.05,.55,.95)', 'both');
    play(feed, [{ filter: 'blur(0)' }, { filter: 'blur(3px)', offset: 0.25 }, { filter: 'blur(3px)', offset: 0.8 }, { filter: 'blur(0)' }], 0, S.virada + 0.15, E.lin);
    // A tela escurece e vira o relógio.
    const dark = el('div', 'layer', ph.screen, { background: '#0B1533' });
    play(dark, [{ opacity: 0 }, { opacity: 1 }], S.virada + 0.1, 0.3, E.lin);
    leave(ph.wrap, out, 'translateY(120px) scale(.7)');

    // Tempo de tela subindo.
    const chip = el('div', 'chip', sc, { left: '56px', top: '250px', padding: '22px 32px', rotate: '-5deg' });
    el('div', '', chip, { fontSize: '28px', fontWeight: 700, color: '#5A6273' }, 'Tempo de tela hoje');
    const box = el('div', '', chip, { position: 'relative', height: '84px', width: '300px' });
    ['1h 12min', '2h 05min', '3h 47min', '5h 20min'].forEach((v, k, all) => {
      const n = el('div', 'abs mono', box, { left: '0', top: '0', fontSize: '68px', fontWeight: 800, color: k === all.length - 1 ? '#E5484D' : '#0B1533', letterSpacing: '-0.04em' }, v);
      const at = 0.35 + k * 0.45;
      play(n, [{ opacity: 0, transform: 'translateY(50px)' }, { opacity: 1, transform: 'none' }], at, 0.18, E.out);
      if (k < all.length - 1) play(n, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-50px)' }], at + 0.45, 0.16, E.in, 'forwards');
    });
    popIn(chip, 0.15, -5);
    popOut(chip, S.virada + 0.2, -5);

    // Relógio de 4 minutos sobre o celular.
    const clock = el('div', 'abs', sc, { left: '290px', top: '330px', width: '500px', height: '500px' }, `
      <svg viewBox="0 0 200 200" width="500" height="500">
        <circle cx="100" cy="100" r="86" fill="none" stroke="#1E3063" stroke-width="12"/>
        <circle class="arc" cx="100" cy="100" r="86" fill="none" stroke="#FF7A2F" stroke-width="12" stroke-linecap="round"
          stroke-dasharray="540.4" stroke-dashoffset="540.4" transform="rotate(-90 100 100)"/>
      </svg>`);
    const at4 = W('virada', '4');
    popIn(clock, at4 - 0.1, 0, 0.5);
    play(clock.querySelector('.arc'), [{ strokeDashoffset: 540.4 }, { strokeDashoffset: 0 }], at4, 1.6, E.inOut);
    const big = el('div', 'abs cx mono', sc, { top: '490px', fontSize: '150px', fontWeight: 800, letterSpacing: '-0.06em', color: '#FBF9F4' }, '4:00');
    slam(big, at4);
    const tag = el('div', 'abs cx', sc, { top: '680px' });
    const code = el('div', 'pill', tag, { background: '#FF7A2F', color: '#0B1533', fontFamily: 'Mono', fontSize: '50px', padding: '14px 30px' }, '&lt;/&gt; programação');
    popIn(code, W('virada', 'programação?') - 0.05, -3);
    [clock, big, tag].forEach((n) => leave(n, out, 'scale(1.6)', 0.28));
    punch(at4, 0.06);

    const m = mascot(sc, { pose: 'think', face: 'curious', h: 420, x: 690, y: 820 });
    rise(m.box, S.virada + 0.1, 0.6, 'translateX(400px) rotate(18deg)');
    leave(m.box, out, 'translateX(400px)');
  }

  // ------------------------------------------------------------------ 2 · marca (drop)
  {
    const sc = scene();
    const at = S.marca;
    const out = S.episodios - 0.32;
    wipe(at - 0.32);
    burst(sc, at + 0.02, 540, 640, 18, 170);
    const wrap = el('div', 'abs cx', sc, { top: '560px' });
    const logo = el('img', '', wrap, { width: '880px' });
    logo.src = 'marca/kivo-lab-horizontal-dark.svg';
    play(logo, [{ clipPath: 'inset(0 100% 0 0)', transform: 'scale(.8)' }, { clipPath: 'inset(0 0% 0 0)', transform: 'scale(1)' }], at - 0.02, 0.55, E.out);
    leave(logo, out, 'scale(1.3)');
    const m = mascot(sc, { pose: 'wave', face: 'joy', h: 440, x: 357, y: 760, wave: true });
    rise(m.box, at + 0.15, 0.6, 'translateY(500px) scale(.6)');
    leave(m.box, out, 'translateY(400px)');
    shake(at, 18);
  }

  // ------------------------------------------------------------------ 3 · episódios (o app de verdade)
  {
    const sc = scene();
    const at = S.episodios;
    const out = S.jogos - 0.3;
    wipe(at - 0.32, ['#2F6BFF', '#FF7A2F']);
    const v = videoCard(sc, { x: 150, y: 250, w: 780, ratio: 1.12, shots: ['ep-cena-palco', 'ep-codigo2-palco', 'ep-pausa-palco'] });
    rise(v.card, at - 0.1, 0.7, 'translateY(600px) rotate(-6deg) scale(.8)', E.out);
    v.cut('ep-cena-palco', 'ep-codigo2-palco', W('episodios', 'legenda') - 0.1);
    v.cut('ep-codigo2-palco', 'ep-pausa-palco', W('episodios', 'desafio') - 0.1);
    leave(v.card, out, 'translateX(-900px) rotate(-10deg)', 0.35);
    const c1 = el('div', 'chip', sc, { left: '40px', top: '190px', background: '#FF7A2F' }, '3 a 5 min');
    popIn(c1, W('episodios', 'episódio'), -6);
    const c2 = el('div', 'chip', sc, { left: '560px', top: '640px' },
      '<span style="color:#FF7A2F">Legenda</span> <span style="color:#2F6BFF">colo</span><span style="color:#19B39E">ri</span><span style="color:#E0A800">da</span>');
    popIn(c2, W('episodios', 'legenda'), 4);
    const c3 = el('div', 'chip', sc, { left: '60px', top: '1000px', background: '#FF5C9A', color: '#0B1533' }, 'Desafio no meio');
    popIn(c3, W('episodios', 'desafio'), -3);
    [[c1, -6], [c2, 4], [c3, -3]].forEach(([c, r], k) => { float(c, 0, -10, 1.3 + k * 0.2, k); popOut(c, out + k * 0.03, r); });
  }

  // ------------------------------------------------------------------ 4 · errou? tem jogo
  {
    const sc = scene();
    const at = S.jogos;
    const out = S.idade - 0.3;
    const x = el('div', 'abs', sc, { left: '340px', top: '330px', width: '400px', height: '400px', borderRadius: '110px', background: '#FF4D5E',
      display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 30px 70px rgba(0,0,0,.4)' },
      '<svg width="230" height="230" viewBox="0 0 24 24" fill="none" stroke="#0B1533" stroke-width="3.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>');
    slam(x, at - 0.05, -6);
    shake(at + 0.22, 14, 0.35);
    const jogo = W('jogos', 'jogo');
    play(x, [{ opacity: 1, transform: 'rotate(-6deg)' }, { opacity: 0, transform: 'translate(-700px, -200px) rotate(-60deg) scale(.6)' }], jogo - 0.15, 0.4, E.in, 'forwards');
    const ph = phone(sc, { x: 300, y: 200, scale: 0.85, shots: ['jogo-relampago'] });
    rise(ph.wrap, jogo - 0.1, 0.65, 'translateY(1300px) rotate(10deg)', E.out);
    float(ph.ph, 0, -12, 1.7);
    const ok = el('div', 'abs', sc, { left: '640px', top: '230px', width: '180px', height: '180px', borderRadius: '56px', background: '#3DDC97',
      display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 24px 60px rgba(0,0,0,.4)' },
      '<svg width="110" height="110" viewBox="0 0 24 24" fill="none" stroke="#0B1533" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5 9.5 18 20 6.5"/></svg>');
    slam(ok, W('jogos', 'acertar') - 0.05, 8);
    confetti(sc, W('jogos', 'acertar') + 0.05, 730, 320, 26, 0.7);
    leave(ph.wrap, out, 'translateY(1200px) rotate(-8deg)', 0.35);
    popOut(ok, out, 8);
    const m = mascot(sc, { pose: 'laptop', face: 'focus', h: 380, x: 30, y: 820 });
    rise(m.box, jogo + 0.1, 0.6, 'translateX(-400px)');
    leave(m.box, out, 'translateX(-400px)');
  }

  // ------------------------------------------------------------------ 5 · o jeito de ensinar muda com a idade
  {
    const sc = scene();
    const at = S.idade;
    const out = S.gratis - 0.3;
    wipe(at - 0.32, ['#19B39E', '#2F6BFF']);
    const star = '<svg width="54" height="54" viewBox="0 0 24 24" fill="#FFD54A"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/></svg>';
    const zap = '<svg width="54" height="54" viewBox="0 0 24 24" fill="#FF5C9A"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>';
    const brain = '<svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="#5FE0E8" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
    [['Crianças', 'missões e estrelas', star], ['Adolescentes', 'XP, combo e desafio relâmpago', zap], ['Adultos', 'pausa pra pensar e dica de quem trabalha', brain]]
      .forEach(([t, d, icon], k) => {
        const card = el('div', 'abs', sc, { left: '60px', top: `${250 + k * 230}px`, width: '700px', padding: '30px 36px', borderRadius: '36px',
          background: '#13214A', boxShadow: 'inset 0 0 0 3px #1E3063, 0 24px 50px rgba(0,0,0,.35)', display: 'flex', gap: '28px', alignItems: 'center' },
          `<div style="flex:none;width:96px;height:96px;border-radius:28px;background:#0B1533;display:flex;align-items:center;justify-content:center">${icon}</div>
           <div><div style="font-weight:800;font-size:54px;letter-spacing:-0.03em">${t}</div><div style="font-weight:700;font-size:32px;color:#B9C2DA;margin-top:4px">${d}</div></div>`);
        rise(card, at + 0.85 + k * 0.4, 0.55, 'translateX(-800px) rotate(-6deg)', E.out);
        leave(card, out + k * 0.04, 'translateX(-900px)');
      });
    const m = mascot(sc, { pose: 'point', face: 'wink', h: 420, x: 720, y: 860, flip: true });
    rise(m.box, at + 0.1, 0.6, 'translateX(500px) rotate(16deg)');
    leave(m.box, out, 'translateX(500px)');
  }

  // ------------------------------------------------------------------ 6 · grátis pra sempre
  {
    const sc = scene();
    const at = S.gratis;
    const out = S.cta - 0.3;
    const coin = el('div', 'abs', sc, { left: '110px', top: '250px', width: '500px', height: '500px', borderRadius: '50%', background: '#FF7A2F', color: '#0B1533',
      display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '170px', letterSpacing: '-0.05em',
      boxShadow: 'inset 0 -18px 0 rgba(0,0,0,.15), 0 40px 80px rgba(0,0,0,.4)' }, 'R$&nbsp;0');
    rise(coin, W('gratis', 'grátis') - 0.25, 0.8, 'scale(0) rotate(-220deg)');
    float(coin, 0, -16, 1.5);
    const stamp = el('div', 'stamp', sc, { left: '0', right: '0', margin: '0 auto', width: 'fit-content', top: '820px', color: '#3DDC97', background: '#0B1533' }, 'pra sempre');
    slam(stamp, W('gratis', 'sempre.') - 0.05, -5);
    shake(W('gratis', 'sempre.') + 0.25, 10, 0.3);
    [coin, stamp].forEach((n) => leave(n, out, 'scale(.5)'));
    const m = mascot(sc, { pose: 'thumbsUp', face: 'happy', h: 440, x: 650, y: 300 });
    rise(m.box, at + 0.3, 0.6, 'translateX(400px) rotate(16deg)');
    leave(m.box, out, 'translateX(400px)');
  }

  // ------------------------------------------------------------------ 7 · convite
  {
    const sc = scene();
    const at = S.cta;
    const out = S.assinatura - 0.3;
    wipe(at - 0.32);
    const btn = el('div', 'pill abs', sc, { left: '0', right: '0', margin: '0 auto', width: 'fit-content', top: '240px', background: '#FF7A2F', color: '#0B1533',
      fontSize: '66px', padding: '34px 60px', boxShadow: '0 26px 60px rgba(255,122,47,.3)' }, 'Link na bio <span class="arrow" style="display:inline-block">→</span>');
    popIn(btn, W('cta', 'link') - 0.1, -2);
    btn.querySelector('.arrow').animate([{ transform: 'translateX(0)' }, { transform: 'translateX(18px)' }], { duration: 420, iterations: Infinity, direction: 'alternate', easing: E.inOut });
    const sub = el('div', 'abs cx', sc, { top: '420px', fontWeight: 700, fontSize: '40px', color: '#B9C2DA' }, '1ª aula · 4 min · grátis');
    rise(sub, W('cta', 'primeira'), 0.5, 'translateY(30px)');
    const m = mascot(sc, { pose: 'celebrate', face: 'joy', h: 640, x: 273, y: 520, bounce: 30 });
    rise(m.box, at - 0.1, 0.7, 'translateY(800px)');
    confetti(sc, W('cta', 'hoje.') - 0.05, 540, 700, 50);
    [btn, sub, m.box].forEach((n) => leave(n, out, 'translateY(-80px) scale(.9)'));
  }

  // ------------------------------------------------------------------ 8 · assinatura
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
