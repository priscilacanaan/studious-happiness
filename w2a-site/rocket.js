// Animação guiada pelo scroll: foguete decola do notebook e chega à órbita da Terra.
(() => {
  const $ = s => document.querySelector(s);
  const sec = $('#launch'), rocket = $('#rocket'), laptop = $('.laptop'),
        earth = $('.earth'), stars = $('.stars'), orbit = $('.orbit'),
        msg = $('.orbit-msg'), copy = $('.copy');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => t * t * (3 - 2 * t);
  function frame() {
    const max = sec.offsetHeight - innerHeight;
    const p = clamp(-sec.getBoundingClientRect().top / max);
    const H = innerHeight;
    // 0–.12 tremor/ignição; .12–.75 subida; .75–1 órbita
    const lift = ease(clamp((p - .12) / .63));
    const orb = ease(clamp((p - .75) / .25));
    const shake = p > .02 && p < .12 ? Math.sin(p * 900) * 2 : 0;
    const y = -lift * (H * .72) - orb * 0;
    const tilt = orb * 70 - 0;           // vira para seguir a órbita
    const x = orb * innerWidth * -.18;
    rocket.style.transform = `translate(${x + shake}px,${y}px) rotate(${tilt}deg) scale(${1 - orb * .35})`;
    laptop.style.transform = `translateY(${lift * 60}px)`;
    laptop.style.opacity = 1 - clamp(lift * 1.4);
    earth.style.transform = `translateY(${-lift * H * .55 - orb * H * .1}px)`;
    stars.style.opacity = clamp(lift * 1.5);
    orbit.style.opacity = orb * .9;
    msg.style.opacity = clamp((p - .85) / .12);
    copy.style.opacity = 1 - clamp(p / .25);
    copy.style.transform = `translateY(${-p * 120}px)`;
    rocket.querySelector('#flame').style.opacity = p > .02 && p < .93 ? 1 : 0;
  }
  addEventListener('scroll', () => requestAnimationFrame(frame), { passive: true });
  addEventListener('resize', frame);
  frame();
})();
