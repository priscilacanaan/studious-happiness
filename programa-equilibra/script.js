// =====================================================
// CONFIGURAÇÃO: troque aqui os dados reais do programa
// =====================================================
const CONFIG = {
  // Só números, com DDI e DDD. Ex.: "5511999999999"
  whatsapp: "", // [EDITAR]
};

// Ano no rodapé
document.getElementById("ano").textContent = new Date().getFullYear();

// Sombra no topo ao rolar
const topo = document.getElementById("topo");
addEventListener("scroll", () => topo.classList.toggle("rolou", scrollY > 10), { passive: true });

// Menu mobile
const menuBtn = document.querySelector(".menu-btn");
const menu = document.getElementById("menu");
menuBtn.addEventListener("click", () => {
  const aberto = menu.classList.toggle("aberto");
  menuBtn.setAttribute("aria-expanded", aberto);
});
menu.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
  menu.classList.remove("aberto");
  menuBtn.setAttribute("aria-expanded", false);
}));

// ---------- "Você reconhece?" ----------
const cenas = document.querySelectorAll(".cena");
const leitura = document.getElementById("leitura");

function atualizarLeitura() {
  const marcadas = [...cenas].filter(c => c.getAttribute("aria-pressed") === "true");
  const temRisco = marcadas.some(c => c.dataset.peso === "3");
  const total = marcadas.length;
  leitura.classList.toggle("leitura--forte", temRisco || total >= 3);

  let html;
  if (total === 0) {
    html = "<p>Escolha as cenas acima para ver uma leitura.</p>";
  } else if (temRisco) {
    html = `<p><strong>Obrigado por olhar para isso com coragem.</strong> Quando há autolesão, a DBT é uma das abordagens com mais pesquisa para adolescentes. Não espere a próxima crise para buscar ajuda: fale com a equipe.</p>
            <p>Se houver risco imediato, ligue 192 (SAMU) ou procure um pronto-socorro.</p>
            <a href="#contato" class="btn">Falar com a equipe agora</a>`;
  } else if (total >= 3) {
    html = `<p><strong>Vocês estão carregando muita coisa.</strong> Quando várias dessas cenas aparecem juntas, é sinal de que as emoções estão difíceis de regular, e de que a família inteira está sentindo. Isso tem tratamento, e começa por uma conversa.</p>
            <a href="#contato" class="btn">Agendar uma conversa</a>`;
  } else {
    html = `<p><strong>Essas situações são mais comuns do que parece.</strong> Nem toda fase difícil precisa de DBT, mas vale entender o que está por trás. Na conversa inicial ajudamos a ver se o programa faz sentido para vocês.</p>`;
  }
  leitura.innerHTML = html;
}

cenas.forEach(c => c.addEventListener("click", () => {
  c.setAttribute("aria-pressed", c.getAttribute("aria-pressed") !== "true");
  atualizarLeitura();
}));

// ---------- Abas de habilidades ----------
const abas = [...document.querySelectorAll('[role="tab"]')];
function ativarAba(aba) {
  abas.forEach(a => {
    const sel = a === aba;
    a.setAttribute("aria-selected", sel);
    a.tabIndex = sel ? 0 : -1;
    document.getElementById(a.getAttribute("aria-controls")).hidden = !sel;
  });
}
abas.forEach((aba, i) => {
  aba.addEventListener("click", () => ativarAba(aba));
  aba.addEventListener("keydown", e => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const prox = abas[(i + (e.key === "ArrowRight" ? 1 : -1) + abas.length) % abas.length];
    ativarAba(prox); prox.focus();
  });
});

