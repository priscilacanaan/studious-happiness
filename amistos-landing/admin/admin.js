/* AMISTOS · Painel de Leads (admin / superadmin) */
(() => {
  // Chave pública (publishable): pode ficar no navegador. Quem garante o acesso são as regras (RLS) do banco.
  const CFG = { url: 'https://trfbgdqqovsrwgbgumxf.supabase.co', key: 'sb_publishable_XwxOtMD7nkcsIdexipkMFw_igZea3O2' };
  const DEMO = new URLSearchParams(location.search).has('demo');

  const STAGES = [
    { id: 'novo', label: 'Novos', color: '#5B8DEF' },
    { id: 'contato', label: 'Em contato', color: '#EBC05F' },
    { id: 'diagnostico', label: 'Diagnóstico agendado', color: '#A77BF3' },
    { id: 'proposta', label: 'Proposta enviada', color: '#F39C4B' },
    { id: 'ganho', label: 'Fechado', color: '#3FB68B' },
    { id: 'perdido', label: 'Perdido', color: '#8A96A3' },
  ];
  const STAGE = Object.fromEntries(STAGES.map((s) => [s.id, s]));
  const DIMS = ['Gestão e Monitoramento', 'Eficiência Operacional', 'Máquina de Vendas', 'Diferencial e Inovação', 'Presença e Tecnologia'];
  const SHORT = ['Gestão', 'Operação', 'Vendas', 'Inovação', 'Tecnologia'];
  const ORIGENS = { 'landing-radar-360': 'Radar 360', indicacao: 'Indicação', evento: 'Evento', whatsapp: 'WhatsApp', instagram: 'Instagram', linkedin: 'LinkedIn', outro: 'Outro' };

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const h = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => {
      if (v == null || v === false) return;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (k === 'style') n.style.cssText = v;
      else n.setAttribute(k, v === true ? '' : v);
    });
    kids.flat().forEach((c) => c != null && n.append(c.nodeType ? c : document.createTextNode(String(c))));
    return n;
  };
  const brl = (n) => (n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  const fmt1 = (n) => (n == null ? '–' : Number(n).toFixed(1).replace('.', ','));
  const initials = (s = '') => s.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
  const ago = (d) => {
    const s = (Date.now() - new Date(d)) / 1000;
    if (s < 60) return 'agora';
    if (s < 3600) return `há ${Math.floor(s / 60)} min`;
    if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
    if (s < 86400 * 30) return `há ${Math.floor(s / 86400)} d`;
    return new Date(d).toLocaleDateString('pt-BR');
  };
  const onlyDigits = (s = '') => s.replace(/\D/g, '');
  const waLink = (phone, text) => {
    let d = onlyDigits(phone);
    if (d.length <= 11) d = `55${d}`;
    return `https://api.whatsapp.com/send?phone=${d}&text=${encodeURIComponent(text)}`;
  };
  const scoreClass = (s) => (s == null ? '' : s < 2 ? 'is-low' : s < 3.4 ? 'is-mid' : 'is-high');

  function toast(msg, kind = '') {
    const t = h('div', { class: `toast ${kind}`, text: msg });
    $('#toasts').append(t);
    setTimeout(() => t.classList.add('is-out'), 3800);
    setTimeout(() => t.remove(), 4300);
  }

  /* =====================================================================
     DADOS: Supabase de verdade, ou modo demonstração (?demo) para ver o painel sem login
     ===================================================================== */
  const api = DEMO ? demoApi() : realApi();

  function realApi() {
    const sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, detectSessionInUrl: true } });
    const ok = ({ data, error }) => { if (error) throw error; return data; };
    let uid = null;
    return {
      demo: false,
      onAuth: (cb) => sb.auth.onAuthStateChange((ev, session) => cb(ev, session)),
      session: async () => (await sb.auth.getSession()).data.session,
      login: (email, password) => sb.auth.signInWithPassword({ email, password }).then(ok),
      signup: (email, password) => sb.auth.signUp({ email, password, options: { emailRedirectTo: location.href.split('#')[0].split('?')[0] } }).then(ok),
      reset: (email) => sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.split('#')[0].split('?')[0] }).then(ok),
      newPassword: (password) => sb.auth.updateUser({ password }).then(ok),
      logout: () => sb.auth.signOut(),
      me: async (session) => {
        uid = session.user.id;
        const data = ok(await sb.from('admins').select('*').eq('user_id', uid).maybeSingle());
        return { id: uid, email: session.user.email, role: data ? data.role : null };
      },
      leads: async () => ok(await sb.from('leads').select('*').order('posicao', { ascending: true })),
      updateLead: async (id, patch) => ok(await sb.from('leads').update(patch).eq('id', id).select().single()),
      createLead: async (row) => ok(await sb.from('leads').insert(row).select().single()),
      deleteLead: async (id) => ok(await sb.from('leads').delete().eq('id', id)),
      activities: async (leadId) => ok(await sb.from('lead_atividades').select('*').eq('lead_id', leadId).order('created_at', { ascending: false })),
      addNote: async (leadId, texto, email) => ok(await sb.from('lead_atividades').insert({ lead_id: leadId, texto, autor: uid, autor_email: email, tipo: 'nota' })),
      team: async () => ok(await sb.from('admins').select('*').order('created_at')),
      invites: async () => ok(await sb.from('admin_invites').select('*').order('created_at')),
      invite: async (email, role) => ok(await sb.from('admin_invites').insert({ email, role, invited_by: uid })),
      cancelInvite: async (email) => ok(await sb.from('admin_invites').delete().eq('email', email)),
      setRole: async (userId, role) => ok(await sb.from('admins').update({ role }).eq('user_id', userId)),
      removeAdmin: async (userId) => ok(await sb.from('admins').delete().eq('user_id', userId)),
      subscribe: (cb) => {
        const ch = sb.channel('crm-live')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'leads' }, cb)
          .subscribe((st) => $('.side__live').classList.toggle('is-off', st !== 'SUBSCRIBED'));
        return () => sb.removeChannel(ch);
      },
    };
  }

  function demoApi() {
    const now = Date.now();
    const day = 86400000;
    const mk = (i, nome, empresa, setor, status, score, dims, dAgo, valor = null) => ({
      id: `demo-${i}`, nome, empresa, setor, status, score, dims, valor,
      email: `${nome.split(' ')[0].toLowerCase()}@${empresa.toLowerCase().replace(/[^a-z]/g, '')}.com.br`,
      whatsapp: '(11) 9' + String(80000000 + i * 1234567).slice(0, 4) + '-' + String(1000 + i * 37).slice(0, 4),
      colaboradores: ['1 a 10', '11 a 50', '51 a 100'][i % 3],
      maior_vazamento: DIMS[dims.indexOf(Math.min(...dims))],
      origem: i % 4 === 3 ? 'indicacao' : 'landing-radar-360',
      created_at: new Date(now - dAgo * day).toISOString(), updated_at: new Date(now - dAgo * day).toISOString(),
      posicao: i, responsavel: i % 3 === 0 ? 'demo-me' : null, respostas: null,
    });
    const leads = [
      mk(1, 'Marina Duarte', 'Café Raiz', 'Varejo', 'novo', 2.1, [2, 1.7, 2.3, 2, 2.3], 0.02),
      mk(2, 'Ricardo Lemos', 'Lemos Engenharia', 'Serviços', 'novo', 2.8, [3.3, 2.7, 2.3, 3, 2.7], 0.4),
      mk(3, 'Patrícia Gomes', 'Clínica Viva', 'Saúde', 'novo', 1.7, [1.3, 2, 1.7, 1.3, 2], 1.2),
      mk(4, 'André Siqueira', 'AS Metais', 'Manufatura', 'contato', 3.1, [3.7, 3, 2.3, 3, 3.3], 2),
      mk(5, 'Juliana Prado', 'Prado Educação', 'Educação', 'contato', 2.4, [2.7, 2, 2.3, 2.7, 2.3], 3),
      mk(6, 'Felipe Nunes', 'Nunes Contábil', 'Financeiro', 'diagnostico', 2.9, [3.7, 3, 2.7, 2, 3], 5, 6500),
      mk(7, 'Camila Rocha', 'Bistrô Rocha', 'Varejo', 'proposta', 2.2, [2.3, 1.7, 2.7, 2, 2.3], 8, 12000),
      mk(8, 'Thiago Alves', 'TA Tech', 'Tecnologia', 'proposta', 3.6, [4, 3.7, 3, 3.3, 4], 9, 18500),
      mk(9, 'Beatriz Lima', 'Lima Odonto', 'Saúde', 'ganho', 2.6, [2.7, 2.3, 3, 2.3, 2.7], 15, 9800),
      mk(10, 'Gustavo Reis', 'Reis Logística', 'Serviços', 'perdido', 3.0, [3, 3.3, 2.7, 2.7, 3.3], 20),
    ];
    const acts = { 'demo-4': [{ id: 'a1', tipo: 'nota', texto: 'Liguei, pediu retorno na quinta às 10h.', autor_email: 'demo@amistos.com.br', created_at: new Date(now - day).toISOString() }] };
    const team = [{ user_id: 'demo-me', email: 'prioliveradm@gmail.com', role: 'superadmin', created_at: new Date(now - 30 * day).toISOString() }, { user_id: 'demo-2', email: 'tayane@amistos.com.br', role: 'admin', created_at: new Date(now - 20 * day).toISOString() }];
    const invites = [];
    const wait = (v) => new Promise((r) => setTimeout(() => r(v), 120));
    return {
      demo: true,
      onAuth: () => {},
      session: async () => ({ user: { id: 'demo-me', email: 'prioliveradm@gmail.com' } }),
      me: async () => ({ id: 'demo-me', email: 'prioliveradm@gmail.com', role: 'superadmin' }),
      logout: async () => { location.search = ''; },
      leads: async () => wait(leads.map((l) => ({ ...l }))),
      updateLead: async (id, patch) => {
        const l = leads.find((x) => x.id === id);
        if (patch.status && patch.status !== l.status) (acts[id] = acts[id] || []).unshift({ id: Math.random(), tipo: 'status', texto: `${l.status}→${patch.status}`, autor_email: 'prioliveradm@gmail.com', created_at: new Date().toISOString() });
        Object.assign(l, patch, { updated_at: new Date().toISOString() });
        return wait({ ...l });
      },
      createLead: async (row) => { const l = { ...row, id: `demo-${Math.random()}`, status: 'novo', created_at: new Date().toISOString(), posicao: -Date.now() }; leads.push(l); return wait(l); },
      deleteLead: async (id) => { leads.splice(leads.findIndex((x) => x.id === id), 1); return wait(); },
      activities: async (id) => wait([...(acts[id] || [])]),
      addNote: async (id, texto, email) => { (acts[id] = acts[id] || []).unshift({ id: Math.random(), tipo: 'nota', texto, autor_email: email, created_at: new Date().toISOString() }); return wait(); },
      team: async () => wait([...team]),
      invites: async () => wait([...invites]),
      invite: async (email, role) => { invites.push({ email, role, created_at: new Date().toISOString() }); return wait(); },
      cancelInvite: async (email) => { invites.splice(invites.findIndex((i) => i.email === email), 1); return wait(); },
      setRole: async (uid, role) => { team.find((t) => t.user_id === uid).role = role; return wait(); },
      removeAdmin: async (uid) => { team.splice(team.findIndex((t) => t.user_id === uid), 1); return wait(); },
      subscribe: () => () => {},
    };
  }

  /* =====================================================================
     ESTADO
     ===================================================================== */
  const state = { me: null, leads: [], team: [], openId: null, unsub: null };
  const isSuper = () => state.me && state.me.role === 'superadmin';
  const show = (id) => ['auth', 'pending', 'app'].forEach((s) => { $(`#${s}`).hidden = s !== id; });

  /* =====================================================================
     LOGIN
     ===================================================================== */
  const AUTH_COPY = {
    login: ['Bem-vinda de volta', 'Entre com seu e-mail e senha.', 'Entrar', 'current-password'],
    signup: ['Primeiro acesso', 'Use o e-mail em que você foi convidada e crie uma senha (mínimo 8 caracteres).', 'Criar minha senha', 'new-password'],
    reset: ['Esqueci a senha', 'Enviaremos um link para você criar uma senha nova.', 'Enviar link', ''],
    newpass: ['Crie sua nova senha', 'Mínimo de 8 caracteres.', 'Salvar nova senha', 'new-password'],
  };
  let authMode = 'login';
  function setAuthMode(m) {
    authMode = m;
    const [t, s, b, ac] = AUTH_COPY[m];
    $('#authTitle').textContent = t; $('#authSub').textContent = s; $('#authBtn').textContent = b;
    $('#pwWrap').hidden = m === 'reset';
    $('#aEmail').closest('.fld').hidden = m === 'newpass';
    $('#aPass').autocomplete = ac;
    $('#authMsg').textContent = ''; $('#authMsg').className = 'auth__msg';
    $$('[data-auth]').forEach((b2) => b2.classList.toggle('is-active', b2.dataset.auth === m));
    $('.tabs').hidden = m === 'newpass';
  }
  $$('[data-auth]').forEach((b) => b.addEventListener('click', () => setAuthMode(b.dataset.auth)));
  $('#eye').addEventListener('click', () => { const p = $('#aPass'); p.type = p.type === 'password' ? 'text' : 'password'; });

  const authErr = (e) => {
    const m = (e && e.message) || '';
    if (/Invalid login/i.test(m)) return 'E-mail ou senha incorretos.';
    if (/Email not confirmed/i.test(m)) return 'Confirme seu e-mail primeiro: abra o link que enviamos para a sua caixa de entrada.';
    if (/already registered/i.test(m)) return 'Este e-mail já tem cadastro. Use “Entrar” ou “Esqueci a senha”.';
    if (/rate limit|seconds/i.test(m)) return 'Muitas tentativas seguidas. Aguarde um minuto e tente de novo.';
    if (/Password should/i.test(m)) return 'A senha precisa ter pelo menos 8 caracteres.';
    return m || 'Algo deu errado. Tente de novo.';
  };

  $('#authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('#aEmail').value.trim().toLowerCase();
    const pass = $('#aPass').value;
    const msg = $('#authMsg');
    const btn = $('#authBtn');
    if (authMode !== 'newpass' && !/^\S+@\S+\.\S+$/.test(email)) { msg.textContent = 'Digite um e-mail válido.'; return; }
    if (authMode !== 'reset' && pass.length < 8) { msg.textContent = 'A senha precisa ter pelo menos 8 caracteres.'; return; }
    btn.disabled = true; btn.classList.add('is-loading');
    try {
      if (authMode === 'login') { const { session } = await api.login(email, pass); await enter(session); }
      if (authMode === 'signup') {
        const r = await api.signup(email, pass);
        if (r.session) await enter(r.session);
        else { msg.className = 'auth__msg is-ok'; msg.textContent = `Pronto! Enviamos um link de confirmação para ${email}. Clique nele e depois volte aqui para entrar.`; }
      }
      if (authMode === 'reset') { await api.reset(email); msg.className = 'auth__msg is-ok'; msg.textContent = 'Se este e-mail tiver cadastro, o link chega em instantes.'; }
      if (authMode === 'newpass') { await api.newPassword(pass); toast('Senha atualizada.', 'is-ok'); const s = await api.session(); if (s) await enter(s); }
    } catch (err) { msg.className = 'auth__msg'; msg.textContent = authErr(err); }
    btn.disabled = false; btn.classList.remove('is-loading');
  });

  $$('[data-logout]').forEach((b) => b.addEventListener('click', async () => {
    if (state.unsub) state.unsub();
    await api.logout();
    state.me = null;
    setAuthMode('login');
    show('auth');
  }));

  async function enter(session) {
    state.me = await api.me(session);
    if (!state.me.role) { $('#pendingEmail').textContent = state.me.email; show('pending'); return; }
    $('#meEmail').textContent = state.me.email;
    $('#meAvatar').textContent = initials(state.me.email);
    $('#meRole').textContent = state.me.role === 'superadmin' ? 'Superadmin' : 'Admin';
    $('#meRole').classList.toggle('is-super', isSuper());
    $$('[data-super]').forEach((el) => { el.hidden = !isSuper(); });
    show('app');
    await Promise.all([loadLeads(), loadTeam()]);
    if (state.unsub) state.unsub();
    state.unsub = api.subscribe(onLive);
  }

  /* =====================================================================
     PIPELINE
     ===================================================================== */
  async function loadLeads() {
    try {
      state.leads = await api.leads();
      $('#lastSync').textContent = `${state.leads.length} leads · atualizado ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}${api.demo ? ' · modo demonstração' : ''}`;
      fillSetores();
      render();
    } catch (err) { toast(`Não consegui carregar os leads: ${err.message}`, 'is-err'); }
  }

  let liveTimer;
  function onLive(payload) {
    if (payload.eventType === 'INSERT') {
      const n = payload.new;
      toast(`Novo lead: ${n.nome} · ${n.empresa}`, 'is-ok');
      document.title = '● Novo lead · AMISTOS';
      setTimeout(() => { document.title = 'AMISTOS · Painel de Leads'; }, 6000);
    }
    clearTimeout(liveTimer);
    liveTimer = setTimeout(async () => {
      await loadLeads();
      if (state.openId) refreshDrawer();
    }, 250);
  }

  function fillSetores() {
    const sel = $('#fSetor');
    const cur = sel.value;
    const setores = [...new Set(state.leads.map((l) => l.setor).filter(Boolean))].sort();
    sel.replaceChildren(h('option', { value: '', text: 'Todos os setores' }), ...setores.map((s) => h('option', { value: s, text: s })));
    sel.value = setores.includes(cur) ? cur : '';
  }

  const filtered = () => {
    const q = $('#q').value.trim().toLowerCase();
    const setor = $('#fSetor').value;
    return state.leads.filter((l) => (!setor || l.setor === setor) &&
      (!q || [l.nome, l.empresa, l.email, l.whatsapp].some((v) => (v || '').toLowerCase().includes(q))));
  };
  $('#q').addEventListener('input', () => render());
  $('#fSetor').addEventListener('change', () => render());

  function renderKpis(list) {
    const week = Date.now() - 7 * 86400000;
    const novos7 = list.filter((l) => new Date(l.created_at) > week).length;
    const andamento = list.filter((l) => ['contato', 'diagnostico', 'proposta'].includes(l.status));
    const ganhos = list.filter((l) => l.status === 'ganho').length;
    const perdidos = list.filter((l) => l.status === 'perdido').length;
    const taxa = ganhos + perdidos ? Math.round((ganhos / (ganhos + perdidos)) * 100) : null;
    const scores = list.map((l) => l.score).filter((s) => s != null);
    const media = scores.length ? scores.reduce((a, b) => a + Number(b), 0) / scores.length : null;
    const pipe = andamento.reduce((a, l) => a + Number(l.valor || 0), 0);
    const fechado = list.filter((l) => l.status === 'ganho').reduce((a, l) => a + Number(l.valor || 0), 0);
    const k = [
      ['Leads', list.length, `${novos7} nos últimos 7 dias`],
      ['Em negociação', andamento.length, `${brl(pipe)} em aberto`],
      ['Fechados', ganhos, fechado ? brl(fechado) : 'Nenhum valor ainda'],
      ['Taxa de ganho', taxa == null ? '–' : `${taxa}%`, `${ganhos} ganhos · ${perdidos} perdidos`],
      ['Maturidade média', fmt1(media), 'Nota do Radar 360 (0 a 5)'],
    ];
    $('#kpis').replaceChildren(...k.map(([l, v, s]) => h('div', { class: 'kpi' }, h('small', { text: l }), h('strong', { text: v }), h('span', { text: s }))));
  }

  function render() {
    const list = filtered();
    renderKpis(list);
    const ownerOf = Object.fromEntries(state.team.map((t) => [t.user_id, t.email]));
    const cols = STAGES.map((st) => {
      const items = list.filter((l) => l.status === st.id).sort((a, b) => a.posicao - b.posicao);
      const total = items.reduce((a, l) => a + Number(l.valor || 0), 0);
      const zone = h('div', { class: 'col__list', 'data-status': st.id },
        items.length ? items.map((l) => card(l, ownerOf)) : h('p', { class: 'col__empty', text: 'Arraste um card para cá' }));
      wireDrop(zone);
      return h('section', { class: 'col', style: `--c:${st.color}` },
        h('header', { class: 'col__head' },
          h('span', { class: 'col__dot' }),
          h('b', { text: st.label }),
          h('span', { class: 'col__count', text: items.length }),
          total ? h('span', { class: 'col__sum', text: brl(total) }) : null),
        zone);
    });
    $('#board').replaceChildren(...cols);
  }

  function card(l, ownerOf) {
    const owner = l.responsavel && ownerOf[l.responsavel];
    const fresh = Date.now() - new Date(l.created_at) < 86400000 && l.status === 'novo';
    const c = h('article', { class: `lead-card${fresh ? ' is-fresh' : ''}`, draggable: 'true', tabindex: '0', 'data-id': l.id, 'aria-label': `${l.nome}, ${l.empresa}` },
      h('div', { class: 'lead-card__top' },
        h('b', { text: l.nome }),
        l.score != null ? h('span', { class: `score-pill ${scoreClass(l.score)}`, title: 'Maturidade no Radar 360', text: fmt1(l.score) }) : null),
      h('p', { class: 'lead-card__co', text: [l.empresa, l.setor].filter(Boolean).join(' · ') }),
      l.maior_vazamento ? h('p', { class: 'lead-card__leak' }, h('span', { text: '↘' }), ` ${l.maior_vazamento}`) : null,
      h('footer', { class: 'lead-card__foot' },
        h('span', { class: 'tag', text: ORIGENS[l.origem] || l.origem }),
        l.valor ? h('span', { class: 'lead-card__val', text: brl(Number(l.valor)) }) : null,
        h('span', { class: 'lead-card__ago', text: ago(l.created_at) }),
        owner ? h('span', { class: 'avatar avatar--xs', title: owner, text: initials(owner) }) : null,
        h('a', { class: 'lead-card__wa', href: waLink(l.whatsapp, `Olá, ${l.nome.split(' ')[0]}! Aqui é da AMISTOS, recebi seu Radar 360.`), target: '_blank', rel: 'noopener', title: 'WhatsApp', onclick: (e) => e.stopPropagation(), text: '✆' })));
    c.addEventListener('click', () => openDrawer(l.id));
    c.addEventListener('keydown', (e) => { if (e.key === 'Enter') openDrawer(l.id); });
    c.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', l.id); e.dataTransfer.effectAllowed = 'move'; c.classList.add('is-dragging'); document.body.classList.add('is-dragging'); });
    c.addEventListener('dragend', () => { c.classList.remove('is-dragging'); document.body.classList.remove('is-dragging'); $$('.col__list').forEach((z) => z.classList.remove('is-over')); $$('.drop-mark').forEach((m) => m.remove()); });
    return c;
  }

  function dropIndex(zone, y) {
    const cards = $$('.lead-card:not(.is-dragging)', zone);
    const i = cards.findIndex((c) => { const r = c.getBoundingClientRect(); return y < r.top + r.height / 2; });
    return { cards, i: i === -1 ? cards.length : i };
  }
  function wireDrop(zone) {
    zone.addEventListener('dragover', (e) => {
      e.preventDefault();
      zone.classList.add('is-over');
      const { cards, i } = dropIndex(zone, e.clientY);
      let m = $('.drop-mark');
      if (!m) m = h('div', { class: 'drop-mark' });
      if (cards[i]) zone.insertBefore(m, cards[i]); else zone.append(m);
    });
    zone.addEventListener('dragleave', (e) => { if (!zone.contains(e.relatedTarget)) { zone.classList.remove('is-over'); } });
    zone.addEventListener('drop', async (e) => {
      e.preventDefault();
      const id = e.dataTransfer.getData('text/plain');
      const lead = state.leads.find((l) => l.id === id);
      if (!lead) return;
      const { cards, i } = dropIndex(zone, e.clientY);
      const ids = cards.map((c) => c.dataset.id).filter((x) => x !== id);
      const pos = (k) => state.leads.find((l) => l.id === ids[k]).posicao;
      const before = i > 0 ? pos(i - 1) : null;
      const after = i < ids.length ? pos(i) : null;
      const posicao = before == null && after == null ? Date.now() / 1000 : before == null ? after - 1000 : after == null ? before + 1000 : (before + after) / 2;
      const status = zone.dataset.status;
      await moveLead(lead, { status, posicao });
    });
  }

  async function moveLead(lead, patch) {
    const prev = { status: lead.status, posicao: lead.posicao };
    const changedStage = patch.status && patch.status !== lead.status;
    Object.assign(lead, patch);
    render();
    try {
      const saved = await api.updateLead(lead.id, patch);
      Object.assign(lead, saved);
      if (changedStage) {
        toast(`${lead.nome} → ${STAGE[patch.status].label}`, patch.status === 'ganho' ? 'is-win' : '');
        if (patch.status === 'ganho') confetti();
      }
      if (state.openId === lead.id) refreshDrawer();
    } catch (err) {
      Object.assign(lead, prev);
      render();
      toast(`Não salvou: ${err.message}`, 'is-err');
    }
  }

  function confetti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colors = ['#EBC05F', '#F4D68F', '#3FB68B', '#ffffff', '#5B8DEF'];
    for (let i = 0; i < 70; i++) {
      const p = h('i', { class: 'confetti', style: `left:${50 + (Math.random() - 0.5) * 40}vw;background:${colors[i % colors.length]};--x:${(Math.random() - 0.5) * 600}px;--r:${Math.random() * 720}deg;animation-delay:${Math.random() * 0.2}s` });
      document.body.append(p);
      setTimeout(() => p.remove(), 1800);
    }
  }

  /* CSV */
  $('#exportBtn').addEventListener('click', () => {
    const cols = ['created_at', 'nome', 'empresa', 'email', 'whatsapp', 'setor', 'colaboradores', 'status', 'score', 'maior_vazamento', 'valor', 'origem'];
    const esc = (v) => {
      let s = v == null ? '' : String(v);
      if (/^[=+\-@]/.test(s)) s = `'${s}`; // evita fórmulas no Excel
      return `"${s.replace(/"/g, '""')}"`;
    };
    const rows = filtered().map((l) => cols.map((c) => esc(c === 'status' ? STAGE[l.status].label : l[c])).join(';'));
    const blob = new Blob([`﻿${cols.join(';')}\n${rows.join('\n')}`], { type: 'text/csv;charset=utf-8' });
    const a = h('a', { href: URL.createObjectURL(blob), download: `leads-amistos-${new Date().toISOString().slice(0, 10)}.csv` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  /* Novo lead manual */
  $('#newLeadBtn').addEventListener('click', () => { $('#newLeadForm').reset(); $('#newLeadMsg').textContent = ''; $('#newLead').showModal(); });
  $('#newLeadForm').addEventListener('submit', async (e) => {
    if (e.submitter && e.submitter.value === 'cancel') return;
    e.preventDefault();
    const f = e.target;
    if (!f.checkValidity()) { $('#newLeadMsg').textContent = 'Preencha nome, empresa, e-mail e WhatsApp.'; return; }
    const row = Object.fromEntries(new FormData(f));
    try {
      const l = await api.createLead(row);
      $('#newLead').close();
      toast(`${l.nome} criado em Novos.`, 'is-ok');
      await loadLeads();
    } catch (err) { $('#newLeadMsg').textContent = err.message; }
  });

  /* =====================================================================
     DRAWER
     ===================================================================== */
  $('#dStatus').append(...STAGES.map((s) => h('option', { value: s.id, text: s.label })));

  function openDrawer(id) {
    state.openId = id;
    $('#drawer').classList.add('is-open');
    $('#drawer').setAttribute('aria-hidden', 'false');
    $('#scrim').hidden = false;
    refreshDrawer();
    setTimeout(() => $('#dClose').focus(), 50);
  }
  function closeDrawer() {
    state.openId = null;
    $('#drawer').classList.remove('is-open');
    $('#drawer').setAttribute('aria-hidden', 'true');
    $('#scrim').hidden = true;
  }
  $('#dClose').addEventListener('click', closeDrawer);
  $('#scrim').addEventListener('click', closeDrawer);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && state.openId) closeDrawer(); });

  const current = () => state.leads.find((l) => l.id === state.openId);

  async function refreshDrawer() {
    const l = current();
    if (!l) { closeDrawer(); return; }
    $('#dWhen').textContent = `${ORIGENS[l.origem] || l.origem} · ${new Date(l.created_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}`;
    $('#dTitle').textContent = l.nome;
    $('#dCompany').textContent = `${l.empresa} · ${l.email} · ${l.whatsapp}`;
    $('#dWa').href = waLink(l.whatsapp, `Olá, ${l.nome.split(' ')[0]}! Aqui é da AMISTOS. Vi seu Radar 360${l.maior_vazamento ? ` e o ponto que mais chamou atenção foi ${l.maior_vazamento}` : ''}. Podemos conversar?`);
    $('#dMail').href = `mailto:${l.email}?subject=${encodeURIComponent('Seu Radar 360 · AMISTOS')}`;
    $('#dStatus').value = l.status;
    $('#dValor').value = l.valor ? Number(l.valor).toLocaleString('pt-BR') : '';
    $('#dSetor').textContent = [l.setor, l.colaboradores && `${l.colaboradores} pessoas`].filter(Boolean).join(' · ') || '–';
    const owner = $('#dOwner');
    owner.replaceChildren(h('option', { value: '', text: 'Sem responsável' }), ...state.team.map((t) => h('option', { value: t.user_id, text: t.email })));
    owner.value = l.responsavel || '';
    $('#dDelete').hidden = !isSuper();

    const hasScore = l.score != null && Array.isArray(l.dims);
    $('.score').hidden = !hasScore;
    if (hasScore) {
      drawRadar($('#dRadar'), l.dims);
      $('#dScore').textContent = `${fmt1(l.score)}/5`;
      $('#dLeak').textContent = l.maior_vazamento || '–';
    }
    const ans = Array.isArray(l.respostas) ? l.respostas : [];
    $('#dAnswersWrap').hidden = !ans.length;
    $('#dAnswers').replaceChildren(...ans.map((a) => h('li', {},
      h('small', { text: a.dim }), h('b', { text: a.pergunta }),
      h('span', {}, h('i', { class: `score-pill ${scoreClass(a.nota)}`, text: a.nota }), ` ${a.resposta}`))));

    try {
      const acts = await api.activities(l.id);
      if (state.openId !== l.id) return;
      const items = acts.map((a) => {
        let txt = a.texto;
        if (a.tipo === 'status') { const [from, to] = a.texto.split('→'); txt = `Moveu de “${(STAGE[from] || {}).label || from}” para “${(STAGE[to] || {}).label || to}”`; }
        return h('li', { class: `tl tl--${a.tipo}` },
          h('span', { class: 'tl__dot' }),
          h('div', {}, h('p', { text: txt }), h('small', { text: `${a.autor_email || 'sistema'} · ${ago(a.created_at)}` })));
      });
      items.push(h('li', { class: 'tl tl--sistema' }, h('span', { class: 'tl__dot' }),
        h('div', {}, h('p', { text: `Lead criado via ${ORIGENS[l.origem] || l.origem}` }), h('small', { text: new Date(l.created_at).toLocaleString('pt-BR') }))));
      $('#dTimeline').replaceChildren(...items);
    } catch (err) { $('#dTimeline').replaceChildren(h('li', { text: `Histórico indisponível: ${err.message}` })); }
  }

  $('#dStatus').addEventListener('change', (e) => { const l = current(); if (l) moveLead(l, { status: e.target.value, posicao: Date.now() / 1000 }); });
  $('#dOwner').addEventListener('change', (e) => { const l = current(); if (l) moveLead(l, { responsavel: e.target.value || null }); });
  $('#dValor').addEventListener('change', (e) => {
    const l = current(); if (!l) return;
    const v = e.target.value.trim() ? Number(e.target.value.replace(/\./g, '').replace(',', '.').replace(/[^\d.]/g, '')) : null;
    if (v != null && Number.isNaN(v)) { toast('Valor inválido.', 'is-err'); return; }
    moveLead(l, { valor: v });
  });
  $('#dCopy').addEventListener('click', async () => {
    const l = current();
    try { await navigator.clipboard.writeText(`${l.nome} · ${l.empresa}\n${l.email}\n${l.whatsapp}`); toast('Contato copiado.'); } catch (_) { toast('Não consegui copiar.', 'is-err'); }
  });
  $('#noteForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const t = $('#noteText').value.trim();
    if (!t) return;
    try { await api.addNote(state.openId, t, state.me.email); $('#noteText').value = ''; refreshDrawer(); } catch (err) { toast(`Nota não salva: ${err.message}`, 'is-err'); }
  });
  $('#noteText').addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) $('#noteForm').requestSubmit(); });
  $('#dDelete').addEventListener('click', async () => {
    const l = current();
    if (!l || !confirm(`Excluir o lead ${l.nome} (${l.empresa})? Isso não pode ser desfeito.`)) return;
    try { await api.deleteLead(l.id); closeDrawer(); toast('Lead excluído.'); await loadLeads(); } catch (err) { toast(`Não excluiu: ${err.message}`, 'is-err'); }
  });

  function drawRadar(svg, vals) {
    const NS = 'http://www.w3.org/2000/svg';
    const R = 80;
    const pt = (i, v) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; return [Math.cos(a) * (v / 5) * R, Math.sin(a) * (v / 5) * R]; };
    const poly = (vs) => vs.map((v, i) => pt(i, v).map((n) => n.toFixed(1)).join(',')).join(' ');
    const el = (t, a) => { const n = document.createElementNS(NS, t); Object.entries(a).forEach(([k, v]) => n.setAttribute(k, v)); return n; };
    svg.replaceChildren();
    for (let k = 1; k <= 5; k++) svg.append(el('polygon', { class: 'ring', points: poly([k, k, k, k, k]) }));
    svg.append(el('polygon', { class: 'shape', points: poly(vals.map(Number)) }));
    vals.forEach((v, i) => {
      const [x, y] = pt(i, v); svg.append(el('circle', { class: 'pt', cx: x, cy: y, r: 3.5 }));
      const [lx, ly] = pt(i, 6.3);
      const t = el('text', { class: 'lbl', x: lx, y: ly + 4, 'text-anchor': Math.abs(lx) < 8 ? 'middle' : lx > 0 ? 'start' : 'end' });
      t.textContent = `${SHORT[i]} ${fmt1(v)}`;
      svg.append(t);
    });
  }

  /* =====================================================================
     EQUIPE (superadmin)
     ===================================================================== */
  $$('[data-view]').forEach((b) => b.tagName === 'BUTTON' && b.addEventListener('click', () => {
    $$('.side__nav button').forEach((x) => x.classList.toggle('is-active', x === b));
    $$('section.view').forEach((v) => v.classList.toggle('is-active', v.dataset.view === b.dataset.view));
    if (b.dataset.view === 'team') loadTeam();
  }));

  async function loadTeam() {
    try {
      state.team = await api.team();
      if (!isSuper()) return;
      const invites = await api.invites();
      $('#people').replaceChildren(...state.team.map((t) => {
        const self = t.user_id === state.me.id;
        const role = h('select', { class: 'sel sel--sm', disabled: self, 'aria-label': `Papel de ${t.email}` },
          h('option', { value: 'admin', text: 'Admin' }), h('option', { value: 'superadmin', text: 'Superadmin' }));
        role.value = t.role;
        role.addEventListener('change', async () => {
          try { await api.setRole(t.user_id, role.value); toast('Papel atualizado.', 'is-ok'); loadTeam(); } catch (err) { toast(err.message, 'is-err'); }
        });
        return h('li', {},
          h('span', { class: 'avatar', text: initials(t.email) }),
          h('div', {}, h('b', { text: t.email }), h('small', { text: self ? 'Você' : `Desde ${new Date(t.created_at).toLocaleDateString('pt-BR')}` })),
          role,
          self ? null : h('button', { class: 'icon-btn', title: 'Remover da equipe', 'aria-label': `Remover ${t.email}`, text: '✕', onclick: async () => {
            if (!confirm(`Remover ${t.email} da equipe? A pessoa perde o acesso na hora.`)) return;
            try { await api.removeAdmin(t.user_id); toast('Removida da equipe.'); loadTeam(); } catch (err) { toast(err.message, 'is-err'); }
          } }));
      }));
      $('#invites').replaceChildren(...(invites.length ? invites.map((i) => h('li', {},
        h('span', { class: 'avatar avatar--ghost', text: '✉' }),
        h('div', {}, h('b', { text: i.email }), h('small', { text: `${i.role === 'superadmin' ? 'Superadmin' : 'Admin'} · aguardando primeiro acesso` })),
        h('button', { class: 'icon-btn', title: 'Cancelar convite', 'aria-label': `Cancelar convite de ${i.email}`, text: '✕', onclick: async () => {
          try { await api.cancelInvite(i.email); loadTeam(); } catch (err) { toast(err.message, 'is-err'); }
        } }))) : [h('li', { class: 'muted', text: 'Nenhum convite pendente.' })]));
    } catch (err) { toast(`Equipe: ${err.message}`, 'is-err'); }
  }

  $('#inviteForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('#iEmail').value.trim().toLowerCase();
    const msg = $('#inviteMsg');
    if (!/^\S+@\S+\.\S+$/.test(email)) { msg.className = 'auth__msg'; msg.textContent = 'E-mail inválido.'; return; }
    try {
      await api.invite(email, $('#iRole').value);
      msg.className = 'auth__msg is-ok';
      msg.textContent = `Convite registrado. Mande para ${email} o link deste painel e peça para usar “Primeiro acesso”.`;
      $('#iEmail').value = '';
      loadTeam();
    } catch (err) { msg.className = 'auth__msg'; msg.textContent = /duplicate/i.test(err.message) ? 'Este e-mail já tem convite.' : err.message; }
  });

  /* =====================================================================
     INÍCIO
     ===================================================================== */
  api.onAuth((ev) => { if (ev === 'PASSWORD_RECOVERY') { show('auth'); setAuthMode('newpass'); } });
  (async () => {
    if (DEMO) document.body.classList.add('is-demo');
    try {
      const s = await api.session();
      if (s && !/type=recovery/.test(location.hash)) await enter(s);
      else if (!s) show('auth');
    } catch (err) { show('auth'); $('#authMsg').textContent = authErr(err); }
    setInterval(() => { if (!$('#app').hidden) render(); }, 60000);
  })();
})();
