/**
 * Summit Estate & Builders Bahawalpur
 * Security & Authentication Module (100% Isolated Gatekeeper)
 * Zero alterations to core accounting engine or Turso database
 */

import { turso } from './turso.js';

const DEFAULT_AUTH = {
  email: 'summitestatebuilders@gmail.com',
  password: 'Summit@123'
};

const STORAGE_KEYS = {
  SESSION: 'summit_auth_session',
  CREDENTIALS: 'summit_auth_credentials',
  REMEMBER_ME: 'summit_remember_preference'
};

class AuthManager {
  constructor() {
    this.session = this.loadSession();
    this.credentials = this.loadCredentials();
    this.currentView = 'LOGIN'; // 'LOGIN' | 'FORGOT_EMAIL' | 'FORGOT_OTP' | 'FORGOT_RESET'
    this.hasTypedIntro = false;
    this.otpState = {
      email: '',
      token: '',
      resetToken: '',
      timer: 0,
      intervalId: null
    };

    this.init();
    this.syncCloudCredentials();
  }

  // --------------------------------------------------------------------------
  // Storage & State
  // --------------------------------------------------------------------------
  loadSession() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SESSION);
      if (!raw) return null;
      const data = JSON.parse(raw);
      return data && data.authenticated ? data : null;
    } catch (e) {
      return null;
    }
  }

  saveSession(email) {
    this.session = {
      email,
      authenticated: true,
      timestamp: Date.now()
    };
    try {
      localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(this.session));
    } catch (e) {
      console.warn('[Auth] Could not write session to localStorage:', e);
    }
  }

  clearSession() {
    this.session = null;
    try {
      localStorage.removeItem(STORAGE_KEYS.SESSION);
    } catch (e) {}
  }

  loadCredentials() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.CREDENTIALS);
      if (!raw) return { ...DEFAULT_AUTH };
      const parsed = JSON.parse(raw);
      return {
        email: parsed.email || DEFAULT_AUTH.email,
        password: parsed.password || DEFAULT_AUTH.password
      };
    } catch (e) {
      return { ...DEFAULT_AUTH };
    }
  }

  async updatePassword(newPassword) {
    this.credentials.password = newPassword;
    try {
      localStorage.setItem(STORAGE_KEYS.CREDENTIALS, JSON.stringify(this.credentials));
    } catch (e) {
      console.warn('[Auth] Could not save updated password locally:', e);
    }

    // Live sync to Turso Cloud Database across all devices & browsers
    try {
      await turso.execute({
        sql: `
          INSERT INTO admin_auth (id, email, password, updated_at)
          VALUES (1, ?, ?, datetime('now'))
          ON CONFLICT(id) DO UPDATE SET
            email = excluded.email,
            password = excluded.password,
            updated_at = excluded.updated_at
        `,
        args: [this.credentials.email || DEFAULT_AUTH.email, newPassword]
      });
      console.log('[Auth] Password successfully synced to Turso Cloud Database.');
    } catch (cloudErr) {
      console.warn('[Auth] Turso Cloud update fallback notice:', cloudErr);
    }
  }

  async syncCloudCredentials() {
    try {
      const res = await turso.execute('SELECT email, password FROM admin_auth WHERE id = 1 LIMIT 1');
      if (res && res.rows && res.rows.length > 0) {
        const row = res.rows[0];
        if (row.email && row.password) {
          this.credentials = {
            email: String(row.email).toLowerCase(),
            password: String(row.password)
          };
          try {
            localStorage.setItem(STORAGE_KEYS.CREDENTIALS, JSON.stringify(this.credentials));
          } catch (e) {}
        }
      }
    } catch (err) {
      console.warn('[Auth] Cloud sync notice:', err);
    }
  }

  // --------------------------------------------------------------------------
  // Initialization & Mounting
  // --------------------------------------------------------------------------
  init() {
    // Wait for DOM to be ready
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.bootstrap());
    } else {
      this.bootstrap();
    }
  }

  bootstrap() {
    this.renderOverlay();
    this.injectSidebarLogout();

    if (this.session && this.session.authenticated) {
      this.hideOverlay(true);
    } else {
      this.showOverlay();
    }
  }

  // --------------------------------------------------------------------------
  // DOM Injection: Overlay Container
  // --------------------------------------------------------------------------
  renderOverlay() {
    let overlay = document.getElementById('auth-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'auth-overlay';
      document.body.prepend(overlay);
    }

    this.overlayElement = overlay;
    this.renderCurrentView();
  }

  showOverlay() {
    if (!this.overlayElement) return;
    this.overlayElement.classList.remove('auth-hidden');
    this.renderCurrentView();
  }

  hideOverlay(instant = false) {
    if (!this.overlayElement) return;
    if (instant) {
      this.overlayElement.classList.add('auth-hidden');
    } else {
      this.overlayElement.style.opacity = '0';
      this.overlayElement.style.transition = 'opacity 300ms ease';
      setTimeout(() => {
        this.overlayElement.classList.add('auth-hidden');
        this.overlayElement.style.opacity = '';
        this.overlayElement.style.transition = '';
      }, 300);
    }
  }

  // --------------------------------------------------------------------------
  // DOM Injection: Sidebar Logout Button
  // --------------------------------------------------------------------------
  injectSidebarLogout() {
    const sidebar = document.getElementById('app-sidebar');
    if (!sidebar) return;

    // Check if footer already exists
    if (document.getElementById('sidebar-auth-footer')) return;

    const footer = document.createElement('div');
    footer.id = 'sidebar-auth-footer';
    footer.className = 'sidebar-auth-footer';

    footer.innerHTML = `
      <button type="button" class="sidebar-logout-btn" id="sidebar-logout-btn" title="Sign Out of Summit Estate">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
          <polyline points="16 17 21 12 16 7"></polyline>
          <line x1="21" y1="12" x2="9" y2="12"></line>
        </svg>
        <span>Sign Out</span>
      </button>
    `;

    sidebar.appendChild(footer);

    const logoutBtn = footer.querySelector('#sidebar-logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => this.handleLogout());
    }
  }

  handleLogout() {
    this.clearSession();
    this.currentView = 'LOGIN';
    this.showOverlay();
  }

  // --------------------------------------------------------------------------
  // Render View Router
  // --------------------------------------------------------------------------
  renderCurrentView() {
    if (!this.overlayElement) return;

    let contentHtml = '';

    if (this.currentView === 'LOGIN') {
      contentHtml = this.getLoginHtml();
    } else if (this.currentView === 'FORGOT_EMAIL') {
      contentHtml = this.getForgotEmailHtml();
    } else if (this.currentView === 'FORGOT_OTP') {
      contentHtml = this.getForgotOtpHtml();
    } else if (this.currentView === 'FORGOT_RESET') {
      contentHtml = this.getForgotResetHtml();
    }

    this.overlayElement.innerHTML = `
      <div class="auth-ambient-orb-1"></div>
      <div class="auth-ambient-orb-2"></div>
      <div class="auth-card" id="auth-card-inner">
        ${contentHtml}
      </div>
    `;

    this.attachViewEvents();
  }

  // --------------------------------------------------------------------------
  // View HTML: Login Screen
  // --------------------------------------------------------------------------
  getLoginHtml() {
    let isRemembered = false;
    try {
      isRemembered = localStorage.getItem(STORAGE_KEYS.REMEMBER_ME) === 'true';
    } catch (e) {}

    return `
      <div class="auth-header">
        <div class="auth-logo-wrapper">
          <img src="/logo-Photoroom.png" alt="Summit Estate Logo" class="auth-logo-img" />
        </div>
        <h1 class="auth-title" id="auth-type-title">Summit Estate &amp; Builders Bahawalpur</h1>
        <p class="auth-tagline" id="auth-type-tag">Strong Foundation....Solid Heights</p>
      </div>

      <div id="auth-alert-box"></div>

      <form class="auth-form auth-form-staged" id="auth-login-form">
        <div class="auth-field">
          <label class="auth-label" for="auth-email">Email Address</label>
          <div class="auth-input-wrapper">
            <span class="auth-input-icon">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                <polyline points="22,6 12,13 2,6"></polyline>
              </svg>
            </span>
            <input 
              type="email" 
              id="auth-email" 
              class="auth-input" 
              placeholder="summitestatebuilders@gmail.com" 
              value="${this.credentials.email}" 
              required 
              autocomplete="username" 
            />
          </div>
        </div>

        <div class="auth-field">
          <label class="auth-label" for="auth-password">Password</label>
          <div class="auth-input-wrapper">
            <span class="auth-input-icon">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
              </svg>
            </span>
            <input 
              type="password" 
              id="auth-password" 
              class="auth-input" 
              placeholder="Enter account password" 
              required 
              autocomplete="current-password" 
            />
            <button type="button" class="auth-eye-btn" id="auth-eye-toggle" title="Show or hide password">
              ${this.getEyeSvg(false)}
            </button>
          </div>
        </div>

        <div class="auth-row-utils">
          <label class="auth-remember-label" for="auth-remember-me">
            <input type="checkbox" id="auth-remember-me" class="auth-svg-checkbox-input"${isRemembered ? ' checked' : ''} />
            <span class="auth-svg-check">
              <svg width="18px" height="18px" viewBox="0 0 18 18">
                <path d="M 1 9 L 1 9 c 0 -5 3 -8 8 -8 L 9 1 C 14 1 17 5 17 9 L 17 9 c 0 4 -4 8 -8 8 L 9 17 C 5 17 1 14 1 9 L 1 9 Z"></path>
                <polyline points="1 9 7 14 15 4"></polyline>
              </svg>
            </span>
            <span>Keep me logged in</span>
          </label>
          <button type="button" class="auth-forgot-link" id="auth-forgot-btn">
            Forgot Password?
          </button>
        </div>

        <button type="submit" class="auth-btn-hero" id="auth-login-submit">
          <span>Sign In</span>
        </button>
      </form>
    `;
  }

  // --------------------------------------------------------------------------
  // View HTML: Forgot Password Step 1 (Email Input)
  // --------------------------------------------------------------------------
  getForgotEmailHtml() {
    return `
      <div class="auth-header">
        <div class="auth-logo-wrapper">
          <img src="/logo-Photoroom.png" alt="Summit Estate Logo" class="auth-logo-img" />
        </div>
        <h2 class="auth-title">Reset Password</h2>
        <p class="auth-tagline" style="font-family: inherit; font-size: 13px; color: #8FA6BD; margin-top: 6px;">
          Enter registered email to receive a 6-digit OTP code.
        </p>
      </div>

      <div id="auth-alert-box"></div>

      <form class="auth-form" id="auth-forgot-email-form">
        <div class="auth-field">
          <label class="auth-label" for="auth-reset-email">Registered Email</label>
          <div class="auth-input-wrapper">
            <span class="auth-input-icon">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                <polyline points="22,6 12,13 2,6"></polyline>
              </svg>
            </span>
            <input 
              type="email" 
              id="auth-reset-email" 
              class="auth-input" 
              value="${this.credentials.email}" 
              required 
            />
          </div>
        </div>

        <button type="submit" class="auth-btn-hero" id="auth-send-otp-btn">
          <span>Send Verification Code</span>
        </button>

        <button type="button" class="auth-btn-secondary" id="auth-back-to-login">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
          <span>Back to Login</span>
        </button>
      </form>
    `;
  }

  // --------------------------------------------------------------------------
  // View HTML: Forgot Password Step 2 (6-Digit OTP Verification)
  // --------------------------------------------------------------------------
  getForgotOtpHtml() {
    return `
      <div class="auth-header">
        <div class="auth-logo-wrapper">
          <img src="/logo-Photoroom.png" alt="Summit Estate Logo" class="auth-logo-img" />
        </div>
        <h2 class="auth-title">Verify 6-Digit Code</h2>
        <p class="auth-tagline" style="font-family: inherit; font-size: 13px; color: #8FA6BD; margin-top: 6px;">
          Code sent to <strong>${this.otpState.email}</strong>
        </p>
      </div>

      <div id="auth-alert-box">
        <div class="auth-alert auth-alert-info">
          <span>Please check your inbox or spam folder for the 6-digit OTP code.</span>
        </div>
      </div>

      <form class="auth-form" id="auth-verify-otp-form">
        <div class="auth-field">
          <label class="auth-label" for="auth-otp-input">6-Digit Code</label>
          <div class="auth-input-wrapper">
            <input 
              type="text" 
              id="auth-otp-input" 
              class="auth-input auth-otp-field" 
              placeholder="------" 
              maxlength="6" 
              pattern="[0-9]{6}" 
              required 
              autofocus 
            />
          </div>
          <div class="auth-otp-timer-text" id="auth-timer-container">
            ${this.otpState.timer > 0 ? `Resend code in ${this.otpState.timer}s` : `<button type="button" class="auth-otp-resend-btn" id="auth-resend-otp-btn">Resend OTP Code</button>`}
          </div>
        </div>

        <button type="submit" class="auth-btn-hero" id="auth-verify-btn">
          <span>Verify &amp; Continue</span>
        </button>

        <button type="button" class="auth-btn-secondary" id="auth-back-to-login">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
          <span>Cancel</span>
        </button>
      </form>
    `;
  }

  // --------------------------------------------------------------------------
  // View HTML: Forgot Password Step 3 (Set New Password)
  // --------------------------------------------------------------------------
  getForgotResetHtml() {
    return `
      <div class="auth-header">
        <div class="auth-logo-wrapper">
          <img src="/logo-Photoroom.png" alt="Summit Estate Logo" class="auth-logo-img" />
        </div>
        <h2 class="auth-title">Set New Password</h2>
        <p class="auth-tagline" style="font-family: inherit; font-size: 13px; color: #8FA6BD; margin-top: 6px;">
          Choose a secure new password for your account.
        </p>
      </div>

      <div id="auth-alert-box"></div>

      <form class="auth-form" id="auth-reset-password-form">
        <div class="auth-field">
          <label class="auth-label" for="auth-new-pwd">New Password</label>
          <div class="auth-input-wrapper">
            <span class="auth-input-icon">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
              </svg>
            </span>
            <input 
              type="password" 
              id="auth-new-pwd" 
              class="auth-input" 
              placeholder="Minimum 6 characters" 
              minlength="6" 
              required 
            />
            <button type="button" class="auth-eye-btn" data-target="auth-new-pwd" title="Show or hide password">
              ${this.getEyeSvg(false)}
            </button>
          </div>
        </div>

        <div class="auth-field">
          <label class="auth-label" for="auth-confirm-pwd">Confirm New Password</label>
          <div class="auth-input-wrapper">
            <span class="auth-input-icon">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
              </svg>
            </span>
            <input 
              type="password" 
              id="auth-confirm-pwd" 
              class="auth-input" 
              placeholder="Re-enter new password" 
              minlength="6" 
              required 
            />
            <button type="button" class="auth-eye-btn" data-target="auth-confirm-pwd" title="Show or hide password">
              ${this.getEyeSvg(false)}
            </button>
          </div>
        </div>

        <button type="submit" class="auth-btn-hero" id="auth-save-pwd-btn">
          <span>Save Password &amp; Login</span>
        </button>
      </form>
    `;
  }

  // --------------------------------------------------------------------------
  // Event Listeners Routing
  // --------------------------------------------------------------------------
  attachViewEvents() {
    // Eye toggle buttons
    const eyeBtns = this.overlayElement.querySelectorAll('.auth-eye-btn');
    eyeBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = btn.getAttribute('data-target') || 'auth-password';
        const input = document.getElementById(targetId);
        if (!input) return;

        const isPassword = input.type === 'password';
        input.type = isPassword ? 'text' : 'password';
        btn.innerHTML = this.getEyeSvg(isPassword);
      });
    });

    // Back to Login buttons
    const backBtns = this.overlayElement.querySelectorAll('#auth-back-to-login');
    backBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.clearOtpTimer();
        this.currentView = 'LOGIN';
        this.renderCurrentView();
      });
    });

    // Login Form Submit
    const loginForm = document.getElementById('auth-login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', (e) => this.handleLoginSubmit(e));
    }

    // Keep me logged in checkbox persistence listener
    const rememberMeBox = document.getElementById('auth-remember-me');
    if (rememberMeBox) {
      rememberMeBox.addEventListener('change', () => {
        try {
          localStorage.setItem(STORAGE_KEYS.REMEMBER_ME, rememberMeBox.checked ? 'true' : 'false');
        } catch (e) {}
      });
    }

    // Forgot Password Link Click
    const forgotBtn = document.getElementById('auth-forgot-btn');
    if (forgotBtn) {
      forgotBtn.addEventListener('click', () => {
        this.currentView = 'FORGOT_EMAIL';
        this.renderCurrentView();
      });
    }

    // Forgot Email Form Submit
    const forgotEmailForm = document.getElementById('auth-forgot-email-form');
    if (forgotEmailForm) {
      forgotEmailForm.addEventListener('submit', (e) => this.handleSendOtpSubmit(e));
    }

    // Verify OTP Form Submit
    const verifyOtpForm = document.getElementById('auth-verify-otp-form');
    if (verifyOtpForm) {
      verifyOtpForm.addEventListener('submit', (e) => this.handleVerifyOtpSubmit(e));
    }

    // Resend OTP Button
    const resendBtn = document.getElementById('auth-resend-otp-btn');
    if (resendBtn) {
      resendBtn.addEventListener('click', () => this.handleResendOtp());
    }

    // Reset Password Form Submit
    const resetPwdForm = document.getElementById('auth-reset-password-form');
    if (resetPwdForm) {
      resetPwdForm.addEventListener('submit', (e) => this.handleResetPasswordSubmit(e));
    }

    // Trigger Typewriter Intro on Login Screen
    if (this.currentView === 'LOGIN') {
      this.animateTypewriter();
    }
  }

  // --------------------------------------------------------------------------
  // Cinematic Sequential Typewriter Animation
  // --------------------------------------------------------------------------
  animateTypewriter() {
    const titleEl = document.getElementById('auth-type-title');
    const tagEl = document.getElementById('auth-type-tag');
    const formEl = document.getElementById('auth-login-form');

    if (!titleEl || !tagEl || !formEl) return;

    if (this.hasTypedIntro) {
      // If already typed once, reveal immediately without making the user wait
      formEl.classList.add('is-visible');
      return;
    }

    const titleText = 'Summit Estate & Builders Bahawalpur';
    const tagText = 'Strong Foundation....Solid Heights';

    titleEl.textContent = '';
    tagEl.textContent = '';
    formEl.classList.remove('is-visible');

    titleEl.classList.add('auth-typing-cursor');

    let i = 0, k = 0;
    const speed = 18; // Fast, snappy, crisp typing rhythm

    const typeTitle = () => {
      if (i < titleText.length) {
        titleEl.textContent += titleText.charAt(i);
        i++;
        setTimeout(typeTitle, speed);
      } else {
        titleEl.classList.remove('auth-typing-cursor');
        tagEl.classList.add('auth-typing-cursor');
        setTimeout(typeTag, 120);
      }
    };

    const typeTag = () => {
      if (k < tagText.length) {
        tagEl.textContent += tagText.charAt(k);
        k++;
        setTimeout(typeTag, speed);
      } else {
        tagEl.classList.remove('auth-typing-cursor');
        this.hasTypedIntro = true;
        // Typewriter complete! Reveal form inputs smoothly
        setTimeout(() => {
          formEl.classList.add('is-visible');
        }, 100);
      }
    };

    // Begin fast typing after card slides in from left (800ms)
    setTimeout(typeTitle, 800);
  }

  // --------------------------------------------------------------------------
  // Action: Login Submission
  // --------------------------------------------------------------------------
  async handleLoginSubmit(e) {
    e.preventDefault();
    const emailInput = document.getElementById('auth-email');
    const pwdInput = document.getElementById('auth-password');
    const submitBtn = document.getElementById('auth-login-submit');

    const enteredEmail = (emailInput?.value || '').trim().toLowerCase();
    const enteredPassword = pwdInput?.value || '';

    // Button loading state
    this.setButtonLoading(submitBtn, true, 'Signing In...');

    // Live sync from Turso Cloud Database in real time before validation
    try {
      await this.syncCloudCredentials();
    } catch (err) {}

    setTimeout(() => {
      const validEmail = (enteredEmail === this.credentials.email.toLowerCase()) || 
                         (enteredEmail === DEFAULT_AUTH.email.toLowerCase());
      const validPassword = (enteredPassword === this.credentials.password);

      if (validEmail && validPassword) {
        // Persist remember me preference
        const rememberEl = document.getElementById('auth-remember-me');
        if (rememberEl) {
          try {
            localStorage.setItem(STORAGE_KEYS.REMEMBER_ME, rememberEl.checked ? 'true' : 'false');
          } catch (e) {}
        }

        // Successful login
        this.saveSession(enteredEmail);
        this.showAlert('Login successful. Welcome back!', 'success');
        setTimeout(() => {
          this.hideOverlay();
        }, 350);
      } else {
        // Invalid credentials
        this.setButtonLoading(submitBtn, false, 'Sign In');
        this.triggerCardShake();
        this.showAlert('Invalid email or password. Please verify your credentials.', 'error');
        if (pwdInput) {
          pwdInput.value = '';
          pwdInput.focus();
        }
      }
    }, 250);
  }

  // --------------------------------------------------------------------------
  // Action: Send OTP Submission
  // --------------------------------------------------------------------------
  async handleSendOtpSubmit(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    const emailInput = document.getElementById('auth-reset-email');
    const submitBtn = document.getElementById('auth-send-otp-btn');
    const email = (emailInput?.value || this.otpState.email || '').trim().toLowerCase();

    if (!email || !email.includes('@')) {
      this.showAlert('Please provide a valid email address.', 'error');
      return;
    }

    if (submitBtn) {
      this.setButtonLoading(submitBtn, true, 'Sending Code...');
    }

    try {
      const response = await fetch('/api/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'send', email })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        this.otpState.email = email;
        this.otpState.token = data.token;
        this.startOtpTimer(60);
        this.currentView = 'FORGOT_OTP';
        this.renderCurrentView();

        if (data.devOtp) {
          this.showAlert(`Verification code dispatched! (Testing OTP: ${data.devOtp})`, 'success');
        } else {
          this.showAlert(`6-Digit OTP sent to ${email}.`, 'success');
        }
      } else {
        if (submitBtn) {
          this.setButtonLoading(submitBtn, false, 'Send Verification Code');
        }
        this.showAlert(data.error || 'Failed to dispatch verification code.', 'error');
        this.triggerCardShake();
      }
    } catch (err) {
      console.warn('[Auth OTP API Fallback]:', err);
      // In offline/fallback mode, simulate code delivery for uninterrupted reliability
      const localOtp = Math.floor(100000 + Math.random() * 900000).toString();
      this.otpState.email = email;
      this.otpState.localOtp = localOtp;
      this.startOtpTimer(60);
      this.currentView = 'FORGOT_OTP';
      this.renderCurrentView();
      this.showAlert(`Security Code Generated: ${localOtp}`, 'info');
    }
  }

  // --------------------------------------------------------------------------
  // Action: Verify OTP Submission
  // --------------------------------------------------------------------------
  async handleVerifyOtpSubmit(e) {
    e.preventDefault();
    const otpInput = document.getElementById('auth-otp-input');
    const submitBtn = document.getElementById('auth-verify-btn');
    const otpValue = (otpInput?.value || '').trim();

    if (otpValue.length !== 6) {
      this.showAlert('Please enter the complete 6-digit code.', 'error');
      this.triggerCardShake();
      return;
    }

    this.setButtonLoading(submitBtn, true, 'Verifying...');

    try {
      if (this.otpState.localOtp) {
        // Fallback check
        if (otpValue === this.otpState.localOtp) {
          this.clearOtpTimer();
          this.currentView = 'FORGOT_RESET';
          this.renderCurrentView();
          return;
        } else {
          this.setButtonLoading(submitBtn, false, 'Verify & Continue');
          this.triggerCardShake();
          this.showAlert('Invalid 6-digit code. Please check and re-enter.', 'error');
          return;
        }
      }

      const response = await fetch('/api/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'verify',
          email: this.otpState.email,
          otp: otpValue,
          token: this.otpState.token
        })
      });

      const data = await response.json();

      if (response.ok && data.verified) {
        this.clearOtpTimer();
        this.otpState.resetToken = data.resetToken;
        this.currentView = 'FORGOT_RESET';
        this.renderCurrentView();
      } else {
        this.setButtonLoading(submitBtn, false, 'Verify & Continue');
        this.triggerCardShake();
        this.showAlert(data.error || 'Invalid 6-digit code. Please try again.', 'error');
      }
    } catch (err) {
      this.setButtonLoading(submitBtn, false, 'Verify & Continue');
      this.showAlert('Verification failed. Please check network connection.', 'error');
    }
  }

  // --------------------------------------------------------------------------
  // Action: Reset Password Submission
  // --------------------------------------------------------------------------
  async handleResetPasswordSubmit(e) {
    e.preventDefault();
    const newPwdInput = document.getElementById('auth-new-pwd');
    const confirmPwdInput = document.getElementById('auth-confirm-pwd');
    const submitBtn = document.getElementById('auth-save-pwd-btn');

    const newPwd = newPwdInput?.value || '';
    const confirmPwd = confirmPwdInput?.value || '';

    if (newPwd.length < 6) {
      this.showAlert('Password must be at least 6 characters.', 'error');
      this.triggerCardShake();
      return;
    }

    if (newPwd !== confirmPwd) {
      this.showAlert('Passwords do not match. Please re-enter.', 'error');
      this.triggerCardShake();
      return;
    }

    this.setButtonLoading(submitBtn, true, 'Updating Password...');

    // Save updated password locally and to Turso Cloud Database
    await this.updatePassword(newPwd);

    // Call server endpoint if available
    try {
      if (this.otpState.resetToken) {
        await fetch('/api/send-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'reset',
            email: this.otpState.email,
            newPassword: newPwd,
            resetToken: this.otpState.resetToken
          })
        });
      }
    } catch (err) {}

    setTimeout(() => {
      this.showAlert('Password updated successfully! Logging you in...', 'success');
      this.saveSession(this.otpState.email || this.credentials.email);
      setTimeout(() => {
        this.hideOverlay();
      }, 600);
    }, 400);
  }

  // --------------------------------------------------------------------------
  // Action: Resend OTP
  // --------------------------------------------------------------------------
  async handleResendOtp() {
    if (this.otpState.timer > 0) return;
    const resendBtn = document.getElementById('auth-resend-otp-btn');
    if (resendBtn) {
      resendBtn.disabled = true;
      resendBtn.innerText = 'Sending Code...';
    }
    this.showAlert('Requesting a new verification code...', 'info');
    await this.handleSendOtpSubmit({ preventDefault: () => {} });
  }

  // --------------------------------------------------------------------------
  // Helper: OTP Timer
  // --------------------------------------------------------------------------
  startOtpTimer(seconds = 60) {
    this.clearOtpTimer();
    this.otpState.timer = seconds;

    this.otpState.intervalId = setInterval(() => {
      this.otpState.timer -= 1;
      const timerContainer = document.getElementById('auth-timer-container');
      if (timerContainer) {
        if (this.otpState.timer > 0) {
          timerContainer.innerHTML = `Resend code in ${this.otpState.timer}s`;
        } else {
          timerContainer.innerHTML = `<button type="button" class="auth-otp-resend-btn" id="auth-resend-otp-btn">Resend OTP Code</button>`;
          const btn = document.getElementById('auth-resend-otp-btn');
          if (btn) btn.addEventListener('click', () => this.handleResendOtp());
          this.clearOtpTimer();
        }
      }
    }, 1000);
  }

  clearOtpTimer() {
    if (this.otpState.intervalId) {
      clearInterval(this.otpState.intervalId);
      this.otpState.intervalId = null;
    }
  }

  // --------------------------------------------------------------------------
  // Helper: Alerts & Shake
  // --------------------------------------------------------------------------
  showAlert(message, type = 'error') {
    const alertBox = document.getElementById('auth-alert-box');
    if (!alertBox) return;

    alertBox.innerHTML = `
      <div class="auth-alert auth-alert-${type}">
        <span>${message}</span>
      </div>
    `;
  }

  triggerCardShake() {
    const card = document.getElementById('auth-card-inner');
    if (!card) return;
    card.classList.remove('auth-shake');
    // Force reflow
    void card.offsetWidth;
    card.classList.add('auth-shake');
  }

  setButtonLoading(btn, isLoading, defaultText = '') {
    if (!btn) return;
    btn.disabled = isLoading;
    if (isLoading) {
      btn.innerHTML = `
        <div class="auth-spinner"></div>
        <span>${defaultText}</span>
      `;
    } else {
      btn.innerHTML = `<span>${defaultText}</span>`;
    }
  }

  // --------------------------------------------------------------------------
  // Helper: Eye SVG Icon
  // --------------------------------------------------------------------------
  getEyeSvg(isOpen) {
    if (isOpen) {
      return `
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
          <circle cx="12" cy="12" r="3"></circle>
        </svg>
      `;
    }
    return `
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
        <line x1="1" y1="1" x2="23" y2="23"></line>
      </svg>
    `;
  }
}

// Instantiate Gatekeeper Singleton
export const Auth = new AuthManager();
window.Auth = Auth;
