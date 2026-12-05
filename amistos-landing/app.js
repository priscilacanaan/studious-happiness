/* AMISTOS · Landing Radar 360 */
(() => {
  const WHATS = '5511997726066';
  // Chave pública (publishable) do Supabase: segura no navegador, as regras do banco limitam o acesso.
  const CRM = { url: 'https://trfbgdqqovsrwgbgumxf.supabase.co', key: 'sb_publishable_XwxOtMD7nkcsIdexipkMFw_igZea3O2' };
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const waUrl = (msg) => `https://api.whatsapp.com/send?phone=${WHATS}&text=${encodeURIComponent(msg)}`;

  /* ---------- WhatsApp links ---------- */
  $$('.wa-link').forEach((a) => {
    a.href = waUrl(a.dataset.msg || 'Olá, Tay! Vim pela landing page da AMISTOS.');
    a.target = '_blank';
    a.rel = 'noopener';
  });

  /* ---------- nav, progress, mobile CTA ---------- */
  const nav = $('#nav');
  const bar = $('.scroll-progress span');
  const mobileCta = $('#mobileCta');
  const radarSection = $('#radar');
  let radarVisible = false;
  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle('is-scrolled', y > 30);
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.width = `${(y / h) * 100}%`;
    mobileCta.classList.toggle('is-on', y > innerHeight * 0.8 && !radarVisible);
    updateTimeline();
  };
  new IntersectionObserver(([e]) => { radarVisible = e.isIntersecting; onScroll(); }, { threshold: 0.15 }).observe(radarSection);

  const burger = $('.nav__burger');
  const mobileMenu = $('.nav__mobile');
  burger.addEventListener('click', () => {
    const open = burger.getAttribute('aria-expanded') === 'true';
    burger.setAttribute('aria-expanded', String(!open));
    mobileMenu.hidden = open;
    nav.classList.add('is-scrolled');
  });
  $$('a', mobileMenu).forEach((a) => a.addEventListener('click', () => { burger.setAttribute('aria-expanded', 'false'); mobileMenu.hidden = true; }));

  // active section in nav
  const navLinks = $$('.nav__links a');
  const sectionObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${e.target.id}`));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  navLinks.forEach((a) => { const s = $(a.getAttribute('href')); if (s) sectionObs.observe(s); });

  /* ---------- reveal ---------- */
  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      revealObs.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  // stagger siblings
  $$('.reveal').forEach((el) => {
    const sibs = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
    el.style.setProperty('--d', `${Math.min(sibs.indexOf(el), 6) * 0.08}s`);
    revealObs.observe(el);
  });

  /* ---------- counters ---------- */
  const countObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target, to = parseFloat(el.dataset.count), dec = +el.dataset.decimals || 0;
      const t0 = performance.now(), dur = 1600;
      const step = (t) => {
        const p = Math.min((t - t0) / dur, 1), v = to * (1 - Math.pow(1 - p, 3));
        el.textContent = v.toFixed(dec).replace('.', ',');
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      countObs.unobserve(el);
    });
  });
  $$('[data-count]').forEach((el) => countObs.observe(el));

  /* ---------- spotlight + magnetic ---------- */
  $$('.spot').forEach((el) => el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
  }));
  if (!reduce && matchMedia('(pointer:fine)').matches) {
    $$('.magnetic').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.18, y = (e.clientY - r.top - r.height / 2) * 0.3;
        el.style.transform = `translate(${x}px, ${y}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
    const par = $('[data-parallax]');
    $('.hero').addEventListener('pointermove', (e) => {
      const x = (e.clientX / innerWidth - 0.5) * 14, y = (e.clientY / innerHeight - 0.5) * 14;
      par.style.transform = `perspective(1200px) rotateY(${x * 0.5}deg) rotateX(${-y * 0.5}deg) translate(${x * 0.6}px, ${y * 0.6}px)`;
    });
    $('.hero').addEventListener('pointerleave', () => { par.style.transform = ''; });
  }

  /* ---------- radar chart ---------- */
  const DIMS = ['Gestão e Monitoramento', 'Eficiência Operacional', 'Máquina de Vendas', 'Diferencial e Inovação', 'Presença e Tecnologia'];
  const SHORT = ['Gestão', 'Operação', 'Vendas', 'Inovação', 'Tecnologia'];
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}) => { const n = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); return n; };
  const pt = (i, v, R) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; const r = (v / 5) * R; return [Math.cos(a) * r, Math.sin(a) * r]; };
  const poly = (vals, R) => vals.map((v, i) => pt(i, v, R).map((n) => n.toFixed(1)).join(',')).join(' ');

  function buildRadar(svg, R, { labels = SHORT, ghost = null } = {}) {
    svg.innerHTML = '';
    for (let k = 1; k <= 5; k++) svg.append(el('polygon', { class: 'ring', points: poly([k, k, k, k, k], R) }));
    for (let i = 0; i < 5; i++) { const [x, y] = pt(i, 5, R); svg.append(el('line', { class: 'axis', x1: 0, y1: 0, x2: x, y2: y })); }
    [1, 3, 5].forEach((k) => { const t = el('text', { class: 'tick', x: 4, y: -(k / 5) * R + 10 }); t.textContent = k; svg.append(t); });
    if (ghost) svg.append(el('polygon', { class: 'shape shape--ghost', points: poly(ghost, R) }));
    const shape = el('polygon', { class: 'shape', points: poly([0, 0, 0, 0, 0], R) });
    svg.append(shape);
    const pts = [], lbls = [];
    for (let i = 0; i < 5; i++) {
      const c = el('circle', { class: 'pt', r: 5, cx: 0, cy: 0 }); svg.append(c); pts.push(c);
      const [x, y] = pt(i, 6.1, R);
      const t = el('text', { class: 'lbl', x: x.toFixed(1), y: (y + 4).toFixed(1), 'text-anchor': Math.abs(x) < 8 ? 'middle' : x > 0 ? 'start' : 'end' });
      t.textContent = labels[i]; svg.append(t); lbls.push(t);
    }
    return {
      set(vals) {
        shape.setAttribute('points', poly(vals, R));
        vals.forEach((v, i) => { const [x, y] = pt(i, v, R); pts[i].setAttribute('cx', x.toFixed(1)); pts[i].setAttribute('cy', y.toFixed(1)); });
      },
      focus(i) { lbls.forEach((l, k) => l.classList.toggle('is-current', k === i)); },
    };
  }

  // hero: animated sample
  const hero = buildRadar($('#heroRadar'), 108, { ghost: [4.5, 4.5, 4.5, 4.5, 4.5] });
  const samples = [[3.2, 2.4, 1.8, 2.6, 3.0], [3.6, 2.2, 2.0, 2.8, 2.6], [2.8, 2.8, 1.6, 2.4, 3.4]];
  let si = 0;
  setTimeout(() => hero.set(samples[0]), 400);
  if (!reduce) setInterval(() => { si = (si + 1) % samples.length; hero.set(samples[si]); }, 3200);

  /* ---------- symptoms thermometer ---------- */
  const symptoms = $$('.symptom');
  const msgs = [
    'Marque os sintomas ao lado para ver a leitura.',
    'Um sinal isolado. Vale medir antes que vire rotina.',
    'Atenção: os sintomas já começam a se conectar.',
    'Padrão de “modo incêndio”. O lucro provavelmente está vazando em mais de uma área.',
    'Alerta alto. A operação depende de você e o crescimento está travado pelo sistema, não pelo esforço.',
  ];
  symptoms.forEach((b) => b.addEventListener('click', () => {
    b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
    const n = symptoms.filter((s) => s.getAttribute('aria-pressed') === 'true').length;
    const pct = (n / symptoms.length) * 100;
    $('#gaugeArc').setAttribute('stroke-dasharray', `${pct} 100`);
    $('#gaugeNeedle').style.transform = `rotate(${-90 + pct * 1.8}deg)`;
    $('#thermoLabel').innerHTML = `Modo incêndio: <b>${n} de ${symptoms.length}</b>`;
    $('#thermoMsg').textContent = msgs[n === 0 ? 0 : n === 1 ? 1 : n <= 3 ? 2 : n <= 5 ? 3 : 4];
  }));

  /* ---------- timeline progress ---------- */
  const tl = $('#timeline');
  const tlLine = $('.timeline__line', tl);
  const tlItems = $$('li', tl);
  function updateTimeline() {
    const r = tl.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (innerHeight * 0.75 - r.top) / r.height));
    tlLine.style.setProperty('--p', `${p * 100}%`);
    tlItems.forEach((li, i) => li.classList.toggle('is-lit', p >= i / (tlItems.length - 1) - 0.02 && p > 0));
  }

  /* ---------- Radar 360 quiz ---------- */
  const Q = [
    [0, 'Você domina os números do seu negócio?', ['Não tenho indicador(es); misturo minha conta pessoal com a da empresa.', 'Tenho 1 ou 2 indicadores básicos (como faturamento), mas não sei o lucro real.', 'Acompanho de 3 a 5 indicadores financeiros, mas de forma isolada.', 'Monitoro indicadores financeiros e operacionais de forma integrada para decidir.', 'Tenho mais de 5 indicadores-chave (financeiros, qualidade e operação) em tempo real.']],
    [0, 'Como você define e acompanha metas de crescimento?', ['Não estabeleci metas no último ano; vivo um dia de cada vez.', 'Tenho meta(s), mas vaga(s) (“vender mais”) ou atingida(s) sem esforço real.', 'Atinjo minha(s) meta(s) com um nível de esforço normal.', 'Minhas metas são desafiadoras (SMART) e exigem esforço extra da equipe.', 'Atinjo metas ousadas com esforço extraordinário e planejamento estratégico.']],
    [0, 'Com que frequência você analisa o “placar” do jogo?', ['Não fiz reunião para discutir indicadores ou resultados.', 'Faço no máximo 3 reuniões por ano para olhar os números.', 'Tenho reuniões trimestrais ou bimestrais para avaliar o desempenho.', 'Faço reuniões mensais para discutir os indicadores e realizar ajustes.', 'Faço reuniões quinzenais ou semanais, com correções rápidas de rota.']],
    [1, 'Como funciona a operação quando você não está presente?', ['Não tenho processo definido; a equipe não sabe o que fazer sem ordem direta. O cliente espera muito.', 'Não defini as tarefas diárias, mas os funcionários sabem o que fazer. O cliente ainda espera muito.', 'Não tenho um fluxo formal, mas a equipe executa bem e o cliente não costuma esperar.', 'As tarefas diárias estão claras para todos, mas o cliente ainda enfrenta esperas eventuais.', 'Tarefas e processos claros, fluxo ágil: o cliente não espera para ser servido ou informado.']],
    [1, 'Como você lida com erros e retrabalho?', ['Apago incêndios constantemente.', 'Resolvo caso a caso, sem padrão e sem alterar o processo.', 'Resolvo o erro e faço pequenas mudanças superficiais no processo.', 'Corrijo os processos e asseguro o ajuste com checklists e controles de qualidade.', 'Ajo de forma proativa, melhorando os processos continuamente.']],
    [1, 'Como você motiva e recompensa quem faz boas entregas?', ['Utilizo apenas comissões padrão do mercado.', 'Ofereço bônus pelo resultado global, mas só para gerentes ou alguns sócios.', 'Ofereço bônus pelo resultado da empresa e a maioria dos funcionários recebe.', 'Premio com base no resultado da empresa e no desempenho das equipes.', 'Premio pelo resultado global, da equipe e pelo desempenho individual.']],
    [2, 'Como você define seus preços?', ['Chuto um preço “razoável” ou o que acho que o cliente pode pagar.', 'Baseio meu preço apenas no que a concorrência cobra.', 'Analiso custos + margem simples.', 'Baseio meu preço em todos os custos + margem de lucro.', 'Defino o preço por custos, concorrência e valor real percebido pelo cliente.']],
    [2, 'Como você coleta feedback dos clientes?', ['Não coleto sistematicamente.', 'Ouço reclamações e/ou elogios quando aparecem.', 'Realizo pesquisa de satisfação ocasional.', 'Aplico NPS trimestral com análise de tendências.', 'Utilizo sistema omnichannel com análise de sentimento em tempo real.']],
    [2, 'Como você divulga sua marca?', ['Não fiz nenhum tipo de divulgação nos últimos 6 meses.', 'Faço anúncios esporádicos, sem estratégia ou planejamento.', 'Mantenho presença digital básica (redes sociais) sem avaliar o esforço.', 'Planejo e meço resultados, mas o retorno financeiro ainda não é o esperado.', 'Planejo e meço, com retorno financeiro por cliente dentro ou acima do esperado.']],
    [3, 'Com que frequência você melhora processos internos?', ['Nunca mudo nada.', 'Só mudo quando algo quebra.', 'Faço melhorias anuais pontuais, monitorando o impacto.', 'Desenvolvo até 2 projetos estruturados de produtividade ou redução de custos.', 'Criei mais de 2 projetos de inovação significativa nos processos nos últimos 2 anos.']],
    [3, 'Com que frequência você renova produtos/serviços?', ['Mantenho o mesmo mix há anos.', 'Copio tendências do mercado.', 'Lanço 1 novidade de sucesso por ano.', 'Lanço até 2 produtos/serviços de sucesso por ano.', 'Lanço mais de 2 produtos/serviços de sucesso por ano.']],
    [3, 'Como sua equipe contribui com ideias?', ['As ideias vêm apenas dos donos ou gestores.', 'Mantenho uma caixa de sugestões ocasional.', 'Uso informações de clientes e ideias da equipe com um processo básico de análise.', 'Uso fontes externas (feiras, artigos, fornecedores) e lanço até 2 oportunidades por ano.', 'Analiso e valido oportunidades de forma sistematizada e lanço 3 ou mais por ano.']],
    [4, 'Qual o nível de digitalização da sua gestão?', ['Papel e caneta ou planilhas básicas.', 'Excel para tudo + software para obrigações legais (como notas).', 'Sistema de gestão básico (ERP simples).', 'ERP integrado com módulos principais para apoiar decisões.', 'ERP + CRM para elevar a experiência do cliente.']],
    [4, 'Como é sua presença digital para atrair clientes?', ['Inexistente ou perfil abandonado.', 'Perfis irregulares e sem estratégia.', 'Postagens semanais em 1 ou 2 canais, com interação com clientes.', 'Uso ativo, com investimento em impulsionamento e anúncios (Google, Facebook, Instagram).', 'Anúncios pagos e venda diretamente online.']],
    [4, 'Você domina os custos de transação bancária e as formas de pagamento que aceita?', ['Só dinheiro ou cheque, sem conta PJ.', 'Cartão na maquininha ou conta PJ, sem saber taxas e custos.', 'Cartão + PIX + conta PJ, mas sem saber taxas e custos.', 'Conta PJ ou maquininha, conhecendo todas as taxas e custos.', 'Múltiplas formas + link de pagamento, com controle total das taxas, usado para lucrar mais.']],
  ];
  const TIPS = [
    'Sem placar claro, cada decisão vira aposta. O primeiro ganho costuma vir de poucos indicadores certos e um rito fixo de revisão.',
    'A operação ainda depende de você. Processos padronizados e incentivos bem desenhados liberam seu tempo para pensar estratégia.',
    'Preço, feedback e divulgação sem método deixam dinheiro na mesa. É aqui que margem e previsibilidade de receita costumam aparecer primeiro.',
    'Sem rotina de inovação, o negócio envelhece em silêncio. Um processo simples para captar e testar ideias já muda o jogo.',
    'Ferramentas desconectadas e taxas desconhecidas corroem o lucro. Digitalizar a gestão com propósito traz controle e escala.',
  ];
  const LEVELS = [
    [1.8, 'Fase de sobrevivência: a empresa roda no improviso. Boa notícia: os primeiros ajustes geram retorno rápido.'],
    [2.6, 'Fase de estruturação: há esforço, mas falta sistema. Seu lucro está vazando por gargalos que dá para mapear.'],
    [3.4, 'Fase de organização: a base existe. O salto agora vem de integrar dados, pessoas e processos.'],
    [4.2, 'Fase de performance: gestão madura. O próximo nível é escala e inovação contínua.'],
    [9, 'Fase de excelência: padrão executivo. Hora de proteger a vantagem e acelerar.'],
  ];

  const quiz = $('#quiz');
  const steps = $$('.quiz__step', quiz);
  const answers = new Array(Q.length).fill(null);
  let cur = 0;
  const quizRadar = buildRadar($('#quizRadar'), 112, { labels: SHORT });
  const show = (name) => steps.forEach((s) => s.classList.toggle('is-active', s.dataset.step === name));
  const dimScores = () => DIMS.map((_, d) => {
    const vals = Q.map((q, i) => (q[0] === d && answers[i] != null ? answers[i] + 1 : null)).filter((v) => v != null);
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  });
  const fmt = (n) => n.toFixed(1).replace('.', ',');

  function renderQ() {
    const [d, text, opts] = Q[cur];
    $('#qDim').textContent = DIMS[d];
    $('#qNum').textContent = cur + 1;
    $('#qBar').style.width = `${(cur / Q.length) * 100}%`;
    $('#qText').textContent = text;
    $('#qPrev').style.visibility = cur ? 'visible' : 'hidden';
    const box = $('#qOpts');
    box.innerHTML = '';
    opts.forEach((o, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'opt';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(answers[cur] === i));
      b.style.animationDelay = `${i * 0.05}s`;
      b.innerHTML = `<span class="opt__k">${i + 1}</span><span></span>`;
      b.lastChild.textContent = o;
      b.addEventListener('click', () => choose(i));
      box.append(b);
    });
    quizRadar.focus(d);
  }
  function choose(i) {
    answers[cur] = i;
    $$('.opt', quiz).forEach((b, k) => b.setAttribute('aria-checked', String(k === i)));
    quizRadar.set(dimScores());
    setTimeout(() => {
      if (cur < Q.length - 1) { cur++; renderQ(); } else finish();
    }, reduce ? 0 : 320);
  }
  function finish() {
    $('#qBar').style.width = '100%';
    const s = dimScores();
    const avg = s.reduce((a, b) => a + b, 0) / 5;
    const low = s.indexOf(Math.min(...s));
    quizRadar.set(s);
    quizRadar.focus(low);
    $('#rScore').textContent = fmt(avg);
    $('#rLevel').textContent = LEVELS.find(([lim]) => avg < lim)[1];
    $('#rBars').innerHTML = '';
    s.forEach((v, i) => {
      const li = document.createElement('li');
      if (i === low) li.className = 'is-low';
      li.innerHTML = `<span></span><b>${fmt(v)}</b><i style="--w:0%"></i>`;
      li.firstChild.textContent = DIMS[i];
      $('#rBars').append(li);
      requestAnimationFrame(() => requestAnimationFrame(() => li.lastChild.style.setProperty('--w', `${(v / 5) * 100}%`)));
    });
    $('#rLeak').textContent = DIMS[low];
    $('#rLeakTip').textContent = TIPS[low];
    $('#chartCta').hidden = false;
    show('result');
    quiz.dataset.result = JSON.stringify({ avg, s, low });
    try { localStorage.setItem('amistos_radar', JSON.stringify({ answers, at: Date.now() })); } catch (_) { /* ignore */ }
  }

  $('#quizStart').addEventListener('click', () => { show('q'); renderQ(); });
  $('#qPrev').addEventListener('click', () => { if (cur > 0) { cur--; renderQ(); } });
  $('#toLead').addEventListener('click', () => { show('lead'); $('#chartCta').hidden = true; setTimeout(() => $('#fNome').focus({ preventScroll: true }), 300); });
  $('#quizRestart').addEventListener('click', () => {
    answers.fill(null); cur = 0; quizRadar.set([0, 0, 0, 0, 0]); $('#chartCta').hidden = true; show('q'); renderQ();
  });
  document.addEventListener('keydown', (e) => {
    if (!$('[data-step="q"]').classList.contains('is-active')) return;
    if (/^[1-5]$/.test(e.key) && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) choose(+e.key - 1);
  });

  // phone mask
  $('#fWhats').addEventListener('input', (e) => {
    let d = e.target.value.replace(/\D/g, '').slice(0, 11);
    if (d.length > 6) d = `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
    else if (d.length > 2) d = `(${d.slice(0, 2)}) ${d.slice(2)}`;
    e.target.value = d;
  });

  $('#leadForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    let ok = true;
    $$('.field', f).forEach((fd) => {
      const inp = $('input, select', fd);
      let valid = inp.checkValidity() && inp.value.trim() !== '';
      if (inp.id === 'fWhats') valid = inp.value.replace(/\D/g, '').length >= 10;
      fd.classList.toggle('is-invalid', !valid);
      ok = ok && valid;
    });
    if (!$('#fLgpd').checked) ok = false;
    $('#leadErr').textContent = ok ? '' : 'Confira os campos destacados e o aceite da LGPD.';
    if (!ok) return;

    const data = Object.fromEntries(new FormData(f));
    const r = JSON.parse(quiz.dataset.result || '{}');
    const lines = DIMS.map((d, i) => `• ${d}: ${fmt(r.s[i])}/5`).join('\n');
    const msg = `Olá, Tay! Acabei de fazer o Radar 360 na landing page.\n\n` +
      `Nome: ${data.nome}\nEmpresa: ${data.empresa} (${data.setor}, ${data.colaboradores} colaboradores)\nE-mail: ${data.email}\n\n` +
      `Maturidade geral: ${fmt(r.avg)}/5\n${lines}\n\nMaior vazamento: ${DIMS[r.low]}.\nQuero receber meu plano de ação.`;

    // Salva o lead no CRM (Supabase). O visitante só consegue criar, nunca ler.
    const payload = {
      nome: data.nome.trim(), email: data.email.trim(), whatsapp: data.whatsapp, empresa: data.empresa.trim(),
      setor: data.setor, colaboradores: data.colaboradores, lgpd: true,
      score: Math.round(r.avg * 10) / 10,
      dims: r.s.map((v) => Math.round(v * 10) / 10),
      maior_vazamento: DIMS[r.low],
      respostas: Q.map((q, i) => ({ dim: DIMS[q[0]], pergunta: q[1], nota: answers[i] + 1, resposta: q[2][answers[i]] })),
      origem: 'landing-radar-360',
    };
    fetch(`${CRM.url}/rest/v1/leads`, {
      method: 'POST',
      headers: { apikey: CRM.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => { try { localStorage.setItem('amistos_lead_pendente', JSON.stringify(payload)); } catch (_) { /* ignore */ } });
    window.dispatchEvent(new CustomEvent('amistos:lead', { detail: payload }));
    if (window.dataLayer) window.dataLayer.push({ event: 'generate_lead', form: 'radar360', score: r.avg });

    $('#dName').textContent = data.nome.split(' ')[0];
    $('#dWhats').href = waUrl(msg);
    show('done');
  });

  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();
})();
