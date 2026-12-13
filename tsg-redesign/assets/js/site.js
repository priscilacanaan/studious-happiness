(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ---------- NAV ---------- */
  const nav = $('#nav');
  const menuBtn = $('#menuBtn');
  if (nav) {
    const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
  if (nav && menuBtn) {
    menuBtn.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    $$('#links a').forEach(a => a.addEventListener('click', () => {
      nav.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
    }));
  }

  /* ---------- REVEAL ON SCROLL ---------- */
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(el => io.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('in'));
  }

  /* ---------- PROCESS PROGRESS LINE (home) ---------- */
  const steps = $('#steps');
  const fill = $('#trackFill');
  if (steps && fill) {
    const updateTrack = () => {
      const r = steps.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.3)));
      fill.style.transform = `scaleX(${p.toFixed(3)})`;
    };
    window.addEventListener('scroll', updateTrack, { passive: true });
    window.addEventListener('resize', updateTrack);
    updateTrack();
  }

  /* ---------- CONFETTI ---------- */
  const cv = $('#confetti');
  const ctx = cv ? cv.getContext('2d') : null;
  const COLORS = ['#ffd23f', '#ff3d7f', '#3d5afe', '#19d39a', '#ffffff'];
  let parts = [];
  let raf = null;
  const resizeCanvas = () => {
    if (!cv) return;
    cv.width = innerWidth * devicePixelRatio;
    cv.height = innerHeight * devicePixelRatio;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  };
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  function tick() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts.forEach(p => {
      p.vy += 0.28; p.vx *= 0.985; p.vy *= 0.99;
      p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= 0.009;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    parts = parts.filter(p => p.life > 0 && p.y < innerHeight + 40);
    raf = parts.length ? requestAnimationFrame(tick) : null;
    if (!raf) ctx.clearRect(0, 0, innerWidth, innerHeight);
  }

  function burst(x, y, n = 110) {
    if (reduce || !ctx) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 4 + Math.random() * 9;
      parts.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 4,
        w: 6 + Math.random() * 6, h: 8 + Math.random() * 8,
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
        c: COLORS[(Math.random() * COLORS.length) | 0], life: 1
      });
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  $$('[data-confetti]').forEach(el => {
    el.addEventListener('click', e => burst(e.clientX, e.clientY, 90));
  });

  /* ---------- BUBBLE SHEET (home) ---------- */
  const sheet = $('#sheetGrid');
  const win = $('#win');
  if (sheet && win) {
    const ROWS = 10;
    const LETTERS = ['A', 'B', 'C', 'D', 'E'];
    const rows = [];
    for (let r = 1; r <= ROWS; r++) {
      const q = document.createElement('div');
      q.className = 'qn';
      q.textContent = r;
      sheet.appendChild(q);
      rows.push(LETTERS.map(letter => {
        const b = document.createElement('div');
        b.className = 'bub';
        b.textContent = letter;
        sheet.appendChild(b);
        return b;
      }));
    }
    const resetSheet = () => {
      rows.forEach(row => row.forEach(b => b.classList.remove('on', 'hot')));
      win.classList.remove('show');
    };
    const runSheet = () => {
      resetSheet();
      if (reduce) {
        rows.forEach(row => row[2].classList.add('on'));
        win.classList.add('show');
        return;
      }
      let r = 0;
      const fillNext = () => {
        if (r >= ROWS) {
          win.classList.add('show');
          const rect = win.getBoundingClientRect();
          burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 140);
          setTimeout(runSheet, 3800);
          return;
        }
        const bubble = rows[r][Math.floor(Math.random() * LETTERS.length)];
        bubble.classList.add('on');
        if (r >= ROWS - 3) bubble.classList.add('hot');
        r++;
        setTimeout(fillNext, 230);
      };
      fillNext();
    };
    runSheet();
  }

  /* ---------- TEST DATES: mark past dates using the visitor's clock ---------- */
  const now = new Date();
  $$('[data-date]').forEach(row => {
    const d = new Date(row.dataset.date + 'T23:59:59');
    const status = row.querySelector('.st');
    const table = row.closest('table');
    if (d < now) {
      row.classList.add('past');
      if (status) status.textContent = table.dataset.past || 'Passed';
    } else if (status) {
      status.textContent = table.dataset.up || 'Upcoming';
    }
  });

  /* ---------- 3D TILT ON PROGRAM CARDS ---------- */
  if (!reduce && window.matchMedia('(hover: hover)').matches) {
    $$('[data-tilt]').forEach(card => {
      card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg) translateY(-4px)`;
      });
      card.addEventListener('mouseleave', () => { card.style.transform = ''; });
    });
  }
})();
