(() => {
  'use strict';

  const DEMO_STUDENTS = {
    ug: {
      id: 'STU-2026-0418',
      email: 'aanya@crestwood.edu',
      pass: 'Student@2026',
      name: 'Aanya Sharma',
      program: 'B.Tech CSE • Sem II',
      badge: 'UNDERGRAD • ACTIVE',
    },
    pg: {
      id: 'STU-PG-2094',
      email: 'kabir@crestwood.edu',
      pass: 'Scholar@2026',
      name: 'Kabir Verma',
      program: 'M.Sc Data Science • Sem II',
      badge: 'POSTGRAD • ACTIVE',
    },
  };

  const STORAGE_KEYS = {
    theme: 'scholargrid_theme',
    remember: 'scholargrid_remembered_student',
  };

  // DOM References
  const htmlEl = document.documentElement;
  const cardStage = document.querySelector('.card-stage');
  const cardTilt = document.getElementById('cardTilt');
  const cardFlipper = document.getElementById('cardFlipper');
  const cardFront = document.querySelector('.id-card-front');
  const cardBack = document.getElementById('cardBackFace');
  const flipToBackBtn = document.getElementById('flipToBackBtn');
  const flipToFrontBtn = document.getElementById('flipToFrontBtn');
  const demoChips = document.querySelectorAll('.demo-chip');

  const cardProgramBadge = document.getElementById('cardProgramBadge');
  const cardInitials = document.getElementById('cardInitials');
  const cardHolderName = document.getElementById('cardHolderName');
  const cardSerial = document.getElementById('cardSerial');
  const cardVerifyTag = document.getElementById('cardVerifyTag');
  const cardProgram = document.getElementById('cardProgram');
  const keyBars = document.getElementById('keyBars');
  const keyStatusLabel = document.getElementById('keyStatusLabel');
  const liveBarcode = document.getElementById('liveBarcode');
  const barcodeCaption = document.getElementById('barcodeCaption');

  const themeToggle = document.getElementById('themeToggle');
  const themeLabel = document.getElementById('themeLabel');

  const loginView = document.getElementById('loginView');
  const forgotView = document.getElementById('forgotView');
  const successView = document.getElementById('successView');

  const loginForm = document.getElementById('loginForm');
  const formBanner = document.getElementById('formBanner');
  const studentIdFrame = document.getElementById('studentIdFrame');
  const studentIdInput = document.getElementById('studentIdInput');
  const clearIdBtn = document.getElementById('clearIdBtn');
  const studentIdError = document.getElementById('studentIdError');

  const passwordFrame = document.getElementById('passwordFrame');
  const passwordInput = document.getElementById('passwordInput');
  const togglePasswordBtn = document.getElementById('togglePasswordBtn');
  const passwordError = document.getElementById('passwordError');
  const capsWarning = document.getElementById('capsWarning');

  const rememberDevice = document.getElementById('rememberDevice');
  const submitBtn = document.getElementById('submitBtn');
  const quickDemoBtn = document.getElementById('quickDemoBtn');
  const peekAllDemosBtn = document.getElementById('peekAllDemosBtn');

  const openForgotBtn = document.getElementById('openForgotBtn');
  const backToLoginBtn = document.getElementById('backToLoginBtn');
  const forgotForm = document.getElementById('forgotForm');
  const forgotBanner = document.getElementById('forgotBanner');
  const recoveryFrame = document.getElementById('recoveryFrame');
  const recoveryInput = document.getElementById('recoveryInput');
  const recoveryError = document.getElementById('recoveryError');
  const sendRecoveryBtn = document.getElementById('sendRecoveryBtn');

  const successTitle = document.getElementById('successTitle');
  const successSummary = document.getElementById('successSummary');
  const receiptProgram = document.getElementById('receiptProgram');
  const receiptId = document.getElementById('receiptId');
  const receiptToken = document.getElementById('receiptToken');
  const receiptTrust = document.getElementById('receiptTrust');
  const switchAccountBtn = document.getElementById('switchAccountBtn');
  const openDashboardBtn = document.getElementById('openDashboardBtn');

  let isCardFlipped = false;
  let isAuthenticated = false;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  
  
  function login() {
    window.location.href = '/dashboard';
}

  function safeStorageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function safeStorageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage quota or private mode restrictions
    }
  }

  function safeStorageRemove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore storage restrictions
    }
  }

  /* ------------------------------------------------------------------------
     Theme Management
     ------------------------------------------------------------------------ */
  function applyTheme(theme) {
    const resolved = theme === 'dark' ? 'dark' : 'light';
    htmlEl.dataset.theme = resolved;
    themeToggle.setAttribute('aria-pressed', String(resolved === 'dark'));
    themeLabel.textContent = resolved === 'dark' ? 'Light Mode' : 'Dark Mode';
    safeStorageSet(STORAGE_KEYS.theme, resolved);
  }

  /* ------------------------------------------------------------------------
     View Switching (Login / Forgot Password / Authenticated)
     ------------------------------------------------------------------------ */
  function showView(viewName) {
    loginView.hidden = viewName !== 'login';
    forgotView.hidden = viewName !== 'forgot';
    successView.hidden = viewName !== 'success';
  }

  /* ------------------------------------------------------------------------
     Student Identity Parsing, Password Strength & Live Barcode SVG
     ------------------------------------------------------------------------ */
  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function renderBarcode(seedText) {
    const seed = hashString(seedText || 'SCHOLARGRID-IDLE');
    const isActive = Boolean(seedText);
    const svgNS = 'http://www.w3.org/2000/svg';
    liveBarcode.innerHTML = '';

    let x = 0;
    let state = seed;
    const maxWidth = 180;
    while (x < maxWidth) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const barWidth = (state % 3) + 1.4;
      const gap = ((state >>> 4) % 3) + 1.5;
      const barHeight = isActive ? (18 + ((state >>> 8) % 10)) : 16;
      const rect = document.createElementNS(svgNS, 'rect');
      rect.setAttribute('x', x.toFixed(1));
      rect.setAttribute('y', String(28 - barHeight));
      rect.setAttribute('width', barWidth.toFixed(1));
      rect.setAttribute('height', String(barHeight));
      rect.setAttribute('rx', '0.6');
      rect.setAttribute('fill', 'currentColor');
      rect.setAttribute('opacity', isActive ? (((state >>> 12) % 4) * 0.12 + 0.58).toFixed(2) : '0.28');
      liveBarcode.appendChild(rect);
      x += barWidth + gap;
    }

    if (!isActive) {
      barcodeCaption.textContent = 'STUDENT TOKEN • IDLE';
    } else {
      const hex = seed.toString(16).toUpperCase().padStart(8, '0');
      barcodeCaption.textContent = `TOKEN • SGR-${hex.slice(0, 4)}-${hex.slice(4)}`;
    }
  }

  function findDemoStudent(rawId) {
    const normalized = rawId.trim().toUpperCase();
    for (const student of Object.values(DEMO_STUDENTS)) {
      if (normalized === student.id.toUpperCase() || normalized === student.email.toUpperCase()) {
        return student;
      }
    }
    return null;
  }

  function resolveStudentDisplay(rawId) {
    const trimmed = rawId.trim();
    if (!trimmed) {
      return {
        hasIdentity: false,
        name: 'Awaiting Student ID',
        initials: 'ST',
        serial: '--- • ---- • ----',
        program: 'Undergraduate • Sem II',
        badge: 'STUDENT • ACTIVE',
      };
    }

    const demoMatch = findDemoStudent(trimmed);
    if (demoMatch) {
      const parts = demoMatch.name.split(/\s+/);
      const initials = (parts[0][0] + (parts[1] ? parts[1][0] : '')).toUpperCase();
      return {
        hasIdentity: true,
        name: demoMatch.name,
        initials,
        serial: demoMatch.id,
        program: demoMatch.program,
        badge: demoMatch.badge,
      };
    }

    if (trimmed.includes('@')) {
      const local = trimmed.split('@')[0] || 'Student';
      const tokens = local
        .replace(/[^a-zA-Z0-9._-]+/g, '')
        .split(/[._-]+/)
        .filter(Boolean);
      const formatted = tokens
        .map((t) => t.charAt(0).toUpperCase() + t.slice(1).toLowerCase())
        .join(' ') || 'University Student';
      const initials = tokens.length >= 2
        ? (tokens[0][0] + tokens[1][0]).toUpperCase()
        : formatted.slice(0, 2).toUpperCase();
      return {
        hasIdentity: true,
        name: formatted,
        initials,
        serial: trimmed.toUpperCase(),
        program: 'Enrolled Student • Sem II',
        badge: 'STUDENT • ACTIVE',
      };
    }

    const cleanUpper = trimmed.toUpperCase();
    const alphaParts = cleanUpper.replace(/[^A-Z0-9]/g, '');
    return {
      hasIdentity: true,
      name: 'Enrolled Student',
      initials: alphaParts.slice(0, 2) || 'ST',
      serial: cleanUpper,
      program: cleanUpper.includes('PG') ? 'Postgraduate • Sem II' : 'Undergraduate • Sem II',
      badge: 'STUDENT • ACTIVE',
    };
  }

  function evaluateKeyStrength(password) {
    if (!password) return { level: 0, label: 'LOCKED' };
    let score = 1;
    if (password.length >= 6) score = 2;
    if (password.length >= 8 && /[A-Z]/.test(password) && /[0-9]/.test(password)) score = 3;
    if (password.length >= 10 && /[a-z]/.test(password) && /[^A-Za-z0-9]/.test(password) && /[0-9]/.test(password)) {
      score = 4;
    }
    const labels = ['LOCKED', 'WEAK', 'FAIR', 'STRONG', 'SHIELDED'];
    return { level: score, label: labels[score] };
  }

  function syncCardPreview() {
    const rawId = studentIdInput.value;
    const identity = resolveStudentDisplay(rawId);
    const strength = evaluateKeyStrength(passwordInput.value);
    const idValid = validateStudentId(rawId).valid;

    cardFront.classList.toggle('has-identity', identity.hasIdentity);
    cardHolderName.textContent = identity.name;
    cardInitials.textContent = identity.initials;
    cardSerial.textContent = identity.serial;
    cardProgram.textContent = identity.program;
    cardProgramBadge.textContent = identity.badge;

    keyBars.dataset.level = String(strength.level);
    keyStatusLabel.textContent = strength.label;

    cardVerifyTag.classList.remove('is-ready', 'is-authenticated');
    if (isAuthenticated) {
      cardVerifyTag.textContent = 'AUTHENTICATED';
      cardVerifyTag.classList.add('is-authenticated');
    } else if (idValid && strength.level >= 2) {
      cardVerifyTag.textContent = 'READY TO VERIFY';
      cardVerifyTag.classList.add('is-ready');
    } else if (identity.hasIdentity) {
      cardVerifyTag.textContent = 'DRAFT PASS';
    } else {
      cardVerifyTag.textContent = 'UNVERIFIED';
    }

    clearIdBtn.hidden = rawId.length === 0;
    renderBarcode(identity.hasIdentity ? `student:${identity.serial}` : '');
  }

  /* ------------------------------------------------------------------------
     3D Pointer Tilt & Card Flip
     ------------------------------------------------------------------------ */
  function setCardFlip(flipped) {
    isCardFlipped = flipped;
    cardFlipper.classList.toggle('is-flipped', flipped);
    cardFront.setAttribute('aria-hidden', String(flipped));
    cardBack.setAttribute('aria-hidden', String(!flipped));

    flipToBackBtn.tabIndex = flipped ? -1 : 0;
    flipToFrontBtn.tabIndex = flipped ? 0 : -1;
    demoChips.forEach((chip) => {
      chip.tabIndex = flipped ? 0 : -1;
    });

    if (flipped) {
      cardTilt.style.transform = '';
    }
  }

  if (!prefersReducedMotion && cardStage) {
    cardStage.addEventListener('pointermove', (event) => {
      if (isCardFlipped || event.pointerType === 'touch') return;
      const rect = cardStage.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;
      const rotateY = (px - 0.5) * 11;
      const rotateX = (0.5 - py) * 9;

      cardTilt.style.transform = `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
      htmlEl.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      htmlEl.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
    });

    cardStage.addEventListener('pointerleave', () => {
      cardTilt.style.transform = '';
      htmlEl.style.setProperty('--mx', '50%');
      htmlEl.style.setProperty('--my', '50%');
    });
  }

  /* ------------------------------------------------------------------------
     Validation & Feedback Helpers
     ------------------------------------------------------------------------ */
  function validateStudentId(value) {
    const trimmed = value.trim();
    if (!trimmed) {
      return { valid: false, message: 'Please enter your student roll number or university email.' };
    }
    if (trimmed.includes('@')) {
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
      return emailOk
        ? { valid: true, message: '' }
        : { valid: false, message: 'Enter a valid university email (e.g. aanya@crestwood.edu).' };
    }
    const idOk = /^[A-Za-z0-9._-]{4,32}$/.test(trimmed) && (/[0-9-]/.test(trimmed) || trimmed.length >= 5);
    return idOk
      ? { valid: true, message: '' }
      : { valid: false, message: 'Roll number must be 4–32 characters (letters, numbers, or dashes).' };
  }

  function validatePassword(value) {
    if (!value) {
      return { valid: false, message: 'Please enter your student password.' };
    }
    if (value.length < 6) {
      return { valid: false, message: 'Password must be at least 6 characters.' };
    }
    return { valid: true, message: '' };
  }

  function setFieldError(frameEl, errorEl, inputEl, message) {
    if (message) {
      frameEl.classList.add('has-error');
      errorEl.textContent = message;
      errorEl.hidden = false;
      inputEl.setAttribute('aria-invalid', 'true');
    } else {
      frameEl.classList.remove('has-error');
      errorEl.textContent = '';
      errorEl.hidden = true;
      inputEl.removeAttribute('aria-invalid');
    }
  }

  function showBanner(bannerEl, type, message) {
    bannerEl.className = `form-banner is-${type}`;
    bannerEl.textContent = message;
    bannerEl.hidden = false;
  }

  function clearBanner(bannerEl) {
    bannerEl.hidden = true;
    bannerEl.textContent = '';
    bannerEl.className = 'form-banner';
  }

  function triggerShake(formEl) {
    formEl.classList.remove('shake');
    void formEl.offsetWidth;
    formEl.classList.add('shake');
  }

  function fillDemoStudent(key = 'ug', { flipFront = false } = {}) {
    const student = DEMO_STUDENTS[key] || DEMO_STUDENTS.ug;
    studentIdInput.value = student.id;
    passwordInput.value = student.pass;
    setFieldError(studentIdFrame, studentIdError, studentIdInput, '');
    setFieldError(passwordFrame, passwordError, passwordInput, '');
    clearBanner(formBanner);
    isAuthenticated = false;
    syncCardPreview();
    if (flipFront && isCardFlipped) {
      setCardFlip(false);
    }
    showView('login');
  }

  /* ------------------------------------------------------------------------
     Event Wiring
     ------------------------------------------------------------------------ */
  themeToggle.addEventListener('click', () => {
    const next = htmlEl.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
  });

  flipToBackBtn.addEventListener('click', () => setCardFlip(true));
  flipToFrontBtn.addEventListener('click', () => setCardFlip(false));
  peekAllDemosBtn.addEventListener('click', () => setCardFlip(!isCardFlipped));
  quickDemoBtn.addEventListener('click', () => fillDemoStudent('ug'));

  demoChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      fillDemoStudent(chip.dataset.demoKey, { flipFront: true });
    });
  });

  studentIdInput.addEventListener('input', () => {
    isAuthenticated = false;
    setFieldError(studentIdFrame, studentIdError, studentIdInput, '');
    clearBanner(formBanner);
    syncCardPreview();
  });

  clearIdBtn.addEventListener('click', () => {
    studentIdInput.value = '';
    isAuthenticated = false;
    setFieldError(studentIdFrame, studentIdError, studentIdInput, '');
    clearBanner(formBanner);
    syncCardPreview();
    studentIdInput.focus();
  });

  passwordInput.addEventListener('input', () => {
    isAuthenticated = false;
    setFieldError(passwordFrame, passwordError, passwordInput, '');
    clearBanner(formBanner);
    syncCardPreview();
  });

  function updateCapsLockState(event) {
    if (typeof event.getModifierState === 'function') {
      capsWarning.hidden = !event.getModifierState('CapsLock');
    }
  }

  passwordInput.addEventListener('keydown', updateCapsLockState);
  passwordInput.addEventListener('keyup', updateCapsLockState);
  passwordInput.addEventListener('blur', () => {
    capsWarning.hidden = true;
  });

  togglePasswordBtn.addEventListener('click', () => {
    const isHidden = passwordInput.type === 'password';
    passwordInput.type = isHidden ? 'text' : 'password';
    togglePasswordBtn.setAttribute('aria-pressed', String(isHidden));
    togglePasswordBtn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
  });

  /* ------------------------------------------------------------------------
     Student Login Submission
     ------------------------------------------------------------------------ */
  loginForm.addEventListener('submit', (event) => {
    event.preventDefault();
    clearBanner(formBanner);

    const idCheck = validateStudentId(studentIdInput.value);
    const passCheck = validatePassword(passwordInput.value);

    setFieldError(studentIdFrame, studentIdError, studentIdInput, idCheck.valid ? '' : idCheck.message);
    setFieldError(passwordFrame, passwordError, passwordInput, passCheck.valid ? '' : passCheck.message);

    if (!idCheck.valid) {
      triggerShake(loginForm);
      studentIdInput.focus();
      return;
    }
    if (!passCheck.valid) {
      triggerShake(loginForm);
      passwordInput.focus();
      return;
    }

    submitBtn.disabled = true;
    submitBtn.classList.add('is-loading');

    window.setTimeout(() => {
      submitBtn.disabled = false;
      submitBtn.classList.remove('is-loading');

      const enteredId = studentIdInput.value.trim();
      const enteredPass = passwordInput.value;
      const demoStudent = findDemoStudent(enteredId);

      if (demoStudent && enteredPass !== demoStudent.pass) {
        setFieldError(passwordFrame, passwordError, passwordInput, 'Incorrect password for this sample student ID.');
        showBanner(
          formBanner,
          'error',
          'Authentication failed. Flip the student ID card or click "Autofill Demo Student" to verify credentials.'
        );
        triggerShake(loginForm);
        passwordInput.focus();
        return;
      }

      if (rememberDevice.checked) {
        safeStorageSet(STORAGE_KEYS.remember, JSON.stringify({ studentId: enteredId }));
      } else {
        safeStorageRemove(STORAGE_KEYS.remember);
      }

      isAuthenticated = true;
      syncCardPreview();

      const identity = resolveStudentDisplay(enteredId);
      const tokenHash = hashString(`student:${enteredId}:${Date.now()}`).toString(16).toUpperCase().padStart(8, '0');
      successTitle.textContent = `Welcome, ${identity.name}`;
      successSummary.textContent = demoStudent
        ? 'Verified against the ScholarGrid demo student directory. Continue to the student management dashboard.'
        : 'Student credentials validated. Continue to the student management dashboard.';

      receiptProgram.textContent = identity.program;
      receiptId.textContent = identity.serial;
      receiptToken.textContent = `SGR-${tokenHash.slice(0, 4)}-${tokenHash.slice(4)}`;
      receiptTrust.textContent = rememberDevice.checked ? 'Remembered Device' : 'Standard Session';

      if (isCardFlipped) setCardFlip(false);
      showView('success');

      try {
        sessionStorage.setItem('scholargrid_session', JSON.stringify({
          studentId: enteredId,
          name: identity.name,
          program: identity.program,
          authenticatedAt: new Date().toISOString()
        }));
      } catch (_) {}
    }, 520);
  });

  openDashboardBtn.addEventListener('click', () => {
    window.location.href = '/dashboard';
  });

  switchAccountBtn.addEventListener('click', () => {
    isAuthenticated = false;
    passwordInput.value = '';
    clearBanner(formBanner);
    syncCardPreview();
    showView('login');
    studentIdInput.focus();
  });

  /* ------------------------------------------------------------------------
     Forgot Password Recovery Flow
     ------------------------------------------------------------------------ */
  openForgotBtn.addEventListener('click', () => {
    clearBanner(forgotBanner);
    setFieldError(recoveryFrame, recoveryError, recoveryInput, '');
    if (studentIdInput.value.trim()) {
      recoveryInput.value = studentIdInput.value.trim();
    }
    showView('forgot');
    recoveryInput.focus();
  });

  backToLoginBtn.addEventListener('click', () => {
    showView('login');
    studentIdInput.focus();
  });

  recoveryInput.addEventListener('input', () => {
    setFieldError(recoveryFrame, recoveryError, recoveryInput, '');
    clearBanner(forgotBanner);
  });

  forgotForm.addEventListener('submit', (event) => {
    event.preventDefault();
    clearBanner(forgotBanner);

    const check = validateStudentId(recoveryInput.value);
    setFieldError(recoveryFrame, recoveryError, recoveryInput, check.valid ? '' : check.message);
    if (!check.valid) {
      triggerShake(forgotForm);
      recoveryInput.focus();
      return;
    }

    const channel = forgotForm.querySelector('input[name="channel"]:checked')?.value === 'sms'
      ? 'Registered Student Mobile OTP'
      : 'University Email';

    sendRecoveryBtn.disabled = true;
    sendRecoveryBtn.classList.add('is-loading');

    window.setTimeout(() => {
      sendRecoveryBtn.disabled = false;
      sendRecoveryBtn.classList.remove('is-loading');
      showBanner(
        forgotBanner,
        'success',
        `Reset instructions dispatched via ${channel} for "${recoveryInput.value.trim()}". Check your inbox or SMS.`
      );
    }, 450);
  });

  /* ------------------------------------------------------------------------
     Initialization
     ------------------------------------------------------------------------ */
  function init() {
    const savedTheme = safeStorageGet(STORAGE_KEYS.theme);
    if (savedTheme === 'dark' || savedTheme === 'light') {
      applyTheme(savedTheme);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      applyTheme('dark');
    } else {
      applyTheme('light');
    }

    const rememberedRaw = safeStorageGet(STORAGE_KEYS.remember);
    if (rememberedRaw) {
      try {
        const parsed = JSON.parse(rememberedRaw);
        if (parsed && typeof parsed.studentId === 'string') {
          studentIdInput.value = parsed.studentId;
          rememberDevice.checked = true;
        }
      } catch {
        safeStorageRemove(STORAGE_KEYS.remember);
      }
    }

    setCardFlip(false);
    syncCardPreview();
  }

  init();
})();
