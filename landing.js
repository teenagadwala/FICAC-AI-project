// =========================================================
// NutriScanAI — Landing Page Behaviour
// Mirrors the interaction patterns already used in index.html
// (theme toggle w/ localStorage, ripple, scroll reveal, counters,
// FAQ accordion) so the pre-login site feels identical in feel.
// =========================================================

/* ---------- Floating food icons ---------- */
document.addEventListener('DOMContentLoaded', () => {
  const iconField = document.getElementById('floatingIcons');
  const foodEmojis = ['🥑', '🍎', '🥦', '🍓', '🥕', '🍕', '🍣', '🍔'];
  if (iconField) {
    const count = window.innerWidth < 700 ? 7 : 14;
    for (let i = 0; i < count; i++) {
      const span = document.createElement('span');
      span.textContent = foodEmojis[Math.floor(Math.random() * foodEmojis.length)];
      span.style.left = Math.random() * 100 + 'vw';
      span.style.fontSize = (1.2 + Math.random() * 1.5) + 'rem';
      span.style.animationDuration = (14 + Math.random() * 16) + 's';
      span.style.animationDelay = (Math.random() * -20) + 's';
      iconField.appendChild(span);
    }
  }

  /* ---------- Preview card confidence animation (mirrors #conf-bar in index.html) ---------- */
  const confidenceFill = document.getElementById('confidenceFill');
  const confidenceValue = document.getElementById('confidenceValue');
  if (confidenceFill && confidenceValue) {
    const target = 96.4;
    const vfObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        let current = 0;
        const step = () => {
          current += (target - current) * 0.08;
          if (target - current < 0.1) current = target;
          confidenceFill.style.width = current + '%';
          confidenceValue.textContent = current.toFixed(1) + '%';
          if (current < target) requestAnimationFrame(step);
        };
        step();
        vfObserver.disconnect();
      });
    }, { threshold: 0.4 });
    const stage = document.querySelector('.preview-stage');
    if (stage) vfObserver.observe(stage);
  }

  /* ---------- Animated stat counters (same data-count / data-suffix contract as index.html) ---------- */
  function animateCounter(el) {
    const target = parseFloat(el.getAttribute('data-count'));
    const suffix = el.getAttribute('data-suffix') || '';
    const decimals = el.getAttribute('data-count').includes('.') ? 1 : 0;
    const duration = 1400;
    const start = performance.now();
    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = (target * eased).toFixed(decimals) + suffix;
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        counterObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });
  document.querySelectorAll('[data-count]').forEach(el => counterObserver.observe(el));

  /* ---------- Scroll reveal (same .reveal / .in-view contract as index.html) ---------- */
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

  /* ---------- Mouse glow ---------- */
  const glow = document.getElementById('mouseGlow');
  if (glow) {
    window.addEventListener('mousemove', e => {
      glow.style.opacity = '1';
      glow.style.left = e.clientX + 'px';
      glow.style.top = e.clientY + 'px';
    });
    window.addEventListener('mouseleave', () => { glow.style.opacity = '0'; });
  }

  /* ---------- Scroll progress bar ---------- */
  const progressBar = document.getElementById('scroll-progress');
  if (progressBar) {
    window.addEventListener('scroll', () => {
      const h = document.documentElement;
      const scrolled = (h.scrollTop) / (h.scrollHeight - h.clientHeight) * 100;
      progressBar.style.width = scrolled + '%';
    });
  }

  /* ---------- Ripple click effect ---------- */
  document.addEventListener('click', e => {
    const target = e.target.closest('.ripple');
    if (!target) return;
    const rect = target.getBoundingClientRect();
    const circle = document.createElement('span');
    const size = Math.max(rect.width, rect.height);
    circle.className = 'ripple-circle';
    circle.style.width = circle.style.height = size + 'px';
    circle.style.left = (e.clientX - rect.left - size / 2) + 'px';
    circle.style.top = (e.clientY - rect.top - size / 2) + 'px';
    target.appendChild(circle);
    setTimeout(() => circle.remove(), 650);
  });

  /* ---------- FAQ accordion (same behaviour as toggleFaq() in index.html) ---------- */
  document.querySelectorAll('.faq-q').forEach(q => {
    q.addEventListener('click', () => {
      const item = q.parentElement;
      const wasOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('open'));
      if (!wasOpen) item.classList.add('open');
    });
  });

  /* ---------- Hamburger menu ---------- */
  const hamburger = document.getElementById('hamburger');
  const navLinks = document.getElementById('navLinks');
  if (hamburger && navLinks) {
    hamburger.addEventListener('click', () => {
      const isOpen = navLinks.style.display === 'flex';
      if (isOpen) {
        navLinks.style.display = '';
      } else {
        navLinks.style.display = 'flex';
        navLinks.style.flexDirection = 'column';
        navLinks.style.position = 'absolute';
        navLinks.style.top = '68px';
        navLinks.style.right = '1rem';
        navLinks.style.background = 'var(--white)';
        navLinks.style.padding = '1rem 1.5rem';
        navLinks.style.borderRadius = '12px';
        navLinks.style.boxShadow = '0 8px 32px rgba(0,0,0,.18)';
        navLinks.style.border = '1px solid var(--border)';
        navLinks.style.zIndex = '150';
      }
    });
  }

  /* ---------- Theme toggle (same localStorage key as index.html: keep in sync app-wide) ---------- */
  const themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    const themeKnob = themeToggle.querySelector('.knob');
    function applyThemeIcon() {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      themeKnob.textContent = isDark ? '☀️' : '🌙';
      themeToggle.setAttribute('aria-pressed', isDark);
    }
    applyThemeIcon();
    themeToggle.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('nutriscan-theme', next);
      applyThemeIcon();
    });
  }
});