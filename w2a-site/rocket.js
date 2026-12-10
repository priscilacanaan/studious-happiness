// Scroll: (1) foguete decola do notebook e sai voando; (2) a câmera recua, a Terra aparece
// inteira com a Via Láctea ao fundo e o foguete entra em órbita.
(() => {
  const $ = s => document.querySelector(s);
  const sec = $('#launch'), rocket = $('#rocket'), laptop = $('.laptop'),
        earth = $('.earth'), stars = $('.stars'), orbit = $('.orbit'),
        galaxy = $('.galaxy'), msg = $('.orbit-msg'), copy = $('.copy'), flame = $('#flame');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;
  const TILT = -12 * Math.PI / 180;
  function frame() {
    const W = innerWidth, H = innerHeight, m = Math.min(W, H);
    const p = clamp(-sec.getBoundingClientRect().top / (sec.offsetHeight - H));
    const up = ease(clamp((p - .1) / .4));       // .10–.50 subida
    const zoom = ease(clamp((p - .45) / .4));    // .45–.85 câmera recua
    const orb = clamp((p - .5) / .5);            // .50–1 volta em órbita
    // Terra: grande no chão -> esfera inteira no centro
    const R0 = W * .8, Rf = m * .27;
    const cy = lerp(H + R0 * .78, H * .5, zoom), R = lerp(R0, Rf, zoom);
    earth.style.width = earth.style.height = 2 * R0 + 'px';
    earth.style.marginLeft = -R0 + 'px';
    earth.style.transform = `translateY(${cy - R0}px) scale(${R / R0})`;
    // Notebook e céu
    laptop.style.transform = `translateY(${up * 80}px)`;
    laptop.style.opacity = 1 - clamp(up * 1.6);
    stars.style.opacity = clamp(up * 1.5);
    galaxy.style.opacity = ease(clamp((p - .55) / .3)) * .95;
    copy.style.opacity = 1 - clamp(p / .22);
    copy.style.transform = `translateY(${-p * 120}px)`;
    // Elipse da órbita
    const rx = R * 1.55, ry = R * .42;
    orbit.style.width = 2 * rx + 'px'; orbit.style.height = 2 * ry + 'px';
    orbit.style.marginLeft = -rx + 'px';
    orbit.style.transform = `translateY(${cy - ry}px) rotate(${TILT}rad)`;
    orbit.style.opacity = ease(clamp((p - .6) / .2)) * .9;
    // Foguete: posição-base = centro do foguete parado no notebook
    const bx = W * .62, by = H - 70;
    let x, y, rot, sc = 1, op = 1, behind = false;
    if (p < .5) {
      const sh = p > .02 && p < .1 ? Math.sin(p * 900) * 2 : 0;
      x = bx + sh; y = lerp(by, -140, up); rot = 0;
    } else {
      const th = lerp(-2.7, 2.2, orb);            // ângulo na elipse
      const ex = rx * Math.cos(th), ey = ry * Math.sin(th);
      x = W / 2 + ex * Math.cos(TILT) - ey * Math.sin(TILT);
      y = cy + ex * Math.sin(TILT) + ey * Math.cos(TILT);
      const dx = -rx * Math.sin(th), dy = ry * Math.cos(th);
      const tx = dx * Math.cos(TILT) - dy * Math.sin(TILT), ty = dx * Math.sin(TILT) + dy * Math.cos(TILT);
      rot = Math.atan2(ty, tx) * 180 / Math.PI + 90;
      behind = Math.sin(th) < 0;
      sc = (behind ? .3 : .42) * m / 400 + .1;
      op = clamp((p - .5) / .06);
    }
    rocket.style.zIndex = behind ? 2 : 5;
    rocket.style.opacity = op;
    rocket.style.transform = `translate(${x - bx}px,${y - by}px) rotate(${rot}deg) scale(${sc})`;
    flame.style.opacity = p > .02 && p < .97 ? 1 : 0;
    msg.style.opacity = clamp((p - .88) / .1);
  }
  addEventListener('scroll', () => requestAnimationFrame(frame), { passive: true });
  addEventListener('resize', frame);
  frame();
})();
