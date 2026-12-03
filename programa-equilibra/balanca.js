// Balança 3D do hero: arraste "aceitar" e "mudar" e encontre o equilíbrio.
// Física simples de gangorra: torque = peso × distância do centro.
(function () {
  const arte = document.getElementById("arte");
  const palco = document.getElementById("balanca");
  const status = document.getElementById("bal-status");
  const sliderA = document.getElementById("bal-a");
  const sliderB = document.getElementById("bal-b");
  if (!arte || !palco || typeof THREE === "undefined") return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) {
    return; // sem WebGL: fica a balança desenhada em CSS
  }
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Cena (materiais físicos, luz de estúdio) ----------
  THREE.ColorManagement.legacyMode = false;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.82;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  palco.appendChild(renderer.domElement);

  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const alvoCam = new THREE.Vector3(0, 1.0, 0);

  // ambiente de estúdio para reflexos: sala clara com softboxes
  (function () {
    const est = new THREE.Scene();
    const sala = new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), new THREE.MeshBasicMaterial({ color: 0xb9ab9c, side: THREE.BackSide }));
    sala.position.y = 4;
    est.add(sala);
    const caixa = (w, h, x, y, z, cor, f) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(f), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 1, 0); est.add(m);
    };
    caixa(8, 4, 0, 9.5, 2, 0xffffff, 2.4);      // luz de cima
    caixa(4, 6, 9, 4, 4, 0xfff1e0, 1.6);         // lateral quente
    caixa(4, 6, -9, 3, 2, 0xe8f2ec, 0.7);        // lateral fria
    caixa(10, 2, 0, 1.5, -9.5, 0xffe1d4, 0.6);   // fundo
    const pm = new THREE.PMREMGenerator(renderer);
    cena.environment = pm.fromScene(est, 0.035).texture;
    pm.dispose();
  })();

  const sol = new THREE.DirectionalLight(0xfff4e8, 2.4);
  sol.position.set(3.5, 8, 5);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 25 });
  sol.shadow.radius = 6;
  sol.shadow.bias = -0.0005;
  sol.shadow.normalBias = 0.02;
  cena.add(sol);

  // texturas feitas no navegador (sem baixar imagens)
  function texCanvas(w, h, pintar, cor = true) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    pintar(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    if (cor) t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 8;
    return t;
  }
  let semente = 7;
  const acaso = () => ((semente = (semente * 16807) % 2147483647) / 2147483647);
  const madeira = texCanvas(1024, 128, (g, w, h) => {
    g.fillStyle = "#a06f42"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const y0 = acaso() * h, amp = 2 + acaso() * 6, fase = acaso() * 6, esc = acaso() < 0.5;
      g.strokeStyle = esc ? `rgba(92,56,28,${0.12 + acaso() * 0.22})` : `rgba(235,200,150,${0.08 + acaso() * 0.15})`;
      g.lineWidth = 0.6 + acaso() * 2.2;
      g.beginPath();
      for (let x = 0; x <= w; x += 8) g.lineTo(x, y0 + Math.sin(x / (60 + acaso() * 4) + fase) * amp);
      g.stroke();
    }
    for (let i = 0; i < 4; i++) { // nós da madeira
      const x = acaso() * w, y = acaso() * h;
      const gr = g.createRadialGradient(x, y, 1, x, y, 14);
      gr.addColorStop(0, "rgba(70,40,20,.55)"); gr.addColorStop(1, "rgba(70,40,20,0)");
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, 22, 9, 0, 0, Math.PI * 2); g.fill();
    }
  });
  const ruido = (base, var_) => texCanvas(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const img = g.getImageData(0, 0, w, h), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const n = (acaso() - 0.5) * var_; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    g.putImageData(img, 0, 0);
  }, false);

  const mat = (cor, extra = {}) => new THREE.MeshStandardMaterial({ color: cor, roughness: 0.55, metalness: 0, envMapIntensity: 1, ...extra });

  // chão que só recebe sombra + base de pedra clara
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.16 }));
  chao.rotation.x = -Math.PI / 2;
  chao.receiveShadow = true;
  cena.add(chao);
  const corPlataforma = new THREE.Color(0x9dbfae);
  const corOuro = new THREE.Color(0xd9a24f);
  const pedra = ruido("#808080", 26);
  pedra.wrapS = pedra.wrapT = THREE.RepeatWrapping; pedra.repeat.set(3, 3);
  const plataforma = new THREE.Mesh(new THREE.CylinderGeometry(3.9, 3.98, 0.16, 96), mat(corPlataforma.clone(), { roughness: 0.82, roughnessMap: pedra, bumpMap: pedra, bumpScale: 0.004 }));
  plataforma.position.y = 0.08;
  plataforma.receiveShadow = true;
  plataforma.castShadow = true;
  cena.add(plataforma);

  // apoio: prisma de laca verde com eixo de latão
  const tri = new THREE.Shape();
  tri.moveTo(-0.75, 0); tri.lineTo(0.75, 0); tri.lineTo(0.09, 1.2); tri.quadraticCurveTo(0, 1.27, -0.09, 1.2); tri.lineTo(-0.75, 0);
  const apoioGeo = new THREE.ExtrudeGeometry(tri, { depth: 0.8, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4, curveSegments: 8 });
  apoioGeo.translate(0, 0, -0.4);
  const apoioMat = new THREE.MeshPhysicalMaterial({ color: 0x1f3f3a, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.18 });
  let brilho = 0;
  const apoio = new THREE.Mesh(apoioGeo, apoioMat);
  apoio.position.y = 0.16;
  apoio.castShadow = true;
  apoio.receiveShadow = true;
  cena.add(apoio);
  const latao = new THREE.MeshStandardMaterial({ color: 0xc9a062, metalness: 1, roughness: 0.28 });
  const eixo = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.25, 32), latao);
  eixo.rotation.x = Math.PI / 2;
  eixo.position.y = 1.47;
  eixo.castShadow = true;
  cena.add(eixo);
  for (const z of [-0.63, 0.63]) {
    const tampa = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 32), latao);
    tampa.rotation.x = Math.PI / 2; tampa.position.set(0, 1.47, z);
    cena.add(tampa);
  }

  // anel que pulsa quando encontra o equilíbrio
  const anel = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 12, 96), new THREE.MeshBasicMaterial({ color: 0xe8846b, transparent: true, opacity: 0 }));
  anel.rotation.x = Math.PI / 2;
  anel.position.y = 0.17;
  cena.add(anel);

  // barra de madeira envernizada, com régua de latão
  const L = 7;
  const pivo = new THREE.Group();
  pivo.position.y = 1.47;
  cena.add(pivo);
  const barraMat = new THREE.MeshPhysicalMaterial({ map: madeira, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.25 });
  const barraGeo = new THREE.BoxGeometry(L, 0.2, 0.95);
  const barra = new THREE.Mesh(barraGeo, barraMat);
  barra.position.y = 0.04;
  barra.castShadow = true;
  barra.receiveShadow = true;
  pivo.add(barra);
  for (let x = -3; x <= 3.001; x += 0.5) {
    const centro = Math.abs(x) < 0.01, inteiro = Math.abs(x % 1) < 0.01;
    const m = new THREE.Mesh(new THREE.BoxGeometry(centro ? 0.05 : 0.025, 0.008, centro ? 0.95 : inteiro ? 0.36 : 0.2), latao);
    m.position.set(x, 0.143, centro ? 0 : 0.27);
    pivo.add(m);
  }

  // ---------- Pesos (cerâmica esmaltada) ----------
  function textura(texto, fundo, tinta) {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 8;
    const desenhar = () => {
      const g = c.getContext("2d");
      g.fillStyle = fundo; g.fillRect(0, 0, 512, 512);
      g.textAlign = "center"; g.textBaseline = "middle";
      g.font = (texto.length > 6 ? "700 112px" : "700 128px") + " Fraunces, Georgia, serif";
      g.fillStyle = "rgba(255,255,255,.28)"; g.fillText(texto, 256, 269); // borda clara: letra gravada
      g.fillStyle = tinta; g.fillText(texto, 256, 264);
      tex.needsUpdate = true;
    };
    desenhar();
    if (document.fonts) document.fonts.ready.then(desenhar);
    return tex;
  }

  function caixaArredondada(lado, raio, seg) {
    const geo = new THREE.BoxGeometry(lado, lado, lado, seg, seg, seg);
    const pos = geo.attributes.position, v = new THREE.Vector3(), dentro = new THREE.Vector3();
    const h = lado / 2 - raio;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      dentro.set(Math.max(-h, Math.min(h, v.x)), Math.max(-h, Math.min(h, v.y)), Math.max(-h, Math.min(h, v.z)));
      v.sub(dentro).normalize().multiplyScalar(raio).add(dentro);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  const granulado = ruido("#7a7a7a", 18);
  function criarPeso(nome, lado, massa, corHex, tinta, x) {
    const cor = "#" + corHex.toString(16).padStart(6, "0");
    const comum = { roughness: 0.4, roughnessMap: granulado, clearcoat: 0.75, clearcoatRoughness: 0.12, emissive: 0xffffff, emissiveIntensity: 0 };
    const base = new THREE.MeshPhysicalMaterial({ color: corHex, ...comum });
    const face = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: textura(nome, cor, tinta), ...comum });
    const malha = new THREE.Mesh(caixaArredondada(lado, lado * 0.16, 10), [base, base, base, base, face, face]);
    malha.castShadow = true;
    malha.receiveShadow = true;
    const g = new THREE.Group();
    g.add(malha);
    pivo.add(g);
    return { nome, lado, massa, malha, g, mats: [base, face], x, y: calmo ? 0 : 4 + (massa === 3 ? 0 : 0.8), vy: 0, pousado: calmo, atraso: massa === 3 ? 0.25 : 0.7, ergue: 0, hover: 0 };
  }
  const pesos = [
    criarPeso("aceitar", 1.05, 3, 0x6f9c88, "#14302a", -2.2),
    criarPeso("mudar", 0.85, 2, 0xe0704f, "#3a140a", 1.5),
  ];
  const [A, B] = pesos;
  const sliderDe = p => (p === A ? sliderA : sliderB);

  // ---------- Física ----------
  let theta = calmo ? 0 : 0.0, omega = 0;
  const LIM = 0.27, G = 4.3, R = 30, I0 = 1.2;
  const C = calmo ? 14 : 5;
  let tempoEquilibrio = 0, equilibrado = false, pulso = 1;
  let arrastando = null, tocou = false, relogio = 0;

  function torque() {
    let t = 0;
    for (const p of pesos) if (p.pousado && p !== arrastando) t += p.massa * p.x;
    return t;
  }

  function limitarX(p, x) {
    const meio = L / 2 - p.lado / 2 - 0.05;
    x = Math.max(-meio, Math.min(meio, x));
    const o = p === A ? B : A;
    const folga = (p.lado + o.lado) / 2 + 0.06;
    const lado = Math.sign(p.x - o.x) || (p === A ? -1 : 1);
    if (lado > 0) x = Math.max(x, o.x + folga); else x = Math.min(x, o.x - folga);
    return Math.max(-meio, Math.min(meio, x));
  }

  function passo(dt) {
    relogio += dt;
    // pesos caindo (entrada) e soltos depois de arrastar
    for (const p of pesos) {
      if (p.pousado || p === arrastando) continue;
      if (relogio < p.atraso) continue;
      p.vy -= 22 * dt;
      p.y += p.vy * dt;
      if (p.y <= 0) {
        const impacto = -p.vy;
        p.y = 0;
        omega -= 0.018 * p.massa * p.x * impacto; // pancada na gangorra
        if (impacto > 2.5) p.vy = impacto * 0.28; else { p.vy = 0; p.pousado = true; }
      }
    }
    const t = torque();
    let I = I0;
    for (const p of pesos) I += 0.03 * p.massa * p.x * p.x;
    const alfa = (-G * t * Math.cos(theta) - R * Math.sin(theta) - C * omega) / I;
    omega += alfa * dt;
    theta += omega * dt;
    if (theta > LIM) { theta = LIM; omega = -omega * 0.3; }
    if (theta < -LIM) { theta = -LIM; omega = -omega * 0.3; }

    const parado = !arrastando && pesos.every(p => p.pousado);
    if (parado && Math.abs(t) < 0.3 && Math.abs(theta) < 0.05 && Math.abs(omega) < 0.12) tempoEquilibrio += dt;
    else tempoEquilibrio = 0;
    const agora = tempoEquilibrio > 0.35;
    if (agora && !equilibrado) pulso = 0;
    equilibrado = agora;
    atualizarStatus(t, parado);
  }

  let ultimoStatus = "";
  function atualizarStatus(t, parado) {
    let txt;
    if (!tocou) txt = "Arraste os pesos e encontre o equilíbrio";
    else if (arrastando) txt = "Solte para ver a balança reagir";
    else if (equilibrado) txt = "Equilíbrio! Aceitar e mudar, cada um no seu lugar.";
    else if (!parado) return;
    else if (Math.abs(t) < 0.3) return;
    else txt = t > 0 ? "Pesou para o lado de “mudar”. Tente de novo." : "Pesou para o lado de “aceitar”. Tente de novo.";
    if (txt === ultimoStatus) return;
    ultimoStatus = txt;
    status.textContent = txt;
    status.classList.toggle("balanca__status--ok", equilibrado && tocou);
  }

  // ---------- Desenho ----------
  const tmpCor = new THREE.Color();
  let camX = 0, camXAlvo = 0;
  function desenhar(dt) {
    pivo.rotation.z = theta;
    for (const p of pesos) {
      const alvoErgue = p === arrastando ? 0.45 : 0;
      p.ergue += (alvoErgue - p.ergue) * Math.min(1, dt * 14);
      p.hover += ((p === sobre || p === arrastando ? 1 : 0) - p.hover) * Math.min(1, dt * 10);
      p.g.position.set(p.x, 0.14 + p.lado / 2 + p.y + p.ergue, 0);
      const s = 1 + p.hover * 0.05;
      p.malha.scale.set(s, s, s);
      p.malha.rotation.z = p === arrastando ? Math.sin(relogio * 9) * 0.03 : 0;
      for (const m of p.mats) m.emissiveIntensity = p.hover * 0.06;
    }
    // brilho do equilíbrio
    const alvoBrilho = equilibrado && tocou ? 1 : 0;
    brilho += (alvoBrilho - brilho) * Math.min(1, dt * 4);
    tmpCor.copy(corPlataforma).lerp(corOuro, brilho * 0.6);
    plataforma.material.color.copy(tmpCor);
    if (pulso < 1 && tocou) {
      pulso = Math.min(1, pulso + dt * 0.8);
      const r = 0.8 + pulso * 3.4;
      anel.scale.set(r, r, r);
      anel.material.opacity = (1 - pulso) * 0.7;
    } else anel.material.opacity = 0;

    camX += (camXAlvo - camX) * Math.min(1, dt * 3);
    const dist = Math.max(8.4, 8.9 / (2 * Math.tan(THREE.MathUtils.degToRad(15)) * camera.aspect));
    camera.position.set(1.9 + camX, 3.9, dist);
    camera.lookAt(alvoCam);
    renderer.render(cena, camera);
  }

  // ---------- Interação ----------
  const ray = new THREE.Raycaster();
  const ponteiro = new THREE.Vector2();
  const plano = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const ponto = new THREE.Vector3();
  let sobre = null, pega = 0;

  function mirar(e) {
    const r = renderer.domElement.getBoundingClientRect();
    ponteiro.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ponteiro, camera);
    return r;
  }
  function pesoSob() {
    const hits = ray.intersectObjects(pesos.map(p => p.malha), false);
    return hits.length ? pesos.find(p => p.malha === hits[0].object) : null;
  }
  function xNaBarra() {
    if (!ray.ray.intersectPlane(plano, ponto)) return null;
    const dx = ponto.x, dy = ponto.y - pivo.position.y;
    return dx * Math.cos(theta) + dy * Math.sin(theta);
  }

  const tela = renderer.domElement;
  tela.addEventListener("pointerdown", e => {
    mirar(e);
    const p = pesoSob();
    if (!p || !p.pousado) return;
    arrastando = p; tocou = true;
    const x0 = xNaBarra();
    pega = x0 === null ? 0 : p.x - x0;
    tela.setPointerCapture(e.pointerId);
    tela.style.cursor = "grabbing";
  });
  tela.addEventListener("pointermove", e => {
    const r = mirar(e);
    if (!calmo && e.pointerType === "mouse") camXAlvo = ((e.clientX - r.left) / r.width - 0.5) * 1.6;
    if (arrastando) {
      const x = xNaBarra();
      if (x !== null) { arrastando.x = limitarX(arrastando, x + pega); sliderDe(arrastando).value = Math.round(arrastando.x * 100); }
      return;
    }
    sobre = pesoSob();
    tela.style.cursor = sobre ? "grab" : "";
  });
  const soltar = () => {
    if (!arrastando) return;
    const p = arrastando;
    p.y = p.ergue; p.ergue = 0; p.vy = 0; p.pousado = false;
    arrastando = null;
    tela.style.cursor = sobre ? "grab" : "";
  };
  tela.addEventListener("pointerup", soltar);
  tela.addEventListener("pointercancel", soltar);
  tela.addEventListener("pointerleave", () => { if (!arrastando) { sobre = null; camXAlvo = 0; } });

  for (const p of pesos) {
    const s = sliderDe(p);
    s.value = Math.round(p.x * 100);
    s.addEventListener("input", () => {
      tocou = true;
      p.x = limitarX(p, s.value / 100);
      s.value = Math.round(p.x * 100);
      p.pousado = true; p.y = 0;
    });
  }

  // ---------- Tamanho e laço ----------
  function ajustar() {
    const w = palco.clientWidth, h = palco.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(ajustar);
  ro.observe(palco);
  ajustar();

  let visivel = true, anterior = performance.now(), quadro = 0;
  const io = new IntersectionObserver(([en]) => {
    visivel = en.isIntersecting;
    if (visivel && !quadro) { anterior = performance.now(); quadro = requestAnimationFrame(laco); }
  });
  io.observe(palco);

  function laco(agora) {
    quadro = 0;
    if (!visivel) return;
    const dt = Math.min(0.1, (agora - anterior) / 1000);
    anterior = agora;
    const n = Math.max(1, Math.ceil(dt / 0.008));
    for (let i = 0; i < n; i++) passo(dt / n);
    desenhar(dt);
    quadro = requestAnimationFrame(laco);
  }

  arte.classList.add("arte--3d");
  quadro = requestAnimationFrame(laco);

  // Para testes: window.balanca.estado()
  window.balanca = {
    estado: () => ({ theta, omega, torque: torque(), equilibrado, pousados: pesos.map(p => p.pousado), a: A.x, b: B.x }),
    naTela: (i, xLocal) => {
      const p = pesos[i], v = new THREE.Vector3();
      if (xLocal === undefined) p.malha.getWorldPosition(v);
      else v.set(xLocal, 0.14 + p.lado / 2, 0).applyMatrix4(pivo.matrixWorld);
      v.project(camera);
      const r = tela.getBoundingClientRect();
      return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
    },
  };
})();
