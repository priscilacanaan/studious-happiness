// Exercício STOP guiado, com respiração 4 · 1 · 6.
(function () {
  const raiz = document.getElementById("stop");
  if (!raiz) return;
  const $ = id => document.getElementById(id);
  const respira = $("respira"), bola = $("respira-bola"), titulo = $("stop-titulo"), conta = $("stop-conta");
  const guia = $("stop-guia"), progresso = $("stop-progresso"), btn = $("stop-iniciar"), reiniciar = $("stop-reiniciar");
  const etapasLi = [...raiz.querySelectorAll(".stop__etapas li")];

  const INSPIRA = 4, SEGURA = 1, EXPIRA = 6;

  function montar(ciclos) {
    const f = [
      { etapa: "S", tipo: "etapa", dur: 5, titulo: "Pare", guia: "Congele por um instante. Não diga nada, não faça nada ainda. Só pare.", escala: 0.55 },
      { etapa: "T", tipo: "etapa", dur: 4, titulo: "Passo atrás", guia: "Se puder, afaste-se um pouco da situação. Agora vamos respirar devagar.", escala: 0.55 },
    ];
    for (let i = 1; i <= ciclos; i++) {
      const de = ` (${i} de ${ciclos})`;
      f.push({ etapa: "T", tipo: "inspira", dur: INSPIRA, titulo: "Inspire", guia: "Puxe o ar pelo nariz, enchendo a barriga" + de, escala: 1 });
      f.push({ etapa: "T", tipo: "segura", dur: SEGURA, titulo: "Segure", guia: "Segure um instante" + de, escala: 1 });
      f.push({ etapa: "T", tipo: "expira", dur: EXPIRA, titulo: "Expire", guia: "Solte o ar devagar pela boca, como se apagasse uma vela de longe" + de, escala: 0.55 });
    }
    f.push(
      { etapa: "O", tipo: "etapa", dur: 5, titulo: "Observe", guia: "O que você sente no corpo agora? Coração, mãos, respiração.", escala: 0.7 },
      { etapa: "O", tipo: "etapa", dur: 5, titulo: "Observe", guia: "Que emoção está aqui? Dê um nome a ela, sem julgar.", escala: 0.75 },
      { etapa: "O", tipo: "etapa", dur: 5, titulo: "Observe", guia: "O que está acontecendo ao seu redor? Quais são os fatos?", escala: 0.7 },
      { etapa: "P", tipo: "etapa", dur: 7, titulo: "Prossiga", guia: "Com calma, pergunte: o que eu quero que aconteça? Qual atitude ajuda e não piora?", escala: 0.75 },
    );
    return f;
  }

  let fases = [], i = 0, restante = 0, total = 0, feito = 0, rodando = false, ultimo = 0, quadro = 0;

  const ciclos = () => +(raiz.querySelector('input[name="ciclos"]:checked')?.value || 3);

  function aplicarFase() {
    const f = fases[i];
    restante = f.dur;
    titulo.textContent = f.titulo;
    guia.textContent = f.guia;
    respira.classList.toggle("respira--etapa", f.tipo === "etapa");
    respira.classList.toggle("respira--segura", f.tipo === "segura");
    respira.classList.remove("respira--parado");
    bola.style.transitionDuration = f.tipo === "etapa" ? "1.2s" : f.dur + "s";
    bola.style.transform = `scale(${f.escala})`;
    const ordem = "STOP";
    etapasLi.forEach(li => {
      const k = ordem.indexOf(li.dataset.etapa), atual = ordem.indexOf(f.etapa);
      li.classList.toggle("ativa", k === atual);
      li.classList.toggle("feita", k < atual);
    });
    if (navigator.vibrate && (f.tipo === "inspira" || f.tipo === "expira")) { try { navigator.vibrate(30); } catch (e) {} }
  }

  function laco(agora) {
    quadro = 0;
    if (!rodando) return;
    const dt = Math.min(0.25, (agora - ultimo) / 1000);
    ultimo = agora;
    restante -= dt; feito += dt;
    if (restante <= 0) {
      i++;
      if (i >= fases.length) return terminar();
      aplicarFase();
    }
    const f = fases[i];
    conta.textContent = f.tipo === "etapa" ? "" : Math.max(1, Math.ceil(restante));
    progresso.style.transform = `scaleX(${Math.min(1, feito / total)})`;
    quadro = requestAnimationFrame(laco);
  }

  function iniciar() {
    if (!fases.length || i >= fases.length) {
      fases = montar(ciclos());
      total = fases.reduce((s, f) => s + f.dur, 0);
      i = 0; feito = 0;
      aplicarFase();
    }
    rodando = true;
    btn.textContent = "Pausar";
    reiniciar.hidden = false;
    ultimo = performance.now();
    if (!quadro) quadro = requestAnimationFrame(laco);
  }

  function pausar() {
    rodando = false;
    btn.textContent = "Continuar";
    guia.textContent = "Pausado. Continue quando quiser.";
    // congela a bola onde está
    const atual = getComputedStyle(bola).transform;
    bola.style.transitionDuration = "0s";
    bola.style.transform = atual === "none" ? "" : atual;
  }

  function continuar() {
    const f = fases[i];
    guia.textContent = f.guia;
    bola.style.transitionDuration = Math.max(0.3, restante) + "s";
    requestAnimationFrame(() => { bola.style.transform = `scale(${f.escala})`; });
    iniciar();
  }

  function terminar() {
    rodando = false;
    fases = [];
    titulo.textContent = "Muito bem";
    conta.textContent = "";
    guia.textContent = "Você parou, respirou e observou antes de agir. Repita sempre que precisar. Com a prática, fica mais fácil lembrar na hora difícil.";
    respira.classList.remove("respira--etapa", "respira--segura");
    bola.style.transitionDuration = "1.5s";
    bola.style.transform = "scale(.8)";
    etapasLi.forEach(li => { li.classList.remove("ativa"); li.classList.add("feita"); });
    progresso.style.transform = "scaleX(1)";
    btn.textContent = "Fazer de novo";
    reiniciar.hidden = true;
  }

  function zerar() {
    rodando = false;
    if (quadro) cancelAnimationFrame(quadro);
    quadro = 0; fases = []; i = 0; feito = 0;
    progresso.style.transform = "scaleX(0)";
    etapasLi.forEach(li => li.classList.remove("ativa", "feita"));
    iniciar();
  }

  btn.addEventListener("click", () => {
    if (rodando) pausar();
    else if (fases.length && i < fases.length) continuar();
    else { etapasLi.forEach(li => li.classList.remove("feita")); progresso.style.transform = "scaleX(0)"; iniciar(); }
  });
  reiniciar.addEventListener("click", zerar);

  // pausa sozinho se a pessoa sair da aba
  document.addEventListener("visibilitychange", () => { if (document.hidden && rodando) pausar(); });

  // estado inicial
  respira.classList.add("respira--parado");
  bola.style.transitionDuration = "0s";
  bola.style.transform = "scale(.8)";
  conta.textContent = "";
})();
