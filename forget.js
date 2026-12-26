// =========================================================
// NutriScanAI — Forgot Password Page Behaviour
// Mirrors theme toggle / ripple / mouse-glow / toast contracts
// already used in landing.js and signup.js.
// =========================================================

document.addEventListener('DOMContentLoaded', () => {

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

  /* ---------- Theme toggle (same localStorage key across the site) ---------- */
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

  /* ---------- Toast helper (same #toast contract as the rest of the site) ---------- */
  const toastEl = document.getElementById('toast');
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.remove('show'), 3200);
  }

  /* ---------- Views ---------- */
  const requestView = document.getElementById('requestView');
  const successView = document.getElementById('successView');
  const sentToEmail = document.getElementById('sentToEmail');
  const backToForm = document.getElementById('backToForm');

  function showSuccess(email) {
    requestView.hidden = true;
    successView.hidden = false;
    sentToEmail.textContent = email;
  }
  function showRequest() {
    successView.hidden = true;
    requestView.hidden = false;
  }
  if (backToForm) {
    backToForm.addEventListener('click', e => {
      e.preventDefault();
      showRequest();
    });
  }

  /* ---------- Form validation + submit ---------- */
  const form = document.getElementById('forgotForm');
  const emailInput = document.getElementById('email');
  const emailError = document.getElementById('emailError');
  const sendBtn = document.getElementById('sendBtn');

  function setError(input, errEl, message) {
    input.classList.toggle('invalid', !!message);
    if (errEl) errEl.textContent = message || '';
  }

  if (form) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const emailVal = emailInput.value.trim();
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal);

      if (!emailOk) {
        setError(emailInput, emailError, 'Enter a valid email address');
        return;
      }
      setError(emailInput, emailError, '');

      sendBtn.disabled = true;
      sendBtn.querySelector('.btn-label').textContent = 'Sending…';

      // Hook this up to your real endpoint:
      // fetch('/api/forgot-password', { method: 'POST', body: JSON.stringify({ email: emailVal }) })
      //   .then(...)
      setTimeout(() => {
        sendBtn.disabled = false;
        sendBtn.querySelector('.btn-label').textContent = 'Send reset link';
        showSuccess(emailVal);
        startResendCooldown();
      }, 900);
    });
  }

  /* ---------- Resend cooldown ---------- */
  const resendBtn = document.getElementById('resendBtn');
  const resendHint = document.getElementById('resendHint');
  let cooldownTimer = null;

  function startResendCooldown(seconds = 45) {
    let remaining = seconds;
    resendBtn.disabled = true;
    resendHint.textContent = `You can resend in ${remaining}s`;
    clearInterval(cooldownTimer);
    cooldownTimer = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(cooldownTimer);
        resendBtn.disabled = false;
        resendHint.textContent = '';
      } else {
        resendHint.textContent = `You can resend in ${remaining}s`;
      }
    }, 1000);
  }

  if (resendBtn) {
    resendBtn.addEventListener('click', () => {
      if (resendBtn.disabled) return;
      showToast(`Reset link resent to ${sentToEmail.textContent}`);
      startResendCooldown();
    });
  }
});