// ---------- Termômetro ----------
const NIVEIS = [
  { ate: 2, titulo: "Tranquilo", txt: "Ótimo momento para praticar atenção plena e cuidar do básico: sono, comida, movimento. É assim que a gente fica menos vulnerável depois." },
  { ate: 4, titulo: "Incomodado", txt: "Dê nome à emoção: “estou frustrado”. Só nomear já ajuda o cérebro a baixar o volume. Depois, pergunte: o que eu preciso agora?" },
  { ate: 6, titulo: "Ficando difícil", txt: "Hora de checar os fatos: a emoção combina com a situação? Se combina, resolva o problema. Se não, tente fazer o oposto do que ela pede." },
  { ate: 8, titulo: "Quase explodindo", txt: "Não é hora de conversar sério. Use o STOP: pare, dê um passo atrás, observe, e só depois siga. Afastar-se por alguns minutos é uma habilidade, não uma fuga." },
  { ate: 10, titulo: "Crise", txt: "Mude a química do corpo: água gelada no rosto, exercício intenso por alguns minutos, respiração lenta. Primeiro o corpo acalma, depois a cabeça pensa." },
];
const range = document.getElementById("termo-range");
const num = document.getElementById("termo-num");
const nivel = document.getElementById("termo-nivel");
const card = document.getElementById("termo-card");
function atualizarTermo() {
  const v = +range.value;
  const n = NIVEIS.find(x => v <= x.ate);
  num.textContent = v;
  nivel.style.width = Math.max(v * 10, 4) + "%";
  nivel.style.backgroundPosition = `${v * 10}% 0`;
  card.innerHTML = `<h3>${n.titulo}</h3><p>${n.txt}</p>` + (v >= 7 ? `<a class="termo__link" href="#stop">Fazer o STOP guiado agora →</a>` : "");
}
range.addEventListener("input", atualizarTermo);
atualizarTermo();

// ---------- Balança do hero acompanha o mouse ----------
const balanco = document.getElementById("balanco");
if (matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) {
  document.querySelector(".hero").addEventListener("mousemove", e => {
    if (document.getElementById("arte").classList.contains("arte--3d")) return;
    const x = e.clientX / innerWidth - 0.5;
    balanco.style.animation = "none";
    balanco.style.transform = `rotate(${x * 14}deg)`;
  });
  document.querySelector(".hero").addEventListener("mouseleave", () => {
    balanco.style.transform = "";
    balanco.style.animation = "";
  });
}

// ---------- WhatsApp ----------
function linkWhats(texto) {
  if (!CONFIG.whatsapp) return null;
  return `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(texto)}`;
}
const flutuante = document.getElementById("whats");
const padrao = linkWhats("Olá! Vim pelo site e gostaria de saber mais sobre o Programa Equilibra.");
if (padrao) { flutuante.href = padrao; flutuante.target = "_blank"; flutuante.rel = "noopener"; }

document.getElementById("form").addEventListener("submit", e => {
  e.preventDefault();
  const d = new FormData(e.target);
  let t = `Olá! Meu nome é ${d.get("nome")} (${d.get("papel").toLowerCase()}).`;
  if (d.get("idade")) t += ` A criança/adolescente tem ${d.get("idade")} anos.`;
  if (d.get("msg")) t += `\n\n${d.get("msg")}`;
  t += "\n\nGostaria de saber mais sobre o Programa Equilibra.";
  const url = linkWhats(t);
  const nota = e.target.querySelector(".form__nota");
  if (url) {
    nota.innerHTML = 'Mensagem pronta. <a href="" target="_blank" rel="noopener" class="form__link">Abrir no WhatsApp</a>';
    nota.querySelector("a").href = url;
  } else {
    nota.textContent = "O WhatsApp do programa ainda está sendo configurado. Enquanto isso, use os contatos ao lado.";
  }
});

// ---------- Revelar seções ao rolar ----------
const alvos = document.querySelectorAll(".secao h2, .intro, .cena, .cartao, .jornada li, .pessoa, .idade, .dialetica, .citacao, .pais__lista li");
alvos.forEach(el => el.classList.add("revelar"));
const obs = new IntersectionObserver(entradas => {
  entradas.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add("visivel"); obs.unobserve(en.target); }
  });
}, { threshold: 0.12 });
alvos.forEach(el => obs.observe(el));
