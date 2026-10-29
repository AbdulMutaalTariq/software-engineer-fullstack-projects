/**
 * @file app.js
 * Summit Estate & Builders Accounting Dashboard (Blue & White Theme)
 * Pure Vanilla JavaScript Controller with Full CRUD for Sites, Entries, and Accounts.
 */

import { store, formatMoney, formatNumberOnly, getPakistanDate, getPakistanMonth, getPakistanLiveDateTime, isBankAccount, isCashSafeAccount, isMainSafeAccount } from './store.js';
import { getLanguage, setLanguage, t, updateStaticUITranslations } from './i18n.js';

const BIN_ICON_SVG = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>`;

class App {
  constructor() {
    this.currentLang = getLanguage();
    this.currentSite = 'all'; // 'all', 'main', 'site-a', 'site-b', 'site-c', etc.
    this.currentTab = 'dashboard';
    this.entriesTypeFilter = 'all'; // 'all', 'credit', 'debit'
    this.cashFlowPeriod = 'monthly';
    this.selectedLedgerAccountId = null; // When drilling into specific account statement
    this.editingEntryId = null; // When inline editing a Cash Book row
    this.lastAddedEntryId = null; // For smooth new row entrance & blue highlight
    this.countedViews = new Set(); // Track views that already animated count-up once per page load
    this.heroCountAnim = null; // Resilient persistent counter state
    this.entriesPage = 1;
    this.entriesPerPage = 10;
    this.cashbookPage = 1;
    this.cashbookPerPage = 10;
    this.ledgerPage = 1;
    this.ledgerPerPage = 10;
    this.accountsPage = 1;
    this.accountsPerPage = 10;
    this.trialBalancePage = 1;
    this.trialBalancePerPage = 10;
    this.cashFlowPage = 1;
    this.cashFlowPerPage = 10;
    this.reportsSitesPage = 1;
    this.reportsSitesPerPage = 10;
    this.reportsAccountsPage = 1;
    this.reportsAccountsPerPage = 10;
    this.revenuePage = 1;
    this.revenuePerPage = 10;
    this.expensesPage = 1;
    this.expensesPerPage = 10;
    this.sitesPage = 1;
    this.sitesPerPage = 10;

    const today = getPakistanDate();
    const thisMonth = getPakistanMonth();

    this.currentDate = today;
    this.currentMonth = thisMonth;
    this.cashbookMonth = thisMonth;
    this.cashbookSelectedDate = today;
    this.cashbookViewMode = 'single'; // 'single' | 'all'
    this.globalWorkingDate = null;
    try {
      const savedWorkingDate = sessionStorage.getItem('summit_global_working_date');
      if (savedWorkingDate && /^\d{4}-\d{2}-\d{2}$/.test(savedWorkingDate)) {
        this.globalWorkingDate = savedWorkingDate;
        this.cashbookSelectedDate = savedWorkingDate;
        this.cashbookMonth = savedWorkingDate.slice(0, 7);
      }
    } catch (e) {}
    this.selectedWorkerId = null;
    this.workerFilterMonth = thisMonth;
    this.workerHistoryPage = 1;
    this.workerHistoryPerPage = 10;
    this.workersSubTab = 'history';

    try {
      // 1. Session Storage: Keeps active tab & site on page refresh in same tab,
      // but automatically clears when the browser/tab is closed and reopened (defaulting to dashboard)
      const sessionTab = sessionStorage.getItem('summit_active_tab');
      const sessionSite = sessionStorage.getItem('summit_active_site');
      if (sessionTab && ['dashboard', 'cashbook', 'workers', 'ledger', 'accounts', 'trialbalance', 'reports', 'sites', 'revenue', 'expenses', 'cashflow'].includes(sessionTab)) {
        this.currentTab = sessionTab;
      }
      if (sessionSite && (sessionSite === 'all' || sessionSite === 'main' || store.getSiteById(sessionSite))) {
        this.currentSite = sessionSite;
      }

      // 2. URL params take precedence if explicitly present
      const urlParams = new URLSearchParams(window.location.search);
      const urlSite = urlParams.get('site');
      const urlTab = urlParams.get('tab');
      const urlAcc = urlParams.get('acc');
      if (urlSite && (urlSite === 'all' || urlSite === 'main' || store.getSiteById(urlSite))) {
        this.currentSite = urlSite;
      }
      if (urlTab && ['dashboard', 'cashbook', 'workers', 'ledger', 'accounts', 'trialbalance', 'reports', 'sites', 'revenue', 'expenses', 'cashflow', 'guide'].includes(urlTab)) {
        this.currentTab = urlTab;
      }
      if (urlAcc) {
        this.selectedLedgerAccountId = urlAcc;
      }

      sessionStorage.setItem('summit_active_tab', this.currentTab);
      sessionStorage.setItem('summit_active_site', this.currentSite);
    } catch (e) {
      console.warn('Tab/Site session init error:', e);
    }

    this.initTheme();
    this.initDOM();
    updateStaticUITranslations();
    this.startLiveClock();
    this.populateSiteDropdown();
    this.bindEvents();
    this.updateNavTabs(this.currentTab);
    this.updateUrlParams();
    this.render();

    store.onSync(() => {
      if (this.heroCountAnim && this.heroCountAnim.rafId) {
        cancelAnimationFrame(this.heroCountAnim.rafId);
        this.heroCountAnim = null;
      }
      this.countedViews.clear();
      this.populateSiteDropdown();
      this.render();
    });
  }

  // --- LIGHTWEIGHT NUMBER COUNT-UP ANIMATION (Pure Vanilla JS, 2500ms, 0kb library) ---
  animateCountUp(element, targetValue, duration = 2500) {
    if (!element) return;
    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      element.textContent = formatMoney(targetValue);
      this.countedViews.add('dashboard');
      return;
    }

    if (this.heroCountAnim && this.heroCountAnim.rafId) {
      cancelAnimationFrame(this.heroCountAnim.rafId);
    }

    const end = Number(targetValue) || 0;
    const start = 0;
    const startTime = performance.now();

    this.heroCountAnim = {
      active: true,
      current: 0,
      target: end,
      startTime: startTime,
      duration: duration,
      rafId: null
    };

    const update = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Gentle easeInOutQuad: smooth steady rolling numbers, clearly visible count
      const ease = progress < 0.5
        ? 2 * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 2) / 2;
      const current = Math.round(start + (this.heroCountAnim.target - start) * ease);
      this.heroCountAnim.current = current;

      // Resilient: find active .hero-amount even if re-rendered
      const targetEl = document.querySelector('.hero-amount') || element;
      if (targetEl) {
        targetEl.textContent = formatMoney(current);
      }

      if (progress < 1) {
        this.heroCountAnim.rafId = requestAnimationFrame(update);
      } else {
        this.heroCountAnim.active = false;
        this.heroCountAnim.rafId = null;
        this.countedViews.add('dashboard');
        if (targetEl) {
          targetEl.textContent = formatMoney(this.heroCountAnim.target);
        }
      }
    };
    this.heroCountAnim.rafId = requestAnimationFrame(update);
  }

  // --- REUSABLE PAGINATION HELPERS (10 Per Page Standard Across Whole Software) ---
  renderPaginationHTML(currentPage, totalPages, totalCount, startIndex, perPage, prefix, itemName = 'records') {
    const pages = Math.max(1, totalPages);
    if (totalCount === 0) {
      return `
        <div class="table-pagination-row">
          <div class="pagination-info">Showing <strong>0</strong> to <strong>0</strong> of <strong>0</strong> ${itemName} <span style="color: var(--t2); font-size: 11px; margin-left: 4px;">(10 per page)</span></div>
          <div class="pagination-controls">
            <button class="page-btn" disabled title="Previous page">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
              <span>Prev</span>
            </button>
            <button class="page-btn active" disabled>1</button>
            <button class="page-btn" disabled title="Next page">
              <span>Next</span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
            </button>
          </div>
        </div>
      `;
    }
    const endIndex = Math.min(startIndex + perPage, totalCount);

    let pageNums = [];
    if (pages <= 7) {
      pageNums = Array.from({ length: pages }, (_, i) => i + 1);
    } else {
      const set = new Set([1, pages, currentPage - 1, currentPage, currentPage + 1]);
      const sorted = Array.from(set).filter(p => p >= 1 && p <= pages).sort((a, b) => a - b);
      for (let i = 0; i < sorted.length; i++) {
        if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
          pageNums.push('...');
        }
        pageNums.push(sorted[i]);
      }
    }

    return `
      <div class="table-pagination-row">
        <div class="pagination-info">
          Showing <strong>${startIndex + 1}</strong> to <strong>${endIndex}</strong> of <strong>${totalCount}</strong> ${itemName} <span style="color: var(--t2); font-size: 11px; margin-left: 4px;">(10 per page)</span>
        </div>
        <div class="pagination-controls">
          <button class="page-btn btn-${prefix}-prev" ${currentPage <= 1 ? 'disabled' : ''} title="Previous page">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
            <span>Prev</span>
          </button>
          ${pageNums.map(p => {
            if (p === '...') return `<span style="padding: 0 4px; color: var(--t2); font-weight: 700;">...</span>`;
            return `<button class="page-btn btn-${prefix}-num ${p === currentPage ? 'active' : ''}" data-page="${p}">${p}</button>`;
          }).join('')}
          <button class="page-btn btn-${prefix}-next" ${currentPage >= pages ? 'disabled' : ''} title="Next page">
            <span>Next</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
          </button>
        </div>
      </div>
    `;
  }

  bindPaginationEvents(container, prefix, getPage, setPage, totalPages, renderCallback) {
    container.querySelector(`.btn-${prefix}-prev`)?.addEventListener('click', () => {
      if (getPage() > 1) {
        setPage(getPage() - 1);
        renderCallback();
      }
    });

    container.querySelector(`.btn-${prefix}-next`)?.addEventListener('click', () => {
      if (getPage() < totalPages) {
        setPage(getPage() + 1);
        renderCallback();
      }
    });

    container.querySelectorAll(`.btn-${prefix}-num`).forEach(btn => {
      btn.addEventListener('click', (e) => {
        const p = parseInt(e.currentTarget.getAttribute('data-page'), 10);
        if (!isNaN(p)) {
          setPage(p);
          renderCallback();
        }
      });
    });
  }

  // Theme Management (Light by default, remembered in localStorage)
  initTheme() {
    const savedTheme = localStorage.getItem('siteledger_theme');
    const htmlEl = document.documentElement;

    if (savedTheme === 'dark') {
      htmlEl.setAttribute('data-theme', 'dark');
      this.updateThemeTooltip(true);
    } else {
      htmlEl.removeAttribute('data-theme');
      if (!savedTheme) {
        localStorage.setItem('siteledger_theme', 'light');
      }
      this.updateThemeTooltip(false);
    }
  }

  updateThemeTooltip(isDark) {
    const btn = document.getElementById('theme-toggle-btn') || this.themeToggleBtn;
    if (btn) {
      const tooltip = isDark ? 'Switch to Light' : 'Switch to Dark';
      btn.setAttribute('title', tooltip);
      btn.setAttribute('aria-label', tooltip);
    }
  }

  toggleTheme() {
    const htmlEl = document.documentElement;
    const isDark = htmlEl.getAttribute('data-theme') === 'dark';
    const newTheme = isDark ? 'light' : 'dark';

    if (newTheme === 'dark') {
      htmlEl.setAttribute('data-theme', 'dark');
      this.updateThemeTooltip(true);
    } else {
      htmlEl.removeAttribute('data-theme');
      this.updateThemeTooltip(false);
    }

    localStorage.setItem('siteledger_theme', newTheme);
    this.showToast(`Theme: ${newTheme.toUpperCase()}`);
  }

  updateLiveClock() {
    if (this.globalWorkingDate) {
      this.updateTopbarDateDisplay();
      return;
    }
    const dateEl = document.getElementById('topbar-live-date');
    const timeEl = document.getElementById('topbar-live-time');
    if (dateEl && timeEl) {
      const { dateStr, timeStr } = getPakistanLiveDateTime(this.currentLang);
      dateEl.textContent = dateStr;
      timeEl.textContent = timeStr;
    }
  }

  updateTopbarDateDisplay() {
    const badge = document.getElementById('topbar-datetime-badge');
    const dateEl = document.getElementById('topbar-live-date');
    const timeEl = document.getElementById('topbar-live-time');
    const clockIcon = document.getElementById('topbar-clock-icon');
    const divider = document.getElementById('topbar-dt-divider');
    const pulse = document.getElementById('topbar-live-pulse');
    const resetBtn = document.getElementById('topbar-reset-date-btn');
    const isUrdu = this.currentLang === 'ur' || getLanguage() === 'ur';

    if (!badge || !dateEl) return;

    if (this.globalWorkingDate) {
      badge.classList.add('is-date-locked');
      badge.title = isUrdu 
        ? `ورکنگ تاریخ لاک ہے: ${this.globalWorkingDate} (تبدیل کرنے کے لیے کلک کریں)`
        : `Working Date Locked: ${this.globalWorkingDate} (Click to change date)`;

      let formatted = this.globalWorkingDate;
      try {
        const parts = this.globalWorkingDate.split('-');
        const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        formatted = d.toLocaleDateString(isUrdu ? 'ur-PK' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' });
      } catch (e) {}

      dateEl.innerHTML = `<span>${formatted}</span> <span style="font-size: 11px; margin-left: 3px;">🔒</span>`;
      if (timeEl) timeEl.style.display = 'none';
      if (clockIcon) clockIcon.style.display = 'none';
      if (divider) divider.style.display = 'none';
      if (pulse) pulse.style.display = 'none';
      if (resetBtn) {
        resetBtn.style.display = 'inline-flex';
        resetBtn.textContent = isUrdu ? '✕ لائیو تاریخ' : '✕ Reset';
      }
    } else {
      badge.classList.remove('is-date-locked');
      badge.title = isUrdu ? 'ورکنگ تاریخ لاک کرنے کے لیے کلک کریں' : 'Click to lock Global Working Date';
      if (timeEl) timeEl.style.display = '';
      if (clockIcon) clockIcon.style.display = '';
      if (divider) divider.style.display = '';
      if (pulse) pulse.style.display = '';
      if (resetBtn) resetBtn.style.display = 'none';
      const { dateStr, timeStr } = getPakistanLiveDateTime(this.currentLang);
      dateEl.textContent = dateStr;
      if (timeEl) timeEl.textContent = timeStr;
    }
  }

  setGlobalWorkingDate(dateStr) {
    this.globalWorkingDate = dateStr;
    try {
      sessionStorage.setItem('summit_global_working_date', dateStr);
    } catch (e) {}
    this.cashbookSelectedDate = dateStr;
    this.cashbookMonth = dateStr.slice(0, 7);
    this.updateTopbarDateDisplay();
    if (this.currentTab === 'cashbook') {
      this.render();
    }
    const isUrdu = this.currentLang === 'ur' || getLanguage() === 'ur';
    this.showToast(isUrdu ? `ورکنگ تاریخ لاک ہو گئی: ${dateStr}` : `Global Working Date Locked: ${dateStr}`);
  }

  clearGlobalWorkingDate() {
    this.globalWorkingDate = null;
    try {
      sessionStorage.removeItem('summit_global_working_date');
    } catch (e) {}
    const today = getPakistanDate();
    this.cashbookSelectedDate = today;
    this.cashbookMonth = today.slice(0, 7);
    this.updateTopbarDateDisplay();
    if (this.currentTab === 'cashbook') {
      this.render();
    }
    const isUrdu = this.currentLang === 'ur' || getLanguage() === 'ur';
    this.showToast(isUrdu ? 'لائیو تاریخ پر واپس ری سیٹ ہو گیا' : 'Reset to Live Today');
  }

  startLiveClock() {
    this.updateLiveClock();
    if (this._clockInterval) clearInterval(this._clockInterval);
    this._clockInterval = setInterval(() => this.updateLiveClock(), 1000);
  }

  initDOM() {
    this.mainContainer = document.getElementById('main-view-container');
    this.siteDropdownTrigger = document.getElementById('site-dropdown-trigger');
    this.siteDropdownWrapper = document.querySelector('.site-dropdown-wrapper');
    this.siteDropdownMenu = document.getElementById('site-dropdown-menu');
    this.siteSelectedLabel = document.getElementById('site-dropdown-selected-label');
    this.themeToggleBtn = document.getElementById('theme-toggle-btn');
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    this.updateThemeTooltip(isDark);
    this.newEntryBtn = document.getElementById('topbar-new-entry-btn');
    this.exportBtn = document.getElementById('topbar-export-btn');
    this.modalContainer = document.getElementById('modal-container');
    this.toastContainer = document.getElementById('toast-container');
    this.sidebar = document.getElementById('app-sidebar');
    this.sidebarBackdrop = document.getElementById('sidebar-backdrop');
    this.mobileMenuBtn = document.getElementById('mobile-menu-btn');
    this.sidebarCloseBtn = document.getElementById('sidebar-close-btn');

    // Trigger cascading slideshow animation on sidebar tabs
    const sidebarNav = document.getElementById('sidebar-nav');
    if (sidebarNav) {
      sidebarNav.classList.remove('sidebar-nav-animated');
      void sidebarNav.offsetWidth;
      sidebarNav.classList.add('sidebar-nav-animated');
    }
  }

  // Dynamically renders options in the Site Dropdown so newly added sites appear instantly
  populateSiteDropdown() {
    if (!this.siteDropdownMenu) return;

    const sites = store.getSites();
    let html = `
      <div class="site-option ${this.currentSite === 'all' ? 'active' : ''}" data-site="all" role="option">
        <span class="option-chip">ALL</span>
        <div class="option-info">
          <strong>${t('topbar.all_sites_title')}</strong>
          <small>${t('topbar.all_sites_desc')}</small>
        </div>
      </div>
      <div class="site-option ${this.currentSite === 'main' ? 'active' : ''}" data-site="main" role="option">
        <span class="option-chip">MAIN</span>
        <div class="option-info">
          <strong>${t('topbar.main_office_title')}</strong>
          <small>${t('topbar.main_office_desc')}</small>
        </div>
      </div>
    `;

    sites.forEach(s => {
      const isActive = this.currentSite === s.id;
      html += `
        <div class="site-option ${isActive ? 'active' : ''}" data-site="${s.id}" role="option">
          <span class="option-chip">${s.code}</span>
          <div class="option-info">
            <strong>${escapeHtml(s.name)}</strong>
            <small>${escapeHtml(s.location)}</small>
          </div>
        </div>
      `;
    });

    this.siteDropdownMenu.innerHTML = html;

    // Re-bind click handlers
    this.siteDropdownMenu.querySelectorAll('.site-option').forEach(option => {
      option.addEventListener('click', (e) => {
        const siteKey = e.currentTarget.getAttribute('data-site');
        this.setSiteFilter(siteKey);
        this.siteDropdownWrapper.classList.remove('open');
      });
    });

    this.updateDropdownLabel();
  }

  updateDropdownLabel() {
    if (!this.siteSelectedLabel) return;
    if (this.currentSite === 'all') {
      this.siteSelectedLabel.textContent = t('topbar.all_sites_title');
    } else if (this.currentSite === 'main') {
      this.siteSelectedLabel.textContent = t('topbar.main_office_title');
    } else {
      const site = store.getSiteById(this.currentSite);
      this.siteSelectedLabel.textContent = site ? site.code : 'All sites';
    }
  }

  bindEvents() {
    // Theme toggle
    this.themeToggleBtn?.addEventListener('click', () => this.toggleTheme());

    // Site Dropdown toggle
    this.siteDropdownTrigger?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.siteDropdownWrapper.classList.toggle('open');
      const expanded = this.siteDropdownWrapper.classList.contains('open');
      this.siteDropdownTrigger.setAttribute('aria-expanded', expanded);
    });

    document.addEventListener('click', (e) => {
      if (!this.siteDropdownWrapper.contains(e.target)) {
        this.siteDropdownWrapper.classList.remove('open');
        this.siteDropdownTrigger.setAttribute('aria-expanded', 'false');
      }
    });

    // Sidebar navigation tabs (exclude .nav-tab-parent so parents toggle accordion)
    document.querySelectorAll('.sidebar-nav .nav-tab:not(.nav-tab-parent)').forEach(tab => {
      tab.addEventListener('click', (e) => {
        const targetTab = e.currentTarget.getAttribute('data-tab');
        this.selectedLedgerAccountId = null; // reset drilldown
        this.switchTab(targetTab);
        this.closeMobileSidebar();
      });
    });

    // Detail Summary sub-children toggle
    const navGroupSummary = document.getElementById('nav-group-summary');
    const navTabSummary = document.getElementById('nav-tab-summary');
    navTabSummary?.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = navGroupSummary?.classList.toggle('open');
      navTabSummary.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    document.getElementById('nav-sub-revenue')?.addEventListener('click', () => {
      this.switchTab('revenue');
      this.closeMobileSidebar();
    });

    document.getElementById('nav-sub-expenses')?.addEventListener('click', () => {
      this.switchTab('expenses');
      this.closeMobileSidebar();
    });

    document.getElementById('nav-sub-cashflow')?.addEventListener('click', () => {
      this.switchTab('cashflow');
      this.closeMobileSidebar();
    });

    // Sites sub-children
    const navGroupSites = document.getElementById('nav-group-sites');
    document.getElementById('nav-tab-sites')?.addEventListener('click', (e) => {
      e.stopPropagation();
      navGroupSites?.classList.toggle('open');
    });

    document.getElementById('nav-sub-all-sites')?.addEventListener('click', () => {
      this.switchTab('sites');
      this.closeMobileSidebar();
    });

    document.getElementById('nav-sub-create-site')?.addEventListener('click', () => {
      this.openSiteModal('add');
      this.closeMobileSidebar();
    });

    // Mobile Sidebar
    this.mobileMenuBtn?.addEventListener('click', () => {
      this.sidebar.classList.add('mobile-open');
      this.sidebarBackdrop.classList.add('mobile-open');
    });

    this.sidebarCloseBtn?.addEventListener('click', () => this.closeMobileSidebar());
    this.sidebarBackdrop?.addEventListener('click', () => this.closeMobileSidebar());

    // Topbar Global Working Date Picker
    const topbarBadge = document.getElementById('topbar-datetime-badge');
    const globalDatePicker = document.getElementById('topbar-global-datepicker');
    const resetDateBtn = document.getElementById('topbar-reset-date-btn');

    if (topbarBadge && globalDatePicker) {
      topbarBadge.addEventListener('click', (e) => {
        if (e.target.closest('#topbar-reset-date-btn')) return;
        globalDatePicker.value = this.globalWorkingDate || getPakistanDate();
        try {
          if (typeof globalDatePicker.showPicker === 'function') {
            globalDatePicker.showPicker();
          } else {
            globalDatePicker.click();
          }
        } catch (err) {
          globalDatePicker.click();
        }
      });

      globalDatePicker.addEventListener('change', (e) => {
        const chosen = e.target.value;
        if (chosen) {
          this.setGlobalWorkingDate(chosen);
        }
      });
    }

    if (resetDateBtn) {
      resetDateBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.clearGlobalWorkingDate();
      });
    }

    // Topbar New Entry
    this.newEntryBtn?.addEventListener('click', () => {
      this.openNewEntryModal();
    });

    // Topbar Export
    this.exportBtn?.addEventListener('click', () => {
      this.exportDataCSV();
    });

    // Language Toggle (English / Urdu)
    document.getElementById('lang-toggle-btn')?.addEventListener('click', () => {
      const nextLang = this.currentLang === 'en' ? 'ur' : 'en';
      this.currentLang = setLanguage(nextLang);
      updateStaticUITranslations();
      this.updateLiveClock();
      this.populateSiteDropdown();
      this.render();
      this.showToast(this.currentLang === 'ur' ? 'زبان اردو میں تبدیل ہو گئی' : 'Language switched to English');
    });

    // Reset sample data
    document.getElementById('btn-reset-data')?.addEventListener('click', () => {
      if (confirm('Reset sample accounting data?')) {
        store.reset();
        this.populateSiteDropdown();
        this.showToast('Sample data reset successfully');
        this.render();
      }
    });
  }

  closeMobileSidebar() {
    this.sidebar.classList.remove('mobile-open');
    this.sidebarBackdrop.classList.remove('mobile-open');
  }

  setSiteFilter(siteKey) {
    this.currentSite = siteKey;
    this.entriesPage = 1;
    this.cashbookPage = 1;
    this.ledgerPage = 1;
    this.accountsPage = 1;
    this.trialBalancePage = 1;
    this.cashFlowPage = 1;
    this.revenuePage = 1;
    this.expensesPage = 1;
    this.sitesPage = 1;
    this.reportsSitesPage = 1;
    this.reportsAccountsPage = 1;
    try {
      sessionStorage.setItem('summit_active_site', siteKey);
    } catch (e) {}
    this.populateSiteDropdown();
    this.updateUrlParams();
    this.showToast(`Filtered: ${this.siteSelectedLabel.textContent}`);
    this.render();
  }

  updateUrlParams() {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('site', this.currentSite);
      url.searchParams.set('tab', this.currentTab);
      if (this.currentTab === 'ledger' && this.selectedLedgerAccountId) {
        url.searchParams.set('acc', this.selectedLedgerAccountId);
      } else {
        url.searchParams.delete('acc');
      }
      window.history.replaceState({}, '', url.toString());
    } catch (e) {
      // ignore
    }
  }

  updateNavTabs(tabKey) {
    document.querySelectorAll('.sidebar-nav .nav-tab').forEach(t => {
      const match = t.getAttribute('data-tab') === tabKey;
      t.classList.toggle('active', match);
    });

    // Sites group handling
    const navGroupSites = document.getElementById('nav-group-sites');
    const subAllSites = document.getElementById('nav-sub-all-sites');
    if (tabKey === 'sites') {
      navGroupSites?.classList.add('open');
      document.getElementById('nav-tab-sites')?.classList.add('active');
      subAllSites?.classList.add('active');
    } else {
      subAllSites?.classList.remove('active');
    }

    // Detail Summary group handling
    const navGroupSummary = document.getElementById('nav-group-summary');
    const navTabSummary = document.getElementById('nav-tab-summary');
    const navSubRevenue = document.getElementById('nav-sub-revenue');
    const navSubExpenses = document.getElementById('nav-sub-expenses');
    const navSubCashflow = document.getElementById('nav-sub-cashflow');

    if (['revenue', 'expenses', 'cashflow'].includes(tabKey)) {
      navGroupSummary?.classList.add('open');
      navTabSummary?.classList.add('active');
      navSubRevenue?.classList.toggle('active', tabKey === 'revenue');
      navSubExpenses?.classList.toggle('active', tabKey === 'expenses');
      navSubCashflow?.classList.toggle('active', tabKey === 'cashflow');
    } else {
      navTabSummary?.classList.remove('active');
      navSubRevenue?.classList.remove('active');
      navSubExpenses?.classList.remove('active');
      navSubCashflow?.classList.remove('active');
    }
  }

  switchTab(tabKey) {
    this.currentTab = tabKey;
    try {
      sessionStorage.setItem('summit_active_tab', tabKey);
    } catch (e) {}
    this.updateUrlParams();
    this.updateNavTabs(tabKey);
    this.render();

    const scrollEl = document.getElementById('content-scroll');
    if (scrollEl) scrollEl.scrollTop = 0;
  }

  render() {
    this.mainContainer.innerHTML = '';

    switch (this.currentTab) {
      case 'dashboard':
        this.renderDashboard();
        break;
      case 'revenue':
        this.renderRevenueView();
        break;
      case 'expenses':
        this.renderExpensesView();
        break;
      case 'cashflow':
        this.renderCashFlowView();
        break;
      case 'cashbook':
        this.renderCashBookView();
        break;
      case 'workers':
        this.renderWorkersView();
        break;
      case 'ledger':
        this.renderLedgerView();
        break;
      case 'accounts':
        this.renderAccountsView();
        break;
      case 'trialbalance':
        this.renderTrialBalanceView();
        break;
      case 'sites':
        this.renderSitesView();
        break;
      case 'reports':
        this.renderReportsView();
        break;
      case 'guide':
        this.renderGuideView();
        break;
      default:
        this.renderDashboard();
        break;
    }
  }

  // Dynamic Cash Flow Wave for Dashboard Hero Card
  generateDynamicCashWaveSVG(siteFilter) {
    const summary = store.getFinancialSummary(siteFilter);
    const txs = store.getTransactions({ siteId: siteFilter });

    const sorted = [...txs].sort((a, b) => {
      if (a.date !== b.date) return (a.date || '').localeCompare(b.date || '');
      return (a.id || '').localeCompare(b.id || '');
    });

    const balances = [];
    let run = 0;

    sorted.forEach(t => {
      let change = 0;
      if (siteFilter && siteFilter !== 'all' && siteFilter !== 'main') {
        if (t.type === 'transfer' && t.toSiteId === siteFilter) change += t.amount;
        if (t.type === 'expense' && t.siteId === siteFilter) {
          const fa = t.fromAccount || '';
          if (!fa.includes('Main Cash') && !fa.includes('Safe') && !fa.toLowerCase().includes('head office') && !fa.toLowerCase().includes('bank')) {
            change -= t.amount;
          }
        }
      } else if (siteFilter === 'main') {
        if (t.type === 'income') change += t.amount;
        if (t.type === 'transfer' && (t.fromSiteId === 'main' || !t.fromSiteId)) change -= t.amount;
        if (t.type === 'expense' && t.siteId === 'main') change -= t.amount;
      } else {
        if (t.type === 'income') change += t.amount;
        if (t.type === 'expense') change -= t.amount;
      }
      run += change;
      balances.push(run);
    });

    let points = balances.slice(-8);
    const curBal = Number(summary.totalBalance) || 0;

    if (points.length < 3) {
      if (curBal === 0) {
        points = [0, 5000, 2000, 8000, 4000, 10000, 0];
      } else {
        points = [
          curBal * 0.72,
          curBal * 0.88,
          curBal * 0.81,
          curBal * 0.94,
          curBal * 0.90,
          curBal * 0.97,
          curBal
        ];
      }
    }

    const min = Math.min(...points);
    const max = Math.max(...points);
    const diff = (max - min) || (Math.abs(curBal) || 10000);
    const w = 150;
    const h = 48;
    const padY = 8;
    const usableH = h - (padY * 2);

    const coords = points.map((val, idx) => {
      const x = Math.round((idx / (points.length - 1)) * w);
      const ratio = (val - min) / diff;
      const y = Math.max(padY, Math.min(h - padY, Math.round(h - padY - (ratio * usableH))));
      return { x, y };
    });

    let linePath = `M ${coords[0].x},${coords[0].y}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const p0 = coords[i];
      const p1 = coords[i + 1];
      const cpX = Math.round((p0.x + p1.x) / 2);
      linePath += ` C ${cpX},${p0.y} ${cpX},${p1.y} ${p1.x},${p1.y}`;
    }

    const last = coords[coords.length - 1];
    const areaPath = `${linePath} L ${w},${h} L 0,${h} Z`;

    return `
      <svg class="hero-chart-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
        <defs>
          <linearGradient id="liveHeroGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.55" />
            <stop offset="65%" stop-color="#ffffff" stop-opacity="0.12" />
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0.0" />
          </linearGradient>
          <linearGradient id="liveWaveStroke" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="rgba(255,255,255,0.75)" />
            <stop offset="100%" stop-color="#ffffff" />
          </linearGradient>
        </defs>
        <path d="${areaPath}" fill="url(#liveHeroGrad)" class="hero-wave-area" />
        <path d="${linePath}" fill="none" stroke="url(#liveWaveStroke)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" class="hero-wave-stroke" pathLength="100" />
        <circle cx="${last.x}" cy="${last.y}" r="3.5" fill="#ffffff" class="wave-live-point" />
      </svg>
    `;
  }

  // =========================================================================
  // 1. DASHBOARD VIEW (Fintech Dark Orange Style + Edit/Delete Actions)
  // =========================================================================
  renderDashboard() {
    const summary = store.getFinancialSummary(this.currentSite);
    const sites = store.getSites();
    const cashFlow = store.getCashFlowData(this.currentSite);
    const entries = store.getEntries(this.currentSite, this.entriesTypeFilter);
    const expensesBreakdown = store.getExpensesBreakdown(this.currentSite);

    const filteredEntries = (!this.entriesTypeFilter || this.entriesTypeFilter === 'all')
      ? entries
      : entries.filter(e => e.type === this.entriesTypeFilter);

    const totalEntries = filteredEntries.length;
    const totalPages = Math.max(1, Math.ceil(totalEntries / this.entriesPerPage));
    if (this.entriesPage > totalPages) this.entriesPage = totalPages;
    if (this.entriesPage < 1) this.entriesPage = 1;
    const startIndex = (this.entriesPage - 1) * this.entriesPerPage;
    const paginatedEntries = filteredEntries.slice(startIndex, startIndex + this.entriesPerPage);

    const pageWrapper = document.createElement('div');
    pageWrapper.className = 'page-wrapper';

    pageWrapper.innerHTML = `
      <!-- 1. Title "Overview", subtitle "Here is the summary of overall data" -->
      <div class="overview-header">
        <div class="overview-title">
          <h1>${t('dash.overview', 'Overview')}</h1>
          <p>${t('dash.summary_sub', 'Here is the summary of overall data')} &bull; Scope: <strong>${escapeHtml(summary.scopeName)}</strong></p>
        </div>
        <div class="overview-actions">
          <div class="site-scope-chip">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            <span>${summary.scopeName}</span>
          </div>
          <button class="btn-share-action" id="btn-share-dash" title="Share Dashboard (${summary.scopeName})">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="18" cy="5" r="3"></circle>
              <circle cx="6" cy="12" r="3"></circle>
              <circle cx="18" cy="19" r="3"></circle>
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
            </svg>
            <span>${t('btn.share', 'Share')}</span>
          </button>
        </div>
      </div>

      <!-- 2. Hero Card "Cash in Hand" (Full Width with Dynamic Wave & Live Pulsing Badge) -->
      <div style="margin-bottom: 24px; width: 100%;">
        <div class="card hero-card">
          <div class="hero-top">
            <span class="hero-label">${t('cash.cash_in_hand', 'Cash in Hand')}</span>
            <span class="hero-pill live-hero-pill">
              <span class="hero-live-pulse"></span>
              Live PKR
            </span>
          </div>

          <div class="hero-main">
            <div class="hero-amount">${this.heroCountAnim?.active && this.heroCountAnim.target === summary.totalBalance ? formatMoney(this.heroCountAnim.current) : formatMoney(summary.totalBalance)}</div>
            <!-- Dynamic fluid cash wave SVG with live pulse -->
            <div class="hero-chart-container">
              ${this.generateDynamicCashWaveSVG(this.currentSite)}
            </div>
          </div>

          <div class="hero-sub">
            <span>&bull; ${summary.isSite ? 'Physical Cash in Hand at site (Funds Received minus Expenses)' : 'Central safe & combined liquidity'}</span>
          </div>
        </div>
      </div>



      <!-- 4. ACTIVE CONSTRUCTION SITES section (Header + Cards) -->
      <section class="sites-section">
        <div class="sites-header-row">
          <div class="sites-header-left">
            <h2>${t('dash.active_sites', 'Active Construction Sites')}</h2>
            <p>Site books: Funds from Head Office &bull; Expenses &bull; Cash in Hand</p>
          </div>
          <button class="btn btn-outline" id="btn-all-sites-action">${t('nav.all_sites', 'All Sites')} &rarr;</button>
        </div>

        <div class="sites-grid">
          ${sites.map(s => {
            const sSummary = store.getFinancialSummary(s.id);
            const sAmad = sSummary.totalAmad;
            const sKharcha = sSummary.totalExpenses;
            const sCash = sSummary.totalBalance;

            const addressParts = [s.location, s.client].filter(Boolean);
            const addressHtml = addressParts.length > 0 
              ? `<div class="site-address">${escapeHtml(addressParts.join(' • '))}</div>` 
              : '';

            return `
              <div class="site-card">
                <div class="site-card-top-row">
                  <span class="site-chip">${s.code}</span>
                  <button class="btn-edit-site-card" data-site-id="${s.id}" title="Edit site details">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M12 20h9"></path>
                      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                    </svg>
                    <span>${t('btn.edit', 'Edit')}</span>
                  </button>
                </div>
                <div class="site-title">${escapeHtml(s.name)}</div>
                ${addressHtml}

                <div class="site-inner-box">
                  <div class="grid-cell">
                    <span class="grid-label">${t('sites.budget', 'Project Budget')} (Info)</span>
                    <span class="grid-val">${formatMoney(s.budget)}</span>
                  </div>
                  <div class="grid-cell">
                    <span class="grid-label">${t('cash.cash_in_hand', 'Cash in Hand')}</span>
                    <span class="grid-val balance">${formatMoney(sCash)}</span>
                  </div>
                  <div class="grid-cell">
                    <span class="grid-label">${t('cash.in_received', 'Funds Received')}</span>
                    <span class="grid-val inflow">+${formatMoney(sAmad)}</span>
                  </div>
                  <div class="grid-cell">
                    <span class="grid-label">${t('cash.out_spent', 'Site Expenses')}</span>
                    <span class="grid-val spent">-${formatMoney(sKharcha)}</span>
                  </div>
                </div>

                <div class="site-card-meta">
                  <button type="button" class="site-meta-link btn-goto-site-accounts" data-site-id="${s.id}" title="View accounts for ${escapeHtml(s.name)}">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
                      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
                    </svg>
                    <span>Site Ledger &amp; Accounts</span>
                  </button>
                  <span class="site-meta-dot">&bull;</span>
                  <button type="button" class="site-meta-link btn-goto-site-transactions" data-site-id="${s.id}" title="View Cash Book for ${escapeHtml(s.name)}">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                      <rect x="2" y="4" width="20" height="16" rx="2"></rect>
                      <line x1="2" y1="10" x2="22" y2="10"></line>
                    </svg>
                    <span>Site Cash Book</span>
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <!-- 5. "Recent entries" table with tabs All / Credit / Debit & Actions (Edit / Delete) -->
      <div class="table-card" id="dashboard-recent-entries-card">
        <div class="table-header-row">
          <div style="display: flex; align-items: center; gap: 12px;">
            <span class="table-title">${t('dash.recent_entries', 'Recent entries')}</span>
            <button class="btn btn-sm btn-orange-hero" id="btn-quick-add-entry">${t('dash.add_entry', '+ Add Entry')}</button>
          </div>
          <div class="filter-pills-group">
            <button class="filter-pill ${this.entriesTypeFilter === 'all' ? 'active' : ''}" data-type="all">${t('btn.all', 'All')}</button>
            <button class="filter-pill ${this.entriesTypeFilter === 'credit' ? 'active' : ''}" data-type="credit">${t('cash.in_received', 'Cash In (Received)')}</button>
            <button class="filter-pill ${this.entriesTypeFilter === 'debit' ? 'active' : ''}" data-type="debit">${t('cash.out_spent', 'Cash Out (Spent)')}</button>
          </div>
        </div>

        <div class="responsive-table-box">
          <table class="fintech-table table-dash">
            <thead>
              <tr>
                <th style="width: 100px;">${t('cash.date', 'Date')}</th>
                <th>${t('cash.particulars', 'Description')}</th>
                <th>${t('cash.account_head', 'Account')}</th>
                <th style="width: 100px;">${t('nav.sites', 'Site')}</th>
                <th style="width: 110px;">${t('cash.flow_type', 'Flow Type')}</th>
                <th class="amount-num" style="width: 130px;">${t('cash.amount', 'Amount')}</th>
                <th class="col-actions" style="width: 110px; text-align: right;">${t('cash.actions', 'Actions')}</th>
              </tr>
            </thead>
            <tbody id="dash-entries-tbody">
              ${this.renderDashboardEntriesRows(paginatedEntries)}
            </tbody>
            <tfoot>
              <tr style="font-weight: 800; border-top: 2px solid var(--bd); background-color: var(--sf2);">
                <td colspan="5" style="text-align: right; padding-right: 14px;">${t('dash.total_exp', 'TOTAL EXPENSES:')}</td>
                <td class="amount-num debit-val" style="font-size: 14px;">-${formatMoney(summary.totalExpenses)}</td>
                <td></td>
              </tr>
              <tr style="font-weight: 800; border-top: 1px solid var(--bd); background-color: var(--sf2);">
                <td colspan="5" style="text-align: right; padding-right: 14px; color: var(--ac); font-size: 13px;">${t('dash.end_balance', 'END BALANCE TOTAL (CASH IN HAND):')}</td>
                <td class="amount-num" style="font-weight: 800; color: var(--ac); font-size: 14px;">${formatMoney(summary.totalBalance)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>

        <!-- Pagination Bar (10 entries per page with functional bottom right buttons) -->
        <div id="dash-entries-pagination">
          ${this.renderPaginationHTML(this.entriesPage, totalPages, totalEntries, startIndex, this.entriesPerPage, 'dash', 'entries')}
        </div>
      </div>
    `;

    this.mainContainer.appendChild(pageWrapper);

    // Number count-up ticker (runs on initial page load / after cloud sync, 1500ms)
    if (!this.countedViews.has('dashboard') && summary.totalBalance > 0) {
      this.animateCountUp(pageWrapper.querySelector('.hero-amount'), summary.totalBalance, 1500);
    }

    // Event Bindings
    pageWrapper.querySelector('#btn-share-dash')?.addEventListener('click', () => {
      this.openShareModal('dashboard');
    });

    pageWrapper.querySelector('#btn-all-sites-action')?.addEventListener('click', () => {
      this.switchTab('sites');
    });

    // Pagination events (in-place dashboard recent entries pagination)
    const dashPagination = pageWrapper.querySelector('#dash-entries-pagination');
    if (dashPagination) {
      this.bindPaginationEvents(
        dashPagination,
        'dash',
        () => this.entriesPage,
        (p) => { this.entriesPage = p; },
        totalPages,
        () => this.updateDashboardRecentEntries(pageWrapper)
      );
    }

    pageWrapper.querySelector('#btn-add-site-dash')?.addEventListener('click', () => {
      this.openSiteModal('add');
    });

    pageWrapper.querySelector('#btn-quick-add-entry')?.addEventListener('click', () => {
      this.openNewEntryModal();
    });

    pageWrapper.querySelectorAll('.btn-edit-site-card').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const siteId = e.currentTarget.getAttribute('data-site-id');
        this.openSiteModal('edit', siteId);
      });
    });

    pageWrapper.querySelectorAll('.btn-goto-site-accounts').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const siteId = e.currentTarget.getAttribute('data-site-id');
        this.setSiteFilter(siteId);
        this.switchTab('accounts');
      });
    });

    pageWrapper.querySelectorAll('.btn-goto-site-transactions').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const siteId = e.currentTarget.getAttribute('data-site-id');
        this.setSiteFilter(siteId);
        this.switchTab('cashbook');
      });
    });

    pageWrapper.querySelectorAll('.btn-edit-site').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const siteId = e.currentTarget.getAttribute('data-site-id');
        this.openSiteModal('edit', siteId);
      });
    });

    pageWrapper.querySelectorAll('.btn-del-site').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const siteId = e.currentTarget.getAttribute('data-site-id');
        this.confirmDeleteSite(siteId);
      });
    });

    // Filter pill events (in-place table update without re-rendering the whole page)
    pageWrapper.querySelectorAll('.filter-pill').forEach(btn => {
      btn.addEventListener('click', (e) => {
        this.entriesTypeFilter = e.currentTarget.getAttribute('data-type');
        this.entriesPage = 1;
        this.updateDashboardRecentEntries(pageWrapper);
      });
    });

    // Edit and Delete Entry
    pageWrapper.querySelectorAll('.btn-edit-entry').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        this.openEditEntryModal(id);
      });
    });

    pageWrapper.querySelectorAll('.btn-del-entry').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        this.confirmDeleteEntry(id);
      });
    });
  }

  renderDashboardEntriesRows(paginatedEntries) {
    if (!paginatedEntries || paginatedEntries.length === 0) {
      return `<tr><td colspan="7" style="text-align: center; color: var(--t2); padding: 32px;">No entries found.</td></tr>`;
    }
    return paginatedEntries.map(e => `
      <tr data-entry-id="${e.id}" class="${this.lastAddedEntryId === e.id ? 'row-highlight-new' : ''}">
        <td style="color: var(--t2); font-family: var(--font-mono);">${e.date}</td>
        <td>
          <strong>${escapeHtml(e.description)}</strong>
          ${e.isTransfer ? '<span class="badge-transfer" style="margin-left: 6px;">🔄 Transfer</span>' : ''}
          ${e.ref ? `<span style="font-size: 11px; color: var(--t2); margin-left: 6px;">(${escapeHtml(e.ref)})</span>` : ''}
        </td>
        <td style="color: var(--t2);">${escapeHtml(e.account)}</td>
        <td><span class="option-chip">${e.siteName}</span></td>
        <td>
          <span class="type-pill ${e.type === 'credit' ? 'credit' : 'debit'}">
            ${e.type === 'credit' ? t('cash.in', 'Cash In') : t('cash.out', 'Cash Out')}
          </span>
        </td>
        <td class="amount-num ${e.type === 'credit' ? 'credit-val' : 'debit-val'}">
          ${formatMoney(e.amount)}
        </td>
        <td class="col-actions">
          <div class="row-actions">
            <button class="btn-tbl-action btn-edit-entry" data-id="${e.id}" title="Edit entry">${t('btn.edit', 'Edit')}</button>
            <button class="btn-tbl-action delete btn-del-entry" data-id="${e.id}" title="Delete entry" aria-label="Delete entry">${BIN_ICON_SVG}</button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  updateDashboardRecentEntries(root = document) {
    const card = root.querySelector('#dashboard-recent-entries-card');
    if (!card) return;

    // 1. Update active styling on filter pills
    card.querySelectorAll('.filter-pill').forEach(btn => {
      const type = btn.getAttribute('data-type');
      btn.classList.toggle('active', type === this.entriesTypeFilter);
    });

    // 2. Fetch filtered & paginated entries
    const entries = store.getEntries(this.currentSite, this.entriesTypeFilter);
    const filteredEntries = (!this.entriesTypeFilter || this.entriesTypeFilter === 'all')
      ? entries
      : entries.filter(e => e.type === this.entriesTypeFilter);

    const totalEntries = filteredEntries.length;
    const totalPages = Math.max(1, Math.ceil(totalEntries / this.entriesPerPage));
    if (this.entriesPage > totalPages) this.entriesPage = totalPages;
    if (this.entriesPage < 1) this.entriesPage = 1;
    const startIndex = (this.entriesPage - 1) * this.entriesPerPage;
    const paginatedEntries = filteredEntries.slice(startIndex, startIndex + this.entriesPerPage);

    // 3. Update table rows
    const tbody = card.querySelector('#dash-entries-tbody');
    if (tbody) {
      tbody.innerHTML = this.renderDashboardEntriesRows(paginatedEntries);

      // Re-bind Edit and Delete entry events
      tbody.querySelectorAll('.btn-edit-entry').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const id = e.currentTarget.getAttribute('data-id');
          this.openEditEntryModal(id);
        });
      });

      tbody.querySelectorAll('.btn-del-entry').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const id = e.currentTarget.getAttribute('data-id');
          this.confirmDeleteEntry(id);
        });
      });
    }

    // 4. Update pagination controls
    const dashPagination = card.querySelector('#dash-entries-pagination');
    if (dashPagination) {
      dashPagination.innerHTML = this.renderPaginationHTML(
        this.entriesPage,
        totalPages,
        totalEntries,
        startIndex,
        this.entriesPerPage,
        'dash',
        'entries'
      );
      this.bindPaginationEvents(
        dashPagination,
        'dash',
        () => this.entriesPage,
        (p) => { this.entriesPage = p; },
        totalPages,
        () => this.updateDashboardRecentEntries(root)
      );
    }
  }

  // =========================================================================
  // 1B. REVENUE VIEW (Full Width Hero + Detailed Sources Breakdown + Table)
  // =========================================================================
  renderRevenueView() {
    this.mainContainer.innerHTML = '';
    const summary = store.getFinancialSummary(this.currentSite);
    const revenueBreakdown = store.getRevenueBreakdown(this.currentSite);
    const revenueEntries = store.getEntries(this.currentSite, 'credit');
    const filteredRev = revenueEntries;
    const totalRev = filteredRev.length;
    const totalRevPages = Math.ceil(totalRev / this.revenuePerPage) || 1;
    if (this.revenuePage > totalRevPages) this.revenuePage = totalRevPages;
    if (this.revenuePage < 1) this.revenuePage = 1;
    const revStart = (this.revenuePage - 1) * this.revenuePerPage;
    const paginatedRev = filteredRev.slice(revStart, revStart + this.revenuePerPage);

    const pageWrapper = document.createElement('div');
    pageWrapper.className = 'page-wrapper';

    pageWrapper.innerHTML = `
      <div class="overview-header">
        <div class="overview-title">
          <h1>${t('rev.title', 'Revenue')}</h1>
          <p>${t('rev.subtitle', 'Total receipts and client inflows overview')}</p>
        </div>
        <div class="site-scope-chip">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
          <span>${summary.scopeName}</span>
        </div>
      </div>

      <!-- Full Width Main Hero Block: Total Revenue -->
      <div style="margin-bottom: 24px; width: 100%;">
        <div class="card hero-card" style="background: linear-gradient(135deg, #0284c7 0%, #009DE0 52%, #38bdf8 100%);">
          <div class="hero-top">
            <span class="hero-label">${t('dash.total_revenue', 'Total Revenue')}</span>
            <span class="hero-pill">${summary.revenuePct} Cash In</span>
          </div>

          <div class="hero-main">
            <div class="hero-amount">${this.countedViews.has('revenue') ? formatMoney(summary.totalRevenue) : 'PKR 0'}</div>
            <!-- Smooth upward revenue area sparkline -->
            <div class="hero-chart-container">
              <svg class="hero-chart-svg" viewBox="0 0 140 48" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="revAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="#ffffff" stop-opacity="0.5" />
                    <stop offset="100%" stop-color="#ffffff" stop-opacity="0.0" />
                  </linearGradient>
                </defs>
                <path d="M0,42 Q30,35 60,22 T110,12 T140,4 L140,48 L0,48 Z" fill="url(#revAreaGrad)" />
                <path d="M0,42 Q30,35 60,22 T110,12 T140,4" fill="none" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </div>
          </div>

          <div class="hero-sub">
            <span>&bull; Total Receipts & Client Contract Advances across active construction sites</span>
          </div>
        </div>
      </div>

      <!-- Detailed Revenue Sources Section -->
      <section class="breakdown-section">
        <div class="breakdown-header">Revenue Sources & Contract Inflows (${revenueBreakdown.length} Accounts)</div>
        <div class="breakdown-grid">
          ${revenueBreakdown.length === 0 ? `
            <div class="card" style="padding: 24px; text-align: center; color: var(--t2); grid-column: 1 / -1;">No revenue accounts recorded.</div>
          ` : revenueBreakdown.map(item => `
            <div class="breakdown-card">
              <div class="breakdown-top-tags">
                <span class="breakdown-category-badge cat-client">Client Contract</span>
                <span class="breakdown-site-chip">${escapeHtml(item.siteName)}</span>
                <span class="breakdown-trend up">↑ +14.2%</span>
              </div>
              <div class="breakdown-acc-name">${escapeHtml(item.name)}</div>
              <div class="breakdown-bottom">
                <span class="breakdown-amount">${formatMoney(item.amount)}</span>
                <span class="breakdown-pct-label">${item.percent}% of total</span>
              </div>
              <div class="breakdown-progress-track">
                <div class="breakdown-progress-fill" style="width: ${item.percent}%;"></div>
              </div>
            </div>
          `).join('')}
        </div>
      </section>

      <!-- Revenue Register Table (10 per page) -->
      <div class="table-card" style="margin-top: 24px;">
        <div class="table-header-row" style="padding: 14px 18px; border-bottom: 1px solid var(--bd); display: flex; justify-content: space-between; align-items: center;">
          <div style="display: flex; align-items: center; gap: 10px;">
            <span class="table-title">Revenue & Cash In Register</span>
            <span class="site-chip">${totalRev} Receipts</span>
          </div>
          <button class="btn btn-sm btn-orange-hero" id="btn-add-rev-entry">+ Add Revenue Receipt</button>
        </div>

        <div class="responsive-table-box">
          <table class="fintech-table">
            <thead>
              <tr>
                <th style="width: 105px; text-align: left;">Date</th>
                <th style="text-align: left;">Particulars / Description</th>
                <th style="text-align: left;">Client / Account Head</th>
                <th style="width: 100px; text-align: left;">Site Scope</th>
                <th style="width: 100px; text-align: left;">Voucher Ref</th>
                <th class="amount-num" style="width: 150px; text-align: right;">Cash In (PKR)</th>
                <th style="width: 110px; text-align: right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${paginatedRev.length === 0 ? `
                <tr><td colspan="7" style="text-align: center; color: var(--t2); padding: 36px;">No revenue receipts found.</td></tr>
              ` : paginatedRev.map(e => `
                <tr>
                  <td style="color: var(--t2); font-family: var(--font-mono); font-weight: 600;">${e.date}</td>
                  <td><strong>${escapeHtml(e.description)}</strong></td>
                  <td><span class="breakdown-category-badge cat-client" style="font-size: 10px; margin-right: 6px;">Client</span> ${escapeHtml(e.account)}</td>
                  <td><span class="option-chip">${e.siteName}</span></td>
                  <td style="color: var(--t2); font-size: 11.5px;">${e.ref || '-'}</td>
                  <td class="amount-num credit-val" style="font-weight: 800;">+${formatMoney(e.amount)}</td>
                  <td style="text-align: right;">
                    <div class="row-actions" style="justify-content: flex-end;">
                      <button class="btn-tbl-action btn-edit-rev" data-id="${e.id}" title="Edit receipt">Edit</button>
                      <button class="btn-tbl-action delete btn-del-rev" data-id="${e.id}" title="Delete receipt" aria-label="Delete receipt">${BIN_ICON_SVG}</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
            <tfoot>
              <tr style="font-weight: 800; border-top: 2px solid var(--bd); background-color: var(--sf2);">
                <td colspan="5" style="text-align: right; padding-right: 18px;">TOTAL CASH IN:</td>
                <td class="amount-num credit-val" style="font-size: 14px;">+${formatMoney(summary.totalRevenue)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>

        ${this.renderPaginationHTML(this.revenuePage, totalRevPages, totalRev, revStart, this.revenuePerPage, 'rev', 'receipts')}
      </div>
    `;

    this.mainContainer.appendChild(pageWrapper);

    // Number count-up ticker (runs only ONCE on initial page load / refresh, 2500ms)
    if (!this.countedViews.has('revenue')) {
      this.animateCountUp(pageWrapper.querySelector('.hero-amount'), summary.totalRevenue, 2500);
      this.countedViews.add('revenue');
    }

    // Event Bindings
    this.bindPaginationEvents(pageWrapper, 'rev', () => this.revenuePage, (p) => { this.revenuePage = p; }, totalRevPages, () => this.renderRevenueView());

    pageWrapper.querySelector('#btn-add-rev-entry')?.addEventListener('click', () => {
      this.openNewEntryModal();
    });

    pageWrapper.querySelectorAll('.btn-edit-rev').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        this.openEditEntryModal(id);
      });
    });

    pageWrapper.querySelectorAll('.btn-del-rev').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        this.confirmDeleteEntry(id);
      });
    });
  }

  // =========================================================================
  // 1C. EXPENSES VIEW (Full Width Hero + Detailed Breakdown + Table)
  // =========================================================================
  renderExpensesView() {
    this.mainContainer.innerHTML = '';
    const summary = store.getFinancialSummary(this.currentSite);
    const expensesBreakdown = store.getExpensesBreakdown(this.currentSite);
    const expenseEntries = store.getEntries(this.currentSite, 'debit');
    const filteredExp = expenseEntries;
    const totalExp = filteredExp.length;
    const totalExpPages = Math.ceil(totalExp / this.expensesPerPage) || 1;
    if (this.expensesPage > totalExpPages) this.expensesPage = totalExpPages;
    if (this.expensesPage < 1) this.expensesPage = 1;
    const expStart = (this.expensesPage - 1) * this.expensesPerPage;
    const paginatedExp = filteredExp.slice(expStart, expStart + this.expensesPerPage);

    const pageWrapper = document.createElement('div');
    pageWrapper.className = 'page-wrapper';

    pageWrapper.innerHTML = `
      <div class="overview-header">
        <div class="overview-title">
          <h1>${t('exp.title', 'Expenses')}</h1>
          <p>${t('exp.subtitle', 'Disbursements, wages & material expenditures overview')}</p>
        </div>
        <div class="site-scope-chip">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
          <span>${summary.scopeName}</span>
        </div>
      </div>

      <!-- Full Width Main Hero Block: Total Expenses -->
      <div style="margin-bottom: 24px; width: 100%;">
        <div class="card hero-card" style="background: linear-gradient(135deg, #0369a1 0%, #0284c7 48%, #0ea5e9 100%);">
          <div class="hero-top">
            <span class="hero-label">${t('dash.total_expenses', 'Total Expenses')}</span>
            <span class="hero-pill">${summary.expensePct} Cash Out</span>
          </div>

          <div class="hero-main">
            <div class="hero-amount">${this.countedViews.has('expenses') ? formatMoney(summary.totalExpenses) : 'PKR 0'}</div>
            <!-- Smooth outflow expenditure area sparkline -->
            <div class="hero-chart-container">
              <svg class="hero-chart-svg" viewBox="0 0 140 48" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="expAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="#ffffff" stop-opacity="0.45" />
                    <stop offset="100%" stop-color="#ffffff" stop-opacity="0.0" />
                  </linearGradient>
                </defs>
                <path d="M0,15 Q35,10 70,25 T110,32 T140,24 L140,48 L0,48 Z" fill="url(#expAreaGrad)" />
                <path d="M0,15 Q35,10 70,25 T110,32 T140,24" fill="none" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </div>
          </div>

          <div class="hero-sub">
            <span>&bull; Total Disbursements, Labor Wages, Materials & Central Overheads</span>
          </div>
        </div>
      </div>

      <!-- Detailed Expenses Breakdown Section -->
      <section class="breakdown-section">
        <div class="breakdown-header">Expenses Breakdown (${expensesBreakdown.length} Accounts)</div>
        <div class="breakdown-grid">
          ${expensesBreakdown.length === 0 ? `
            <div class="card" style="padding: 24px; text-align: center; color: var(--t2); grid-column: 1 / -1;">No expense accounts recorded.</div>
          ` : expensesBreakdown.map(item => {
            const catLower = (item.category || '').toLowerCase();
            const catClass = `cat-${catLower}`;
            return `
              <div class="breakdown-card">
                <div class="breakdown-top-tags">
                  <span class="breakdown-category-badge ${catClass}">${escapeHtml(item.category)}</span>
                  <span class="breakdown-site-chip">${escapeHtml(item.siteName)}</span>
                  <span class="breakdown-trend ${item.isUp ? 'up' : 'dn'}">
                    ${item.isUp ? '↑' : '↓'} ${item.change}
                  </span>
                </div>
                <div class="breakdown-acc-name">${escapeHtml(item.name)}</div>
                <div class="breakdown-bottom">
                  <span class="breakdown-amount">${formatMoney(item.amount)}</span>
                  <span class="breakdown-pct-label">${item.percent}% of total</span>
                </div>
                <div class="breakdown-progress-track">
                  <div class="breakdown-progress-fill" style="width: ${item.percent}%;"></div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <!-- Expenditures Register Table (10 per page) -->
      <div class="table-card" style="margin-top: 24px;">
        <div class="table-header-row" style="padding: 14px 18px; border-bottom: 1px solid var(--bd); display: flex; justify-content: space-between; align-items: center;">
          <div style="display: flex; align-items: center; gap: 10px;">
            <span class="table-title">Expenditures & Cash Out Register</span>
            <span class="site-chip">${totalExp} Expenditures</span>
          </div>
          <button class="btn btn-sm btn-orange-hero" id="btn-add-exp-entry">+ Add Expenditure</button>
        </div>

        <div class="responsive-table-box">
          <table class="fintech-table">
            <thead>
              <tr>
                <th style="width: 105px; text-align: left;">Date</th>
                <th style="text-align: left;">Particulars / Description</th>
                <th style="text-align: left;">Account Head</th>
                <th style="width: 120px; text-align: left;">Category</th>
                <th style="width: 100px; text-align: left;">Site Scope</th>
                <th style="width: 100px; text-align: left;">Voucher Ref</th>
                <th class="amount-num" style="width: 150px; text-align: right;">Cash Out (PKR)</th>
                <th style="width: 110px; text-align: right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${paginatedExp.length === 0 ? `
                <tr><td colspan="8" style="text-align: center; color: var(--t2); padding: 36px;">No expenditures found.</td></tr>
              ` : paginatedExp.map(e => {
                const catLower = (e.category || '').toLowerCase().trim();
                const catClass = 'cat-' + catLower.replace(/\s+/g, '-');
                return `
                  <tr>
                    <td style="color: var(--t2); font-family: var(--font-mono); font-weight: 600;">${e.date}</td>
                    <td><strong>${escapeHtml(e.description)}</strong></td>
                    <td>${escapeHtml(e.account)}</td>
                    <td><span class="breakdown-category-badge ${catClass}">${escapeHtml(e.category || 'General')}</span></td>
                    <td><span class="option-chip">${e.siteName}</span></td>
                    <td style="color: var(--t2); font-size: 11.5px;">${e.ref || '-'}</td>
                    <td class="amount-num debit-val" style="font-weight: 800;">-${formatMoney(e.amount)}</td>
                    <td style="text-align: right;">
                      <div class="row-actions" style="justify-content: flex-end;">
                        <button class="btn-tbl-action btn-edit-exp" data-id="${e.id}" title="Edit entry">Edit</button>
                        <button class="btn-tbl-action delete btn-del-exp" data-id="${e.id}" title="Delete entry" aria-label="Delete entry">${BIN_ICON_SVG}</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
            <tfoot>
              <tr style="font-weight: 800; border-top: 2px solid var(--bd); background-color: var(--sf2);">
                <td colspan="6" style="text-align: right; padding-right: 18px;">TOTAL CASH OUT:</td>
                <td class="amount-num debit-val" style="font-size: 14px;">-${formatMoney(summary.totalExpenses)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>

        ${this.renderPaginationHTML(this.expensesPage, totalExpPages, totalExp, expStart, this.expensesPerPage, 'exp', 'expenditures')}
      </div>
    `;

    this.mainContainer.appendChild(pageWrapper);

    // Number count-up ticker (runs only ONCE on initial page load / refresh, 2500ms)
    if (!this.countedViews.has('expenses')) {
      this.animateCountUp(pageWrapper.querySelector('.hero-amount'), summary.totalExpenses, 2500);
      this.countedViews.add('expenses');
    }

    // Event Bindings
    this.bindPaginationEvents(pageWrapper, 'exp', () => this.expensesPage, (p) => { this.expensesPage = p; }, totalExpPages, () => this.renderExpensesView());

    pageWrapper.querySelector('#btn-add-exp-entry')?.addEventListener('click', () => {
      this.openNewEntryModal();
    });

    pageWrapper.querySelectorAll('.btn-edit-exp').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        this.openEditEntryModal(id);
      });
    });

    pageWrapper.querySelectorAll('.btn-del-exp').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        this.confirmDeleteEntry(id);
      });
    });
  }

  // =========================================================================
  // 1D. CASH FLOW VIEW (Monthly & Weekly Interactive Cash Movement)
  // =========================================================================
  renderCashFlowView() {
    this.mainContainer.innerHTML = '';
    const summary = store.getFinancialSummary(this.currentSite);
    const cashFlow = store.getCashFlowData(this.currentSite, this.cashFlowPeriod);
    const maxFlow = Math.max(...cashFlow.map(cf => Math.max(cf.debit, cf.credit)), 1);
    const activeItem = (cashFlow.length > 0) ? (cashFlow.find(cf => cf.isCurrent) || cashFlow[cashFlow.length - 1]) : { debit: 0, credit: 0, month: '', fullLabel: '' };

    const totalCF = cashFlow.length;
    const totalCFPages = Math.ceil(totalCF / this.cashFlowPerPage) || 1;
    if (this.cashFlowPage > totalCFPages) this.cashFlowPage = totalCFPages;
    if (this.cashFlowPage < 1) this.cashFlowPage = 1;
    const cfStart = (this.cashFlowPage - 1) * this.cashFlowPerPage;
    const paginatedCF = cashFlow.slice(cfStart, cfStart + this.cashFlowPerPage);

    const pageWrapper = document.createElement('div');
    pageWrapper.className = 'page-wrapper';

    pageWrapper.innerHTML = `
      <div class="overview-header">
        <div class="overview-title">
          <h1>${t('cf.title', 'Cash Flow')}</h1>
          <p>${t('cf.subtitle', 'Consolidated cash movement timeline and trends')} (${this.cashFlowPeriod === 'weekly' ? t('cf.weekly', 'Weekly') : t('cf.monthly', 'Monthly')})</p>
        </div>
        <div class="site-scope-chip">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
          <span>${summary.scopeName}</span>
        </div>
      </div>

      <!-- Cash flow card, FULL WIDTH -->
      <div class="cashflow-card">
        <div class="cashflow-header">
          <div class="cashflow-heading-row">
            <div>
              <span class="cashflow-title">${this.cashFlowPeriod === 'weekly' ? 'Weekly Active Cash Flow' : 'Monthly Cash Flow'}</span>
              <div class="cashflow-amount">${this.cashFlowPeriod === 'weekly' ? formatMoney(activeItem.debit) : formatMoney(summary.totalRevenue)}</div>
              <small style="color: var(--t2); font-size: 11.5px; font-weight: 500;">
                ${cashFlow.length > 0 ? (this.cashFlowPeriod === 'weekly' ? `Showing ${cashFlow.length}-week active project cash movements` : `Showing ${cashFlow.length}-month consolidated accounting timeline`) : 'No active cash movements recorded'}
              </small>
            </div>
          </div>
          <div class="cashflow-period-tabs">
            <button type="button" class="period-tab-btn ${this.cashFlowPeriod === 'monthly' ? 'active' : ''}" data-period="monthly">${t('cf.monthly', 'Monthly')}</button>
            <button type="button" class="period-tab-btn ${this.cashFlowPeriod === 'weekly' ? 'active' : ''}" data-period="weekly">${t('cf.weekly', 'Weekly')}</button>
          </div>
        </div>

        <!-- Dynamic Bar Chart: Monthly or Weekly with Tooltip -->
        <div class="bar-chart-container" id="bar-chart-container">
          ${cashFlow.length === 0 ? `
            <div style="display: flex; align-items: center; justify-content: center; width: 100%; height: 140px; color: var(--t2); font-size: 13px; font-weight: 600;">
              No cash flow activity recorded yet.
            </div>
          ` : cashFlow.map((cf) => {
            const heightPct = Math.max(22, Math.min(96, Math.round((cf.debit / maxFlow) * 92)));
            const isCur = cf.isCurrent;
            return `
              <div class="chart-bar-wrapper" data-month="${escapeHtml(cf.fullLabel || cf.month)}" data-dr="${formatMoney(cf.debit)}" data-cr="${formatMoney(cf.credit)}">
                <div class="chart-bar ${isCur ? 'current-month' : ''}" style="height: ${heightPct}%;"></div>
                <span class="chart-label">${escapeHtml(cf.month)}</span>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <!-- Detailed Timeline Table for Period -->
      <div class="table-card" style="margin-top: 24px;">
        <div class="table-header-row" style="padding: 16px 20px; border-bottom: 1px solid var(--bd); display: flex; justify-content: space-between; align-items: center;">
          <div style="display: flex; align-items: center; gap: 10px;">
            <span class="table-title">${this.cashFlowPeriod === 'weekly' ? 'Weekly Cash Movement Timeline' : 'Monthly Cash Movement Timeline'}</span>
            <span class="site-chip" style="text-transform: uppercase;">${this.cashFlowPeriod}</span>
          </div>
          <span style="font-size: 12px; color: var(--t2); font-weight: 600;">${cashFlow.length} Periods Recorded</span>
        </div>
        <div class="responsive-table-box">
          <table class="fintech-table" style="width: 100%; table-layout: fixed;">
            <thead>
              <tr>
                <th style="width: 25%; text-align: left; padding: 13px 18px;">${this.cashFlowPeriod === 'weekly' ? 'Week Timeline' : 'Month'}</th>
                <th class="amount-num" style="width: 18%; text-align: right; padding: 13px 18px;">${t('cash.in_received', 'Cash In (Received)')}</th>
                <th class="amount-num" style="width: 18%; text-align: right; padding: 13px 18px;">${t('cash.out_spent', 'Cash Out (Spent)')}</th>
                <th class="amount-num" style="width: 18%; text-align: right; padding: 13px 18px;">${t('dash.net_movement', 'Net Cash Movement')}</th>
                <th style="width: 13%; text-align: center; padding: 13px 18px;">Period Status</th>
                <th class="col-actions" style="width: 8%; text-align: center; padding: 13px 18px;">${t('cash.action', 'Action')}</th>
              </tr>
            </thead>
            <tbody>
              ${paginatedCF.length === 0 ? `
                <tr><td colspan="6" style="text-align: center; color: var(--t2); padding: 36px;">No cash movement recorded yet.</td></tr>
              ` : paginatedCF.map(cf => {
                const net = cf.debit - cf.credit;
                const hasFlow = cf.debit > 0 || cf.credit > 0;
                let statusLabel = 'Balanced';
                let statusBg = 'rgba(100, 116, 139, 0.1)';
                let statusColor = 'var(--t2)';
                let statusBorder = 'rgba(100, 116, 139, 0.2)';

                if (hasFlow) {
                  if (net > 0) {
                    statusLabel = 'Surplus';
                    statusBg = 'rgba(16, 185, 129, 0.12)';
                    statusColor = '#059669';
                    statusBorder = 'rgba(16, 185, 129, 0.3)';
                  } else if (net < 0) {
                    statusLabel = 'Deficit';
                    statusBg = 'rgba(239, 68, 68, 0.12)';
                    statusColor = '#dc2626';
                    statusBorder = 'rgba(239, 68, 68, 0.3)';
                  } else {
                    statusLabel = 'Balanced';
                    statusBg = 'rgba(14, 165, 233, 0.12)';
                    statusColor = '#0284c7';
                    statusBorder = 'rgba(14, 165, 233, 0.3)';
                  }
                } else {
                  statusLabel = 'No Activity';
                }

                return `
                  <tr class="${cf.isCurrent ? 'active-row' : ''}">
                    <td style="text-align: left; padding: 13px 18px;">
                      <strong style="color: var(--tx);">${escapeHtml(cf.fullLabel || cf.month)}</strong>
                      ${cf.isCurrent ? '<span class="badge-active" style="margin-left: 8px; font-size: 10px; padding: 2px 7px;">Current</span>' : ''}
                    </td>
                    <td class="amount-num ${cf.debit > 0 ? 'credit-val' : ''}" style="text-align: right; font-weight: 700; padding: 13px 18px;">
                      ${cf.debit > 0 ? '+' + formatMoney(cf.debit) : formatMoney(0)}
                    </td>
                    <td class="amount-num ${cf.credit > 0 ? 'debit-val' : ''}" style="text-align: right; font-weight: 700; padding: 13px 18px;">
                      ${cf.credit > 0 ? '-' + formatMoney(cf.credit) : formatMoney(0)}
                    </td>
                    <td class="amount-num" style="text-align: right; font-weight: 800; padding: 13px 18px; color: ${net > 0 ? 'var(--up)' : (net < 0 ? 'var(--dn)' : 'var(--t2)')};">
                      ${net > 0 ? '+' : ''}${formatMoney(net)}
                    </td>
                    <td style="text-align: center; padding: 13px 18px;">
                      <span class="badge-active" style="background-color: ${statusBg}; color: ${statusColor}; border: 1px solid ${statusBorder}; padding: 3px 12px; border-radius: 12px; font-size: 11px; font-weight: 700; display: inline-block;">
                        ${statusLabel}
                      </span>
                    </td>
                    <td class="col-actions" style="text-align: center; padding: 13px 18px;">
                      <div class="row-actions" style="justify-content: center;">
                        <button class="btn-tbl-action delete btn-del-cf-period" 
                                data-period-label="${escapeHtml(cf.fullLabel || cf.month)}" 
                                data-tx-ids="${cf.txIds ? cf.txIds.join(',') : ''}" 
                                title="Delete entries for ${escapeHtml(cf.fullLabel || cf.month)}" 
                                aria-label="Delete entries for ${escapeHtml(cf.fullLabel || cf.month)}">
                          ${BIN_ICON_SVG}
                        </button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
            ${cashFlow.length > 0 ? `
            <tfoot>
              <tr style="font-weight: 800; border-top: 2px solid var(--bd); background-color: var(--hov);">
                <td style="text-align: left; padding: 14px 18px;">TOTAL CONSOLIDATED:</td>
                <td class="amount-num credit-val" style="text-align: right; font-size: 13px; padding: 14px 18px;">+${formatMoney(cashFlow.reduce((s, c) => s + c.debit, 0))}</td>
                <td class="amount-num debit-val" style="text-align: right; font-size: 13px; padding: 14px 18px;">-${formatMoney(cashFlow.reduce((s, c) => s + c.credit, 0))}</td>
                <td class="amount-num" style="text-align: right; font-size: 13px; padding: 14px 18px; color: ${(cashFlow.reduce((s, c) => s + (c.debit - c.credit), 0)) >= 0 ? 'var(--up)' : 'var(--dn)'};">
                  ${(cashFlow.reduce((s, c) => s + (c.debit - c.credit), 0)) > 0 ? '+' : ''}${formatMoney(cashFlow.reduce((s, c) => s + (c.debit - c.credit), 0))}
                </td>
                <td style="text-align: center; padding: 14px 18px;">
                  <span style="font-size: 11px; font-weight: 800; color: ${(cashFlow.reduce((s, c) => s + (c.debit - c.credit), 0)) >= 0 ? '#059669' : '#dc2626'};">
                    ${(cashFlow.reduce((s, c) => s + (c.debit - c.credit), 0)) >= 0 ? 'NET SURPLUS' : 'NET DEFICIT'}
                  </span>
                </td>
                <td class="col-actions" style="text-align: center;"></td>
              </tr>
            </tfoot>
            ` : ''}
          </table>
        </div>

        ${this.renderPaginationHTML(this.cashFlowPage, totalCFPages, totalCF, cfStart, this.cashFlowPerPage, 'cf', 'periods')}
      </div>
    `;

    this.mainContainer.appendChild(pageWrapper);

    // Number count-up ticker (800ms)
    this.animateCountUp(pageWrapper.querySelector('.hero-amount'), summary.netProfit, 800);

    // Event Bindings for Monthly / Weekly tabs
    pageWrapper.querySelectorAll('.period-tab-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        this.cashFlowPeriod = e.currentTarget.getAttribute('data-period');
        this.cashFlowPage = 1;
        this.renderCashFlowView();
      });
    });

    // Pagination events
    this.bindPaginationEvents(pageWrapper, 'cf', () => this.cashFlowPage, (p) => { this.cashFlowPage = p; }, totalCFPages, () => this.renderCashFlowView());

    // Cash flow period delete events
    pageWrapper.querySelectorAll('.btn-del-cf-period').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const periodLabel = e.currentTarget.getAttribute('data-period-label') || 'this period';
        const rawIds = e.currentTarget.getAttribute('data-tx-ids') || '';
        const txIds = rawIds ? rawIds.split(',').filter(Boolean) : [];
        if (txIds.length === 0) {
          this.showToast('No entries to delete for this period.');
          return;
        }

        const isUrdu = this.currentLang === 'ur' || getLanguage() === 'ur';
        const msg = isUrdu 
          ? `کیا آپ واقعی ${periodLabel} کی تمام ${txIds.length} انٹریز ڈیلیٹ کرنا چاہتے ہیں؟ یہ تمام انٹریز کیش بک، کھاتوں اور ٹرائل بیلنس سے بھی ہٹ جائیں گی۔`
          : `Are you sure you want to delete all ${txIds.length} entries for ${periodLabel}? This will remove them from Cash Book, Ledger, and update Trial Balance.`;

        if (!window.confirm(msg)) return;

        const row = e.currentTarget.closest('tr');
        if (row) row.classList.add('row-deleting');

        setTimeout(() => {
          txIds.forEach(id => {
            store.deleteTransaction(id);
          });
          const successMsg = isUrdu
            ? `${periodLabel} کی تمام انٹریز ڈیلیٹ کر دی گئیں اور بیلنس ایڈجسٹ ہو گیا۔`
            : `All entries for ${periodLabel} deleted and balances adjusted.`;
          this.showToast(successMsg);
          this.render();
        }, 180);
      });
    });

    // Chart bar tooltips
    const barContainer = pageWrapper.querySelector('#bar-chart-container');
    if (barContainer) {
      barContainer.querySelectorAll('.chart-bar-wrapper').forEach(wrapper => {
        wrapper.addEventListener('mouseenter', () => {
          const m = wrapper.getAttribute('data-month');
          const dr = wrapper.getAttribute('data-dr');
          const cr = wrapper.getAttribute('data-cr');
          
          let tip = wrapper.querySelector('.chart-tooltip');
          if (!tip) {
            tip = document.createElement('div');
            tip.className = 'chart-tooltip';
            tip.innerHTML = `
              <strong>${m}</strong>
              <span class="tt-dr">Inflow (Dr): ${dr}</span>
              <span class="tt-cr">Spent (Cr): ${cr}</span>
            `;
            wrapper.appendChild(tip);
          }
        });

        wrapper.addEventListener('mouseleave', () => {
          const tip = wrapper.querySelector('.chart-tooltip');
          if (tip) tip.remove();
        });
      });
    }
  }

  // =========================================================================
  // 2. CASH BOOK VIEW (Simple Register Matching Client's Paper Cash Book)
  // =========================================================================
  // =========================================================================
  // 2. CASH BOOK VIEW (Simple Register Matching Client's Paper Cash Book)
  // =========================================================================
  renderCashBookView() {
    this.mainContainer.innerHTML = '';
    const isUrdu = this.currentLang === 'ur' || getLanguage() === 'ur';
    const cashBookData = store.getCashBookData(this.currentSite, this.cashbookMonth);
    const todayDate = getPakistanDate();
    const activeMonth = cashBookData.monthYear;

    const monthNum = parseInt(activeMonth.split('-')[1], 10);
    const yearStr = activeMonth.split('-')[0];
    const urduMonthNames = ['جنوری', 'فروری', 'مارچ', 'اپریل', 'مئی', 'جون', 'جولائی', 'اگست', 'ستمبر', 'اکتوبر', 'نومبر', 'دسمبر'];
    const enMonth = new Date(parseInt(yearStr, 10), monthNum - 1, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' });
    const activeMonthLabel = isUrdu ? `${urduMonthNames[monthNum - 1]} ${yearStr}` : enMonth;

    // 1. Gather all dates with transactions
    const availableDates = cashBookData.days.map(d => d.date);

    // Default date to globalWorkingDate if set and in activeMonth, else today if in activeMonth, or latest transaction date, or 1st of the activeMonth
    if (this.globalWorkingDate && this.globalWorkingDate.startsWith(activeMonth)) {
      this.cashbookSelectedDate = this.globalWorkingDate;
    } else if (!this.cashbookSelectedDate || !this.cashbookSelectedDate.startsWith(activeMonth)) {
      if (todayDate.startsWith(activeMonth)) {
        this.cashbookSelectedDate = todayDate;
      } else if (availableDates.length > 0) {
        this.cashbookSelectedDate = availableDates[availableDates.length - 1];
      } else {
        this.cashbookSelectedDate = `${activeMonth}-01`;
      }
    }

    const currentActiveDate = this.cashbookSelectedDate;

    // Generate all calendar dates for the active month (e.g. 1st to 31st)
    const [yStr, mStr] = activeMonth.split('-');
    const daysCountInMonth = new Date(parseInt(yStr, 10), parseInt(mStr, 10), 0).getDate();
    const allDropdownDates = [];
    for (let d = 1; d <= daysCountInMonth; d++) {
      allDropdownDates.push(`${yStr}-${mStr}-${String(d).padStart(2, '0')}`);
    }

    // Determine Prev & Next date pointers (smooth daily step and cross-month transition)
    const curIdx = allDropdownDates.indexOf(currentActiveDate);
    let prevDate = curIdx > 0 ? allDropdownDates[curIdx - 1] : null;
    let nextDate = curIdx >= 0 && curIdx < allDropdownDates.length - 1 ? allDropdownDates[curIdx + 1] : null;

    if (!prevDate) {
      const curD = new Date(currentActiveDate + 'T00:00:00');
      curD.setDate(curD.getDate() - 1);
      const pStr = curD.toISOString().slice(0, 10);
      if (pStr >= '2026-07-01') {
        prevDate = pStr;
      }
    }

    if (!nextDate) {
      const curD = new Date(currentActiveDate + 'T00:00:00');
      curD.setDate(curD.getDate() + 1);
      const nStr = curD.toISOString().slice(0, 10);
      if (nStr <= '2027-06-30') {
        nextDate = nStr;
      }
    }

    // Determine the active day object for single-day mode
    let activeDay = cashBookData.days.find(d => d.date === currentActiveDate);
    if (!activeDay) {
      let openingCash = cashBookData.monthOpeningCash;
      const priorDays = cashBookData.days.filter(d => d.date < currentActiveDate);
      if (priorDays.length > 0) {
        openingCash = priorDays[priorDays.length - 1].closingCash;
      }
      activeDay = {
        date: currentActiveDate,
        openingCash,
        entries: [],
        totalAmad: 0,
        totalKharcha: 0,
        closingCash: openingCash,
        isNegative: openingCash < 0,
        isPlaceholder: true
      };
    }

    // Helper: Render single day table card
    const renderDayCard = (day, dayIndex = 0) => {
      const dObj = new Date(day.date + 'T00:00:00');
      const formattedDayDate = dObj.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
      const isToday = day.date === todayDate;
      const isLatest = day.date === (availableDates.length > 0 ? availableDates[availableDates.length - 1] : todayDate);

      const dayEntries = day.entries;

      return `
        <div class="cb-register-card" style="margin-bottom: 22px;">
          <div class="cb-register-head">
            <div class="cb-day-badge">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="16" y1="2" x2="16" y2="6"></line>
                <line x1="8" y1="2" x2="8" y2="6"></line>
                <line x1="3" y1="10" x2="21" y2="10"></line>
              </svg>
              <span>${formattedDayDate}</span>
              ${isToday ? `<span style="font-size: 11px; background: rgba(5, 158, 222, 0.15); color: var(--ac); padding: 2px 8px; border-radius: 12px; font-weight: 700; margin-left: 6px;">Today</span>` : (isLatest ? `<span style="font-size: 11px; background: rgba(22, 163, 74, 0.12); color: var(--up); padding: 2px 8px; border-radius: 12px; font-weight: 700; margin-left: 6px;">Latest Entry</span>` : '')}
            </div>
            <div style="font-size: 12.5px; color: var(--t2); font-weight: 600;">
              Opening Cash: <strong style="color: var(--tx); font-family: var(--font-mono);">${formatMoney(day.openingCash)}</strong>
            </div>
          </div>

          <div class="responsive-table-box">
            <table class="cb-table">
              <thead>
                <tr>
                  <th style="width: 110px;">${t('cash.date')}</th>
                  <th>${t('cash.particulars')}</th>
                  <th style="width: 180px;">${t('cash.account_head')}</th>
                  <th class="col-amount" style="color: var(--up);">${t('cash.in_received')}</th>
                  <th class="col-amount" style="color: var(--debit);">${t('cash.out_spent')}</th>
                  <th class="col-actions" style="width: 100px; text-align: right;">${t('cash.action')}</th>
                </tr>
              </thead>
              <tbody>
                <!-- 1. Top row of each day: Previous Balance / Opening Cash -->
                <tr class="cb-opening-row">
                  <td style="font-family: var(--font-mono); font-weight: 700;">${day.date}</td>
                  <td>
                    <strong>${t('cash.prev_balance_opening')}</strong>
                  </td>
                  <td><span class="option-chip">${t('cash.cash_in_hand')}</span></td>
                  <td class="col-amount credit-val" style="font-weight: 800;">
                    ${day.openingCash > 0 ? '+' + formatNumberOnly(day.openingCash) : (day.openingCash < 0 ? '-' + formatNumberOnly(Math.abs(day.openingCash)) : '-')}
                  </td>
                  <td class="col-amount" style="color: var(--t2);">-</td>
                  <td class="col-actions" style="text-align: right;">
                    <span style="font-size: 10.5px; color: var(--ac); font-weight: 700; background: rgba(5, 158, 222, 0.1); padding: 2px 6px; border-radius: 4px;">${t('cash.opening')}</span>
                  </td>
                </tr>

                <!-- 2. Transaction rows for this day -->
                ${dayEntries.length === 0 ? `
                  <tr>
                    <td colspan="6" style="text-align: center; padding: 28px; color: var(--t2);">
                      ${t('cash.no_entries_date')}
                    </td>
                  </tr>
                ` : dayEntries.map(e => `
                  <tr class="cb-entry-row ${this.lastAddedEntryId === e.id ? 'row-highlight-new' : ''}" data-entry-id="${e.id}">
                    <td style="font-family: var(--font-mono); color: var(--t2); font-weight: 600;">${e.date}</td>
                    <td>
                      <strong>${escapeHtml(e.particular)}</strong>
                      ${e.isTransfer ? '<span class="badge-transfer" style="margin-left: 6px;">🔄 Transfer</span>' : ''}
                      ${e.ref ? `<span style="font-size: 11px; color: var(--t2); margin-left: 6px;">[${escapeHtml(e.ref)}]</span>` : ''}
                    </td>
                    <td>
                      <span class="option-chip" style="font-size: 11px;">${escapeHtml(e.accountHead)}</span>
                    </td>
                    <td class="col-amount credit-val" style="font-weight: 700; font-family: var(--font-mono);">
                      ${e.isAmad ? (e.amadAmount < 0 ? formatNumberOnly(e.amadAmount) : '+' + formatNumberOnly(e.amadAmount)) : '-'}
                    </td>
                    <td class="col-amount debit-val" style="font-weight: 700; font-family: var(--font-mono);">
                      ${e.isKharcha ? (e.kharchaAmount < 0 ? formatNumberOnly(e.kharchaAmount) : '-' + formatNumberOnly(e.kharchaAmount)) : '-'}
                    </td>
                    <td class="col-actions" style="text-align: right;">
                      <div class="row-actions" style="justify-content: flex-end;">
                        <button class="btn-tbl-action btn-cb-edit" data-id="${e.id}" title="Edit entry">${t('btn.edit')}</button>
                        <button class="btn-tbl-action delete btn-cb-del" data-id="${e.id}" title="Delete entry" aria-label="Delete entry">${BIN_ICON_SVG}</button>
                      </div>
                    </td>
                  </tr>
                `).join('')}

                <!-- 3. Bottom row: Today's Total Inflow & Outflow -->
                <tr class="cb-totals-row">
                  <td>-</td>
                  <td>
                    <strong>${t('cash.day_total')}</strong>
                  </td>
                  <td style="color: var(--t2);">-</td>
                  <td class="col-amount credit-val" style="font-size: 13px; font-weight: 800;">
                    ${day.totalAmad !== 0 ? (day.totalAmad > 0 ? '+' : '') + formatNumberOnly(day.totalAmad) : '-'}
                  </td>
                  <td class="col-amount debit-val" style="font-size: 13px; font-weight: 800;">
                    ${day.totalKharcha !== 0 ? (day.totalKharcha > 0 ? '-' : '') + formatNumberOnly(day.totalKharcha) : '-'}
                  </td>
                  <td class="col-actions"></td>
                </tr>

                <!-- 4. Last row: Cash in Hand (Day-end Balance) -->
                <tr class="cb-closing-row">
                  <td>-</td>
                  <td colspan="2">
                    <div style="display: flex; align-items: center; gap: 8px;">
                      <strong>${t('cash.closing')}</strong>
                      <span style="font-size: 11px; color: var(--t2);">${t('cash.opening_formula')}</span>
                    </div>
                  </td>
                  <td colspan="2" class="col-amount">
                    <span class="cb-closing-badge ${day.isNegative ? 'negative' : ''}">
                      ${t('cash.cash_in_hand')}: ${formatMoney(day.closingCash)}
                    </span>
                  </td>
                  <td class="col-actions"></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      `;
    };

    // Build days HTML
    let daysHtml = '';
    if (this.cashbookViewMode === 'all') {
      const filteredDays = cashBookData.days;

      daysHtml = filteredDays.length === 0
        ? `<div class="cb-register-card" style="padding: 32px; text-align: center; color: var(--t2);">No cash book transactions found for <strong>${enMonth}</strong>.</div>`
        : filteredDays.map((d, idx) => renderDayCard(d, idx)).join('');
    } else {
      daysHtml = renderDayCard(activeDay, allDropdownDates.indexOf(currentActiveDate));
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'page-wrapper';

    wrapper.innerHTML = `
      <!-- Cash Book Page Heading -->
      <div class="overview-header">
        <div class="urdu-header-wrap">
          <div class="urdu-main-title">
            <span>Cash Book</span>
            <span class="urdu-month-badge">${activeMonthLabel}</span>
          </div>
          <div class="urdu-sub-title">
            <span>Cash Book Register &bull; Scope: <strong>${escapeHtml(cashBookData.scopeName)}</strong> &bull; ${isUrdu ? 'مالیاتی سال 2026-2027 (جولائی تا جون)' : 'Pakistani Fiscal Year 2026-2027 (Jul - Jun)'}</span>
          </div>
        </div>
        <div class="overview-actions">
          <button class="btn-share-action" id="btn-share-cashbook" title="Share & Print Cash Book">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="18" cy="5" r="3"></circle>
              <circle cx="6" cy="12" r="3"></circle>
              <circle cx="18" cy="19" r="3"></circle>
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
            </svg>
            <span>Share / Print</span>
          </button>
        </div>
      </div>

      <!-- Month Selector Toolbar -->
      <div class="month-selector-bar">
        <div class="month-nav-group">
          <span style="font-size: 12px; font-weight: 700; color: var(--t2); text-transform: uppercase;">
            ${isUrdu ? 'رجسٹر ماہ (مالی سال 2026-2027):' : 'Register Month (FY 2026-2027):'}
          </span>
          <select id="cb-month-picker" class="month-picker-input">
            ${cashBookData.availableMonths.map(m => {
              const mNum = parseInt(m.split('-')[1], 10);
              const yNum = m.split('-')[0];
              const isCur = m === todayDate.slice(0, 7);
              const enLabel = new Date(parseInt(yNum, 10), mNum - 1, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' });
              const urLabel = `${urduMonthNames[mNum - 1]} ${yNum}`;
              const label = isUrdu ? urLabel : enLabel;
              const tag = isCur ? ` (${isUrdu ? 'موجودہ ماہ' : 'Current'})` : '';
              return `<option value="${m}" ${m === activeMonth ? 'selected' : ''}>${label}${tag}</option>`;
            }).join('')}
          </select>
        </div>
        <div style="font-size: 12.5px; font-weight: 700; color: var(--tx);">
          ${isUrdu ? 'ماہانہ ابتدائی بقایا:' : 'Month Starting Cash:'} <span style="color: var(--ac); font-family: var(--font-mono);">${formatMoney(cashBookData.monthOpeningCash)}</span>
          &bull; ${isUrdu ? 'ماہانہ اختتامی کیش:' : 'Month Closing Cash:'} <span style="color: ${(cashBookData.monthClosingCash ?? cashBookData.currentCashInHand) >= 0 ? 'var(--up)' : '#dc2626'}; font-family: var(--font-mono);">${formatMoney(cashBookData.monthClosingCash ?? cashBookData.currentCashInHand)}</span>
          &bull; ${isUrdu ? 'موجودہ کیش ان ہینڈ:' : 'Current Liquidity:'} <span style="color: ${cashBookData.currentCashInHand >= 0 ? 'var(--up)' : '#dc2626'}; font-family: var(--font-mono);">${formatMoney(cashBookData.currentCashInHand)}</span>
        </div>
      </div>

      <!-- Negative Cash Warning Banner -->
      ${cashBookData.hasNegativeBalance ? `
        <div class="cash-negative-warn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
            <line x1="12" y1="9" x2="12" y2="13"></line>
            <line x1="12" y1="17" x2="12.01" y2="17"></line>
          </svg>
          <div>
            <strong>Warning: Negative Cash in Hand Detected</strong>
            <p style="margin: 2px 0 0; font-size: 12px; font-weight: 500;">
              Cash in Hand has dropped below zero. Cash Book allows saving entries per client workflow, but please replenish funds from Head Office.
            </p>
          </div>
        </div>
      ` : ''}

      <!-- DATE NAVIGATION BAR (Positioned directly above the Day Table) -->
      <div class="cb-date-navbar">
        <div class="cb-date-nav-left">
          <!-- Previous Day Button -->
          <button class="btn btn-outline btn-cb-nav" id="btn-cb-prev-day" ${prevDate ? '' : 'disabled'} title="View previous day">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
            <span>${t('cash.prev_day')}</span>
          </button>

          <!-- Date Dropdown & Calendar Picker -->
          <div class="cb-date-picker-wrap">
            <span class="cb-date-icon">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="16" y1="2" x2="16" y2="6"></line>
                <line x1="8" y1="2" x2="8" y2="6"></line>
                <line x1="3" y1="10" x2="21" y2="10"></line>
              </svg>
            </span>
            <select id="cb-day-dropdown" class="cb-day-select" title="Select day register">
              ${allDropdownDates.map(d => {
                const dObj = new Date(d + 'T00:00:00');
                const formatted = dObj.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });
                const isToday = d === todayDate;
                const dayEntryCount = cashBookData.days.find(x => x.date === d)?.entries.length || 0;
                let tag = '';
                if (isToday) tag = ` (${t('cash.today')})`;
                else if (dayEntryCount > 0) tag = ` (${dayEntryCount} ${isUrdu ? 'اندراج' : 'entries'})`;
                return `<option value="${d}" ${d === currentActiveDate ? 'selected' : ''}>${formatted}${tag}</option>`;
              }).join('')}
            </select>
            <input type="date" id="cb-direct-datepicker" class="cb-hidden-datepicker" value="${currentActiveDate}" title="Pick any date from calendar" />
          </div>

          <!-- Next Day Button -->
          <button class="btn btn-outline btn-cb-nav" id="btn-cb-next-day" ${nextDate ? '' : 'disabled'} title="View next day">
            <span>${t('cash.next_day')}</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </button>

          <!-- Today Button -->
          <button class="btn ${currentActiveDate === todayDate ? 'btn-primary' : 'btn-outline'} btn-cb-nav" id="btn-cb-today" title="Jump to today">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M8 2v4"></path>
              <path d="M16 2v4"></path>
              <rect width="18" height="18" x="3" y="4" rx="2"></rect>
              <path d="M3 10h18"></path>
              <path d="m9 16 2 2 4-4"></path>
            </svg>
            <span>${t('cash.today')}</span>
          </button>
        </div>

        <!-- View Mode Toggle: Daily Sheet vs Full Month -->
        <div class="cb-date-nav-right">
          <div class="cb-viewmode-toggle">
            <button type="button" class="btn-view-toggle ${this.cashbookViewMode === 'single' ? 'active' : ''}" id="btn-cb-mode-single" title="Show single day sheet">
              Daily Sheet
            </button>
            <button type="button" class="btn-view-toggle ${this.cashbookViewMode === 'all' ? 'active' : ''}" id="btn-cb-mode-all" title="Show all days stacked">
              Full Month
            </button>
          </div>
        </div>
      </div>

      <!-- Main Register Days (The Table) -->
      ${daysHtml}
    `;

    this.mainContainer.appendChild(wrapper);

    // Event Bindings
    wrapper.querySelector('#cb-month-picker')?.addEventListener('change', (e) => {
      this.cashbookMonth = e.target.value;
      this.cashbookSelectedDate = null;
      this.renderCashBookView();
    });

    // Date Navigation Events
    wrapper.querySelector('#btn-cb-prev-day')?.addEventListener('click', () => {
      if (prevDate) {
        this.cashbookSelectedDate = prevDate;
        const pMonth = prevDate.slice(0, 7);
        if (this.cashbookMonth !== pMonth) {
          this.cashbookMonth = pMonth;
        }
        this.renderCashBookView();
      }
    });

    wrapper.querySelector('#btn-cb-next-day')?.addEventListener('click', () => {
      if (nextDate) {
        this.cashbookSelectedDate = nextDate;
        const nMonth = nextDate.slice(0, 7);
        if (this.cashbookMonth !== nMonth) {
          this.cashbookMonth = nMonth;
        }
        this.renderCashBookView();
      }
    });

    wrapper.querySelector('#btn-cb-today')?.addEventListener('click', () => {
      this.cashbookSelectedDate = todayDate;
      const tMonth = todayDate.slice(0, 7);
      if (this.cashbookMonth !== tMonth) {
        this.cashbookMonth = tMonth;
      }
      this.renderCashBookView();
    });

    wrapper.querySelector('#cb-day-dropdown')?.addEventListener('change', (e) => {
      this.cashbookSelectedDate = e.target.value;
      this.renderCashBookView();
    });

    wrapper.querySelector('#cb-direct-datepicker')?.addEventListener('change', (e) => {
      const selected = e.target.value;
      if (selected) {
        this.cashbookSelectedDate = selected;
        const selMonth = selected.slice(0, 7);
        if (this.cashbookMonth !== selMonth) {
          this.cashbookMonth = selMonth;
        }
        this.renderCashBookView();
      }
    });

    // View Mode Toggle Events
    wrapper.querySelector('#btn-cb-mode-single')?.addEventListener('click', () => {
      this.cashbookViewMode = 'single';
      this.renderCashBookView();
    });

    wrapper.querySelector('#btn-cb-mode-all')?.addEventListener('click', () => {
      this.cashbookViewMode = 'all';
      this.renderCashBookView();
    });

    wrapper.querySelector('#btn-share-cashbook')?.addEventListener('click', () => {
      this.openShareModal('cashbook');
    });

    // Row Actions: Edit & Delete
    wrapper.querySelectorAll('.btn-cb-edit').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        this.openEditEntryModal(id);
      });
    });

    wrapper.querySelectorAll('.btn-cb-del').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        const row = e.currentTarget.closest('tr');
        if (row) {
          row.classList.add('row-deleting');
          setTimeout(() => {
            store.deleteTransaction(id);
            this.showToast('Entry deleted and balances recalculated');
            this.renderCashBookView();
          }, 180);
        } else {
          store.deleteTransaction(id);
          this.showToast('Entry deleted and balances recalculated');
          this.renderCashBookView();
        }
      });
    });
  }

  // =========================================================================
  // WORKER PAYMENTS VIEW (Section 5: Daily Wage Register & History)
  // =========================================================================
  renderWorkersView() {
    this.mainContainer.innerHTML = '';
    const summary = store.getFinancialSummary(this.currentSite);
    const sites = store.getSites();
    const allWorkers = store.getWorkers('all');
    const siteWorkers = store.getWorkers(this.currentSite);
    const activeWorkers = (this.currentSite && this.currentSite !== 'all' && this.currentSite !== 'main')
      ? siteWorkers
      : allWorkers;

    if (!this.workersSubTab) this.workersSubTab = 'history';

    // Get all worker payment transactions (type: expense, accountHead: Worker)
    let workerTxs = store.getTransactions({
      siteId: this.currentSite,
      accountHead: 'Worker'
    });

    if (this.selectedWorkerId) {
      workerTxs = workerTxs.filter(t => t.workerId === this.selectedWorkerId);
    }

    if (this.workerFilterMonth) {
      workerTxs = workerTxs.filter(t => t.date && t.date.startsWith(this.workerFilterMonth));
    }

    // Available months for filtering
    const monthSet = new Set();
    const todayMonth = getPakistanMonth();
    monthSet.add(todayMonth);
    store.getTransactions({ siteId: this.currentSite, accountHead: 'Worker' }).forEach(t => {
      if (t.date && t.date.length >= 7) monthSet.add(t.date.slice(0, 7));
    });
    const availableMonths = Array.from(monthSet).sort().reverse();

    // Stats
    const totalWorkersCount = activeWorkers.length;
    const totalWageAmount = workerTxs.reduce((sum, t) => sum + t.amount, 0);
    const totalVouchersCount = workerTxs.length;
    const avgWage = totalVouchersCount > 0 ? Math.round(totalWageAmount / totalVouchersCount) : 0;

    // Pagination for payment history
    if (!this.workerHistoryPage) this.workerHistoryPage = 1;
    if (!this.workerHistoryPerPage) this.workerHistoryPerPage = 10;
    const totalPages = Math.max(1, Math.ceil(workerTxs.length / this.workerHistoryPerPage));
    if (this.workerHistoryPage > totalPages) this.workerHistoryPage = totalPages;
    if (this.workerHistoryPage < 1) this.workerHistoryPage = 1;
    const startIndex = (this.workerHistoryPage - 1) * this.workerHistoryPerPage;
    const paginatedTxs = workerTxs.slice(startIndex, startIndex + this.workerHistoryPerPage);

    const defaultPaymentSite = (this.currentSite && this.currentSite !== 'all' && this.currentSite !== 'main')
      ? this.currentSite
      : (sites[0] ? sites[0].id : 'site-a');

    const todayDate = getPakistanDate();

    const wrapper = document.createElement('div');
    wrapper.className = 'page-wrapper';

    wrapper.innerHTML = `
      <div class="overview-header">
        <div class="urdu-header-wrap">
          <div class="urdu-main-title">
            <span>${t('wrk.title', 'Worker Payments')}</span>
            <span class="urdu-month-badge">Wages &amp; Labor Records</span>
          </div>
          <div class="urdu-sub-title">
            <span>Scope: <strong>${escapeHtml(summary.scopeName)}</strong> &bull; Records automatically post as Site Expense &bull; Appears in Cash Book, Ledger &amp; Trial Balance</span>
          </div>
        </div>
        <div class="overview-actions">
          <button class="btn btn-orange-hero" id="btn-add-worker-record">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <line x1="19" y1="8" x2="19" y2="14"></line>
              <line x1="22" y1="11" x2="16" y2="11"></line>
            </svg>
            <span>${t('wrk.add_worker', '+ Add Worker Record')}</span>
          </button>
          <button class="btn-share-action" id="btn-share-workers" title="Share Worker Payments">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="18" cy="5" r="3"></circle>
              <circle cx="6" cy="12" r="3"></circle>
              <circle cx="18" cy="19" r="3"></circle>
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
            </svg>
            <span>${t('btn.share', 'Share')}</span>
          </button>
        </div>
      </div>

      <!-- Summary Stats Cards -->
      <div class="worker-stat-grid">
        <div class="worker-stat-card">
          <span style="font-size: 11.5px; font-weight: 700; color: var(--t2); text-transform: uppercase;">${t('wrk.active_workers', 'Active Workers')}</span>
          <span style="font-size: 22px; font-weight: 800; color: var(--tx);">${totalWorkersCount}</span>
          <small style="color: var(--t2); font-size: 11px;">Registered site workforce</small>
        </div>
        <div class="worker-stat-card">
          <span style="font-size: 11.5px; font-weight: 700; color: var(--t2); text-transform: uppercase;">${t('wrk.total_wages', 'Total Wages Paid')}</span>
          <span style="font-size: 22px; font-weight: 800; color: var(--debit); font-family: var(--font-mono);">${formatMoney(totalWageAmount)}</span>
          <small style="color: var(--t2); font-size: 11px;">Posted as Site Expense</small>
        </div>
        <div class="worker-stat-card">
          <span style="font-size: 11.5px; font-weight: 700; color: var(--t2); text-transform: uppercase;">${t('wrk.vouchers', 'Payment Vouchers')}</span>
          <span style="font-size: 22px; font-weight: 800; color: var(--tx);">${totalVouchersCount}</span>
          <small style="color: var(--t2); font-size: 11px;">Daily wage entries recorded</small>
        </div>
        <div class="worker-stat-card">
          <span style="font-size: 11.5px; font-weight: 700; color: var(--t2); text-transform: uppercase;">${t('wrk.avg_wage', 'Average Payment')}</span>
          <span style="font-size: 22px; font-weight: 800; color: var(--ac); font-family: var(--font-mono);">${formatMoney(avgWage)}</span>
          <small style="color: var(--t2); font-size: 11px;">Average daily wage</small>
        </div>
      </div>

      <!-- Quick Daily Worker Payment Form (Never enter twice rule!) -->
      <div class="cb-quick-entry-card" style="margin-bottom: 22px;">
        <div class="cb-quick-title">
          <span>${t('wrk.quick_title', '+ Record Daily Worker Payment')}</span>
          <span style="font-size: 11.5px; font-weight: 500; color: var(--t2);">Enter once &bull; Automatically updates Site Cash Book, Ledger, Accounts &amp; Cash in Hand</span>
        </div>
        <form id="worker-quick-payment-form" class="cb-quick-form" style="grid-template-columns: 130px 170px 150px 130px 1.2fr 110px;">
          <div>
            <label style="font-size: 11px; color: var(--t2); display: block; margin-bottom: 3px; font-weight: 600;">${t('cash.date', 'Date')}</label>
            <input type="date" id="wp-date" class="cb-input-date" value="${todayDate}" required />
          </div>
          <div>
            <label style="font-size: 11px; color: var(--t2); display: block; margin-bottom: 3px; font-weight: 600;">${t('wrk.worker_name', 'Worker Name')}</label>
            <select id="wp-worker" class="cb-input-select" required>
              <option value="">Select Worker...</option>
              ${activeWorkers.map(w => {
                const ws = store.getSiteById(w.siteId);
                return `<option value="${w.id}" data-site="${w.siteId || ''}">${escapeHtml(w.name)} (${w.role || 'Worker'}${ws ? ' - ' + ws.code : ''})</option>`;
              }).join('')}
            </select>
          </div>
          <div>
            <label style="font-size: 11px; color: var(--t2); display: block; margin-bottom: 3px; font-weight: 600;">${t('wrk.site', 'Construction Site')}</label>
            <select id="wp-site" class="cb-input-select" required>
              ${sites.map(s => `
                <option value="${s.id}" ${s.id === defaultPaymentSite ? 'selected' : ''}>${escapeHtml(s.name)}</option>
              `).join('')}
            </select>
          </div>
          <div>
            <label style="font-size: 11px; color: var(--t2); display: block; margin-bottom: 3px; font-weight: 600;">${t('cash.amount', 'Amount')} (PKR)</label>
            <input type="number" id="wp-amount" class="cb-input-num" placeholder="0" step="any" required />
          </div>
          <div>
            <label style="font-size: 11px; color: var(--t2); display: block; margin-bottom: 3px; font-weight: 600;">Work Details / Note (Optional)</label>
            <input type="text" id="wp-note" class="cb-input-desc" placeholder="e.g. Masonry daily wage, Overtime steel fixing" />
          </div>
          <div style="align-self: flex-end;">
            <button type="submit" class="btn-save-entry" style="width: 100%; height: 38px;">Save</button>
          </div>
        </form>
      </div>

      <!-- Dynamic Sub-Tabs & Table Section (Updates in-place without page refresh) -->
      <div id="workers-dynamic-section">
        ${this.renderWorkersDynamicHTML(activeWorkers, workerTxs, availableMonths, paginatedTxs, totalWageAmount, totalPages, startIndex)}
      </div>
    `;

    this.mainContainer.appendChild(wrapper);

    // Bindings for static top section
    wrapper.querySelector('#worker-quick-payment-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const date = wrapper.querySelector('#wp-date').value;
      const workerId = wrapper.querySelector('#wp-worker').value;
      const siteId = wrapper.querySelector('#wp-site').value;
      const amount = parseFloat(wrapper.querySelector('#wp-amount').value);
      const note = wrapper.querySelector('#wp-note').value.trim();

      if (!date || !workerId || !siteId || isNaN(amount) || amount === 0) {
        alert('Please fill in Date, Worker, Site, and Amount.');
        return;
      }

      store.addWorkerPayment({ date, workerId, siteId, amount, note });
      this.showToast('Worker payment saved! Posted to Site Cash Book and Worker Expense.');
      this.renderWorkersView();
    });

    wrapper.querySelector('#wp-worker')?.addEventListener('change', (e) => {
      const opt = e.target.selectedOptions[0];
      const sId = opt?.getAttribute('data-site');
      if (sId) {
        const siteSelect = wrapper.querySelector('#wp-site');
        if (siteSelect) siteSelect.value = sId;
      }
    });

    wrapper.querySelector('#btn-add-worker-record')?.addEventListener('click', () => this.openWorkerModal('add'));

    wrapper.querySelector('#btn-share-workers')?.addEventListener('click', () => {
      this.openShareModal('workers');
    });

    this.bindWorkersDynamicEvents(wrapper, totalPages);
  }

  renderWorkersDynamicHTML(activeWorkers, workerTxs, availableMonths, paginatedTxs, totalWageAmount, totalPages, startIndex) {
    return `
      <!-- Sub-Tabs: Payment History vs Worker Directory -->
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; flex-wrap: wrap; gap: 10px;">
        <div class="filter-pills-group">
          <button class="filter-pill ${this.workersSubTab === 'history' ? 'active' : ''}" id="tab-btn-wrk-history">
            Payment History (${workerTxs.length})
          </button>
          <button class="filter-pill ${this.workersSubTab === 'directory' ? 'active' : ''}" id="tab-btn-wrk-directory">
            Workers Directory (${activeWorkers.length})
          </button>
        </div>

        ${this.workersSubTab === 'history' ? `
          <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <!-- Worker Filter -->
            <select id="filter-wrk-select" class="month-picker-input">
              <option value="">All Workers</option>
              ${activeWorkers.map(w => `
                <option value="${w.id}" ${this.selectedWorkerId === w.id ? 'selected' : ''}>${escapeHtml(w.name)}</option>
              `).join('')}
            </select>

            <!-- Month Filter -->
            <select id="filter-wrk-month" class="month-picker-input">
              <option value="">All Months</option>
              ${availableMonths.map(m => `
                <option value="${m}" ${this.workerFilterMonth === m ? 'selected' : ''}>${m}</option>
              `).join('')}
            </select>
          </div>
        ` : ''}
      </div>

      <!-- Content Area -->
      ${this.workersSubTab === 'history' ? `
        <div class="table-card">
          <div class="table-header-row" style="padding: 12px 18px; border-bottom: 1px solid var(--bd); display: flex; justify-content: space-between; align-items: center;">
            <div style="display: flex; align-items: center; gap: 10px;">
              <span class="table-title">Worker Payment History</span>
              <span class="site-chip">${workerTxs.length} Records</span>
            </div>
            <span style="font-size: 12px; color: var(--t2); font-weight: 600;">10 per page</span>
          </div>

          <div class="responsive-table-box">
            <table class="fintech-table table-workers">
              <thead>
                <tr>
                  <th style="width: 110px;">Date</th>
                  <th style="width: 170px;">Worker Name</th>
                  <th style="width: 150px;">Site</th>
                  <th>Work Particulars / Note</th>
                  <th style="width: 110px;">Voucher Ref</th>
                  <th class="amount-num" style="width: 140px; color: var(--debit);">Amount</th>
                  <th class="col-actions" style="width: 110px; text-align: right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${paginatedTxs.length === 0 ? `
                  <tr><td colspan="7" style="text-align: center; color: var(--t2); padding: 36px;">No worker payment entries found for the selected filter.</td></tr>
                ` : paginatedTxs.map(t => {
                  const s = store.getSiteById(t.siteId);
                  return `
                    <tr>
                      <td style="font-family: var(--font-mono); font-weight: 600;">${t.date}</td>
                      <td>
                        <strong>${escapeHtml(t.workerName || 'Worker')}</strong>
                      </td>
                      <td>
                        <span class="option-chip">${escapeHtml(s ? s.code : (t.siteId ? t.siteId.toUpperCase() : 'SITE'))}</span>
                      </td>
                      <td>${escapeHtml(t.particular || '-')}</td>
                      <td style="font-family: var(--font-mono); font-size: 11.5px; color: var(--t2);">${escapeHtml(t.ref || '-')}</td>
                      <td class="amount-num debit-val" style="font-weight: 700; font-family: var(--font-mono); font-size: 13px;">
                        -${formatNumberOnly(t.amount)}
                      </td>
                      <td class="col-actions" style="text-align: right;">
                        <div class="row-actions" style="justify-content: flex-end;">
                          <button class="btn-tbl-action btn-edit-wp" data-id="${t.id}" title="Edit wage payment">Edit</button>
                          <button class="btn-tbl-action delete btn-del-wp" data-id="${t.id}" title="Delete wage payment" aria-label="Delete wage payment">${BIN_ICON_SVG}</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
              <tfoot>
                <tr style="font-weight: 800; border-top: 2px solid var(--bd); background-color: var(--sf2);">
                  <td colspan="5" style="text-align: right; padding-right: 18px;">TOTAL WAGES PAID:</td>
                  <td class="amount-num debit-val" style="font-size: 14px;">-${formatNumberOnly(totalWageAmount)}</td>
                  <td class="col-actions"></td>
                </tr>
              </tfoot>
            </table>
          </div>

          ${this.renderPaginationHTML(this.workerHistoryPage, totalPages, workerTxs.length, startIndex, this.workerHistoryPerPage, 'wrk', 'payments')}
        </div>
      ` : `
        <!-- Worker Directory Table -->
        <div class="table-card">
          <div class="table-header-row" style="padding: 12px 18px; border-bottom: 1px solid var(--bd); display: flex; justify-content: space-between; align-items: center;">
            <div style="display: flex; align-items: center; gap: 10px;">
              <span class="table-title">Workers Directory</span>
              <span class="site-chip">${activeWorkers.length} Registered</span>
            </div>
            <button class="btn btn-sm btn-orange-hero" id="btn-add-worker-inline">+ Add Worker</button>
          </div>

          <div class="responsive-table-box">
            <table class="fintech-table">
              <thead>
                <tr>
                  <th style="width: 200px;">Worker Name</th>
                  <th style="width: 160px;">Assigned Site</th>
                  <th style="width: 170px;">Skill / Trade</th>
                  <th style="width: 140px;">Phone Number</th>
                  <th class="amount-num" style="width: 150px;">Total Wages Paid</th>
                  <th class="col-actions" style="width: 160px; text-align: right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${activeWorkers.length === 0 ? `
                  <tr><td colspan="6" style="text-align: center; color: var(--t2); padding: 36px;">No workers registered for this site. Click "+ Add Worker" above.</td></tr>
                ` : activeWorkers.map(w => {
                  const s = store.getSiteById(w.siteId);
                  const wTotal = store.getWorkerPayments(w.id).reduce((sum, t) => sum + t.amount, 0);
                  return `
                    <tr>
                      <td>
                        <strong>${escapeHtml(w.name)}</strong>
                      </td>
                      <td>
                        <span class="option-chip">${escapeHtml(s ? s.name : 'Unassigned')}</span>
                      </td>
                      <td>
                        <span style="font-size: 12px; color: var(--tx);">${escapeHtml(w.role || 'Worker')}</span>
                      </td>
                      <td style="font-family: var(--font-mono); font-size: 12px; color: var(--t2);">${escapeHtml(w.phone || '-')}</td>
                      <td class="amount-num debit-val" style="font-weight: 700; font-family: var(--font-mono);">
                        ${formatNumberOnly(wTotal)}
                      </td>
                      <td class="col-actions" style="text-align: right;">
                        <div class="row-actions" style="justify-content: flex-end;">
                          <button class="btn-tbl-action btn-pay-worker-now" data-id="${w.id}" data-site="${w.siteId || ''}" title="Pay Wage">Pay</button>
                          <button class="btn-tbl-action btn-edit-worker-row" data-id="${w.id}" title="Edit Worker">Edit</button>
                          <button class="btn-tbl-action delete btn-del-worker-row" data-id="${w.id}" data-name="${escapeHtml(w.name)}" title="Delete Worker" aria-label="Delete Worker">${BIN_ICON_SVG}</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `}
    `;
  }

  updateWorkersDynamicSection(root = document) {
    const section = root.querySelector('#workers-dynamic-section') || document.getElementById('workers-dynamic-section');
    if (!section) return;

    const activeWorkers = store.getWorkers(this.currentSite);
    let workerTxs = store.getTransactions({
      siteId: this.currentSite,
      accountHead: 'Worker'
    });

    if (this.selectedWorkerId) {
      workerTxs = workerTxs.filter(t => t.workerId === this.selectedWorkerId);
    }

    if (this.workerFilterMonth) {
      workerTxs = workerTxs.filter(t => t.date && t.date.startsWith(this.workerFilterMonth));
    }

    const monthSet = new Set();
    monthSet.add(getPakistanMonth());
    store.getTransactions({ siteId: this.currentSite, accountHead: 'Worker' }).forEach(t => {
      if (t.date && t.date.length >= 7) monthSet.add(t.date.slice(0, 7));
    });
    const availableMonths = Array.from(monthSet).sort().reverse();

    const totalWageAmount = workerTxs.reduce((sum, t) => sum + t.amount, 0);
    const totalPages = Math.max(1, Math.ceil(workerTxs.length / this.workerHistoryPerPage));
    if (this.workerHistoryPage > totalPages) this.workerHistoryPage = totalPages;
    if (this.workerHistoryPage < 1) this.workerHistoryPage = 1;
    const startIndex = (this.workerHistoryPage - 1) * this.workerHistoryPerPage;
    const paginatedTxs = workerTxs.slice(startIndex, startIndex + this.workerHistoryPerPage);

    section.innerHTML = this.renderWorkersDynamicHTML(
      activeWorkers,
      workerTxs,
      availableMonths,
      paginatedTxs,
      totalWageAmount,
      totalPages,
      startIndex
    );

    this.bindWorkersDynamicEvents(section, totalPages);
  }

  bindWorkersDynamicEvents(container, totalPages) {
    container.querySelector('#tab-btn-wrk-history')?.addEventListener('click', () => {
      if (this.workersSubTab === 'history') return;
      this.workersSubTab = 'history';
      this.updateWorkersDynamicSection();
    });

    container.querySelector('#tab-btn-wrk-directory')?.addEventListener('click', () => {
      if (this.workersSubTab === 'directory') return;
      this.workersSubTab = 'directory';
      this.updateWorkersDynamicSection();
    });

    container.querySelector('#filter-wrk-select')?.addEventListener('change', (e) => {
      this.selectedWorkerId = e.target.value || null;
      this.workerHistoryPage = 1;
      this.updateWorkersDynamicSection();
    });

    container.querySelector('#filter-wrk-month')?.addEventListener('change', (e) => {
      this.workerFilterMonth = e.target.value || '';
      this.workerHistoryPage = 1;
      this.updateWorkersDynamicSection();
    });

    this.bindPaginationEvents(
      container,
      'wrk',
      () => this.workerHistoryPage,
      (p) => { this.workerHistoryPage = p; },
      totalPages,
      () => this.updateWorkersDynamicSection()
    );

    container.querySelectorAll('.btn-edit-wp').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        this.openEditWorkerPaymentModal(id);
      });
    });

    container.querySelectorAll('.btn-del-wp').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        store.deleteTransaction(id);
        this.showToast('Payment deleted and balances recalculated');
        this.renderWorkersView();
      });
    });

    container.querySelector('#btn-add-worker-inline')?.addEventListener('click', () => this.openWorkerModal('add'));

    container.querySelectorAll('.btn-edit-worker-row').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        this.openWorkerModal('edit', id);
      });
    });

    container.querySelectorAll('.btn-del-worker-row').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        const name = e.currentTarget.getAttribute('data-name');
        store.deleteWorker(id);
        this.showToast(`Worker "${name}" deleted`);
        this.renderWorkersView();
      });
    });

    container.querySelectorAll('.btn-pay-worker-now').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        const siteId = e.currentTarget.getAttribute('data-site');
        this.workersSubTab = 'history';
        this.updateWorkersDynamicSection();
        const workerSelect = document.getElementById('wp-worker');
        if (workerSelect) {
          workerSelect.value = id;
          const siteSelect = document.getElementById('wp-site');
          if (siteSelect && siteId) siteSelect.value = siteId;
          const amtInput = document.getElementById('wp-amount');
          if (amtInput) amtInput.focus();
        }
      });
    });
  }

  // =========================================================================
  // 3. MAIN LEDGER VIEW (Account-Wise Transaction Record per Section 6)
  // =========================================================================
  renderLedgerView() {
    this.mainContainer.innerHTML = '';
    const summary = store.getFinancialSummary(this.currentSite);
    const accounts = store.getLedgerAccounts(this.currentSite);

    if ((!this.selectedLedgerAccountId || !accounts.some(a => a.id === this.selectedLedgerAccountId)) && accounts.length > 0) {
      this.selectedLedgerAccountId = accounts[0].id;
    }

    const ledgerData = store.getLedgerData(this.selectedLedgerAccountId, this.currentSite);
    const allRows = ledgerData ? ledgerData.rows : [];
    const filteredRows = allRows;
    const totalLedger = filteredRows.length;
    const totalLedgerPages = Math.ceil(totalLedger / this.ledgerPerPage) || 1;
    if (this.ledgerPage > totalLedgerPages) this.ledgerPage = totalLedgerPages;
    if (this.ledgerPage < 1) this.ledgerPage = 1;
    const ledgerStart = (this.ledgerPage - 1) * this.ledgerPerPage;
    const paginatedLedger = filteredRows.slice(ledgerStart, ledgerStart + this.ledgerPerPage);

    const wrapper = document.createElement('div');
    wrapper.className = 'page-wrapper';

    wrapper.innerHTML = `
      <div class="overview-header">
        <div class="overview-title">
          <h1>${t('ledg.title', 'General Ledger')}</h1>
          <p>Account-wise transaction record &bull; Individual head statements and balances</p>
        </div>
        <div class="overview-actions">
          <div class="site-scope-chip">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            <span>${summary.scopeName}</span>
          </div>
          <button class="btn-share-action" id="btn-share-ledger" title="Share General Ledger (${summary.scopeName})">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="18" cy="5" r="3"></circle>
              <circle cx="6" cy="12" r="3"></circle>
              <circle cx="18" cy="19" r="3"></circle>
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
            </svg>
            <span>${t('btn.share', 'Share')}</span>
          </button>
        </div>
      </div>

      <!-- Top Account Selector & Actions Bar -->
      <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 18px; flex-wrap: wrap;">
        <div style="display: flex; align-items: center; gap: 10px;">
          <label style="font-size: 13px; font-weight: 700; color: var(--tx);">Select Account Head:</label>
          <select id="ledger-account-select" class="cb-input-select" style="min-width: 280px; font-weight: 700;">
            ${accounts.map(a => `<option value="${a.id}" ${this.selectedLedgerAccountId === a.id ? 'selected' : ''}>${escapeHtml(a.name)} (${a.category})</option>`).join('')}
          </select>
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          <button class="btn btn-primary" id="btn-add-entry-ledger" style="font-weight: 700;">+ Record Entry for this Head</button>
          <button class="btn btn-outline" id="btn-print-ledger">${t('ledg.print', 'Print Statement')}</button>
          <button class="btn btn-orange-hero" id="btn-add-account-ledger">${t('acc.new_head', '+ New Account Head')}</button>
        </div>
      </div>

      <div id="ledger-dynamic-section">
        ${this.renderLedgerDynamicHTML(ledgerData, paginatedLedger, totalLedger, totalLedgerPages, ledgerStart)}
      </div>
    `;

    this.mainContainer.appendChild(wrapper);

    // Event Bindings
    wrapper.querySelector('#btn-share-ledger')?.addEventListener('click', () => {
      this.openShareModal('ledger');
    });

    wrapper.querySelector('#btn-add-entry-ledger')?.addEventListener('click', () => {
      this.openNewEntryModal(this.selectedLedgerAccountId);
    });

    wrapper.querySelector('#ledger-account-select')?.addEventListener('change', (e) => {
      this.selectedLedgerAccountId = e.target.value;
      this.ledgerPage = 1;
      this.updateLedgerDynamicSection(wrapper);
    });

    this.bindPaginationEvents(wrapper, 'ledger', () => this.ledgerPage, (p) => { this.ledgerPage = p; }, totalLedgerPages, () => this.updateLedgerDynamicSection(wrapper));
    this.bindLedgerRowEvents(wrapper, wrapper);

    wrapper.querySelector('#btn-print-ledger')?.addEventListener('click', () => {
      window.print();
    });

    wrapper.querySelector('#btn-add-account-ledger')?.addEventListener('click', () => {
      this.openNewAccountModal();
    });
  }

  renderLedgerDynamicHTML(ledgerData, paginatedLedger, totalLedger, totalLedgerPages, ledgerStart) {
    if (!ledgerData) {
      return `<div class="card" style="padding: 32px; text-align: center; color: var(--t2);">No account selected.</div>`;
    }

    const isUrdu = this.currentLang === 'ur' || getLanguage() === 'ur';
    const isBankOrCash = ledgerData.isBankOrCash;
    const isCreditNature = !ledgerData.isDebitNature;

    let drHeader = isUrdu ? 'ڈیبٹ (Dr)' : 'Debit (Dr)';
    let crHeader = isUrdu ? 'کریڈٹ (Cr)' : 'Credit (Cr)';
    let drStatLabel = isUrdu ? 'کل ڈیبٹ (Dr)' : 'Total Debit (Dr)';
    let crStatLabel = isUrdu ? 'کل کریڈٹ (Cr)' : 'Total Credit (Cr)';

    if (isBankOrCash) {
      drHeader = isUrdu ? 'جمع / ان فلو (Dr)' : 'Deposit / Inflow (Dr)';
      crHeader = isUrdu ? 'نکلوائی / آؤٹ فلو (Cr)' : 'Withdrawal / Outflow (Cr)';
      drStatLabel = isUrdu ? 'کل جمع شدہ (ڈیبٹ)' : 'Total Inflow / Deposit (Dr)';
      crStatLabel = isUrdu ? 'کل نکلوائی گئی (کریڈٹ)' : 'Total Outflow / Withdrawal (Cr)';
    } else if (isCreditNature || ledgerData.isFundTracker) {
      drHeader = isUrdu ? 'خرچہ / ادائیگی (Dr)' : 'Spent / Debit (Dr)';
      crHeader = isUrdu ? 'وصولی / کریڈٹ (Cr)' : 'Receipt / Credit (Cr)';
      drStatLabel = isUrdu ? 'کل خرچہ (ڈیبٹ)' : 'Total Spent / Debit (Dr)';
      crStatLabel = isUrdu ? 'کل وصولی (کریڈٹ)' : 'Total Received / Credit (Cr)';
    } else {
      drHeader = isUrdu ? 'خرچہ / ڈیبٹ (Dr)' : 'Expense / Debit (Dr)';
      crHeader = isUrdu ? 'کریڈٹ ایڈجسٹمنٹ (Cr)' : 'Adjustment / Credit (Cr)';
      drStatLabel = isUrdu ? 'کل خرچہ (ڈیبٹ)' : 'Total Spent / Debit (Dr)';
      crStatLabel = isUrdu ? 'کل کریڈٹ (کریڈٹ)' : 'Total Credit / Adjust (Cr)';
    }

    return `
      <!-- Account Details Header Card (Section 6) -->
      <div class="ledger-acc-card">
        <div class="ledger-acc-top">
          <div>
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
              <span class="breakdown-category-badge cat-${(ledgerData.account.category || '').toLowerCase()}">${escapeHtml(ledgerData.account.category)} Head</span>
              <span class="breakdown-site-chip">${ledgerData.account.siteId ? ledgerData.account.siteId.toUpperCase() : 'MAIN / OFFICE'}</span>
            </div>
            <h2 style="font-size: 20px; font-weight: 800; color: var(--tx); margin: 0;">${escapeHtml(ledgerData.account.name)}</h2>
          </div>
          <div>
            <span style="font-size: 12px; color: var(--t2); font-weight: 600;">${t('ledg.net_position', 'Net Ledger Position')}</span>
            <div style="font-size: 24px; font-weight: 800; color: var(--ac); font-variant-numeric: tabular-nums;">
              ${formatMoney(ledgerData.closingBalance)}
            </div>
          </div>
        </div>

        <div class="ledger-stats-grid">
          <div class="ledger-stat-item">
            <span class="ledger-stat-label">${t('ledg.opening_balance', 'Opening Balance')}</span>
            <span class="ledger-stat-val">${formatMoney(ledgerData.openingBalance)}</span>
          </div>
          <div class="ledger-stat-item">
            <span class="ledger-stat-label">${drStatLabel}</span>
            <span class="ledger-stat-val" style="color: ${isBankOrCash ? 'var(--up)' : 'var(--dn)'}; font-family: var(--font-mono);">${formatMoney(ledgerData.totalDebit)}</span>
          </div>
          <div class="ledger-stat-item">
            <span class="ledger-stat-label">${crStatLabel}</span>
            <span class="ledger-stat-val" style="color: ${isBankOrCash ? 'var(--dn)' : 'var(--up)'}; font-family: var(--font-mono);">${formatMoney(ledgerData.totalCredit)}</span>
          </div>
          <div class="ledger-stat-item">
            <span class="ledger-stat-label">${t('ledg.closing_balance', 'Closing Balance')}</span>
            <span class="ledger-stat-val" style="color: var(--ac); font-family: var(--font-mono);">${formatMoney(ledgerData.closingBalance)}</span>
          </div>
        </div>
      </div>

      <!-- Account-wise Transactions Table (Section 6) -->
      <div class="table-card">
        <div class="table-header-row" style="padding: 14px 18px; border-bottom: 1px solid var(--bd);">
          <span class="table-title">${t('ledg.statement', 'Account Statement')} &bull; ${escapeHtml(ledgerData.account.name)}</span>
          <span style="font-size: 12px; color: var(--t2); font-weight: 600;">${totalLedger} Ledger Entries</span>
        </div>

        <div class="responsive-table-box">
          <table class="fintech-table table-ledger">
            <thead>
              <tr>
                <th style="width: 105px; text-align: left;">${t('cash.date', 'Date')}</th>
                <th style="text-align: left;">${t('cash.particulars', 'Particular / Description')}</th>
                <th style="width: 110px; text-align: left;">${t('nav.sites', 'Site / Scope')}</th>
                <th style="width: 110px; text-align: left;">${t('ledg.voucher_ref', 'Voucher Ref')}</th>
                <th class="amount-num" style="width: 155px; text-align: right;">${drHeader}</th>
                <th class="amount-num" style="width: 155px; text-align: right;">${crHeader}</th>
                <th class="amount-num" style="width: 160px; text-align: right;">${t('ledg.running_balance', 'Running Balance')}</th>
                <th class="col-actions" style="width: 50px; text-align: center;">${t('cash.action', 'Action')}</th>
              </tr>
            </thead>
            <tbody>
              ${paginatedLedger.length === 0 ? `
                <tr><td colspan="8" style="text-align: center; color: var(--t2); padding: 36px;">No transactions recorded for this account.</td></tr>
              ` : paginatedLedger.map(r => `
                <tr>
                  <td style="color: var(--t2); font-family: var(--font-mono); font-weight: 600;">${r.date}</td>
                  <td>
                    <strong>${escapeHtml(r.description || r.particular || '-')}</strong>
                    ${r.isTransfer ? '<span class="badge-transfer" style="margin-left: 6px;">🔄 Transfer</span>' : ''}
                  </td>
                  <td><span class="option-chip">${r.siteName}</span></td>
                  <td style="color: var(--t2); font-size: 11.5px;">${escapeHtml(r.ref || '-')}</td>
                  <td class="amount-num ${r.debit !== 0 ? (isBankOrCash ? 'credit-val' : 'debit-val') : ''}">
                    ${r.debit !== 0 ? formatMoney(r.debit) : '-'}
                  </td>
                  <td class="amount-num ${r.credit !== 0 ? (isBankOrCash ? 'debit-val' : 'credit-val') : ''}">
                    ${r.credit !== 0 ? formatMoney(r.credit) : '-'}
                  </td>
                  <td class="amount-num" style="color: var(--tx); font-weight: 800;">
                    ${formatMoney(r.runningBalance)}
                  </td>
                  <td class="col-actions" style="text-align: center;">
                    ${(!r.id.startsWith('open-')) ? `
                      <div class="row-actions" style="justify-content: center;">
                        <button class="btn-tbl-action delete btn-ledg-del" data-id="${r.id}" title="Delete entry" aria-label="Delete entry">
                          ${BIN_ICON_SVG}
                        </button>
                      </div>
                    ` : '<span style="color: var(--t2); font-size: 12px;">-</span>'}
                  </td>
                </tr>
              `).join('')}
            </tbody>
            <tfoot>
              <tr style="font-weight: 800; border-top: 2px solid var(--bd);">
                <td colspan="4" style="text-align: right; padding-right: 18px;">TOTALS:</td>
                <td class="amount-num ${isBankOrCash ? 'credit-val' : 'debit-val'}">${formatMoney(ledgerData.totalDebit)}</td>
                <td class="amount-num ${isBankOrCash ? 'debit-val' : 'credit-val'}">${formatMoney(ledgerData.totalCredit)}</td>
                <td class="amount-num" style="color: var(--ac); font-weight: 800;">${formatMoney(ledgerData.closingBalance)}</td>
                <td class="col-actions" style="text-align: center;"></td>
              </tr>
            </tfoot>
          </table>
        </div>

        ${this.renderPaginationHTML(this.ledgerPage, totalLedgerPages, totalLedger, ledgerStart, this.ledgerPerPage, 'ledger', 'transactions')}
      </div>
    `;
  }

  bindLedgerRowEvents(container, root = document) {
    container.querySelectorAll('.btn-ledg-del').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        if (!id) return;
        store.deleteEntry(id);
        this.showToast('Transaction deleted');
        this.updateLedgerDynamicSection(root);
      });
    });
  }

  updateLedgerDynamicSection(root = document) {
    const section = root.querySelector('#ledger-dynamic-section') || document.getElementById('ledger-dynamic-section');
    if (!section) return;

    const ledgerData = store.getLedgerData(this.selectedLedgerAccountId, this.currentSite);
    const allRows = ledgerData ? ledgerData.rows : [];
    const totalLedger = allRows.length;
    const totalLedgerPages = Math.ceil(totalLedger / this.ledgerPerPage) || 1;
    if (this.ledgerPage > totalLedgerPages) this.ledgerPage = totalLedgerPages;
    if (this.ledgerPage < 1) this.ledgerPage = 1;
    const ledgerStart = (this.ledgerPage - 1) * this.ledgerPerPage;
    const paginatedLedger = allRows.slice(ledgerStart, ledgerStart + this.ledgerPerPage);

    section.innerHTML = this.renderLedgerDynamicHTML(ledgerData, paginatedLedger, totalLedger, totalLedgerPages, ledgerStart);
    this.bindPaginationEvents(section, 'ledger', () => this.ledgerPage, (p) => { this.ledgerPage = p; }, totalLedgerPages, () => this.updateLedgerDynamicSection(root));
    this.bindLedgerRowEvents(section, root);
  }

  // =========================================================================
  // 4. ACCOUNTS VIEW (Chart of Accounts Master List per Section 7)
  // =========================================================================
  renderAccountsView() {
    this.mainContainer.innerHTML = '';
    const isUrdu = this.currentLang === 'ur' || getLanguage() === 'ur';
    const summary = store.getFinancialSummary(this.currentSite);
    const accounts = store.getAccounts(this.currentSite);

    const filtered = accounts;

    const totalAccounts = filtered.length;
    const totalAccountPages = Math.ceil(totalAccounts / this.accountsPerPage) || 1;
    if (this.accountsPage > totalAccountPages) this.accountsPage = totalAccountPages;
    if (this.accountsPage < 1) this.accountsPage = 1;
    const accStart = (this.accountsPage - 1) * this.accountsPerPage;
    const paginatedAccounts = filtered.slice(accStart, accStart + this.accountsPerPage);

    const totalDr = filtered.reduce((s, a) => s + (Number(a.debit) || 0), 0);
    const totalCr = filtered.reduce((s, a) => s + (Number(a.credit) || 0), 0);
    const totalBal = filtered.reduce((s, a) => s + (Number(a.balance) || 0), 0);

    const wrapper = document.createElement('div');
    wrapper.className = 'page-wrapper';

    wrapper.innerHTML = `
      <div class="overview-header">
        <div class="overview-title">
          <h1>${t('acc.title', 'Chart of Accounts')}</h1>
          <p>${t('acc.subtitle', 'Master account heads &bull; Labour, Material, Transport, Contractor, Client & Office Admin')}</p>
        </div>
        <div class="overview-actions">
          <div class="site-scope-chip">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            <span>${summary.scopeName}</span>
          </div>
          <button class="btn-share-action" id="btn-share-accounts" title="Share Accounts (${summary.scopeName})">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="18" cy="5" r="3"></circle>
              <circle cx="6" cy="12" r="3"></circle>
              <circle cx="18" cy="19" r="3"></circle>
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
            </svg>
            <span>${t('btn.share', 'Share')}</span>
          </button>
          <button class="btn btn-orange-hero" id="btn-add-account-dialog">${t('acc.new_head', '+ New Account Head')}</button>
        </div>
      </div>

      <!-- Master Accounts Table (Section 7) -->
      <div class="table-card">
        <div class="table-header-row" style="padding: 14px 18px; border-bottom: 1px solid var(--bd); display: flex; justify-content: space-between; align-items: center;">
          <span class="table-title">${t('acc.registry', 'Accounts Head Registry')}</span>
          <span style="font-size: 12px; color: var(--t2); font-weight: 600;">${totalAccounts} Active Accounts</span>
        </div>

        <div class="responsive-table-box">
          <table class="fintech-table table-accounts">
            <thead>
              <tr>
                <th style="min-width: 220px; text-align: left;">${t('acc.name', 'Account Name')}</th>
                <th style="width: 160px; min-width: 150px; text-align: left;">${t('acc.category', 'Category / Head')}</th>
                <th style="width: 110px; text-align: center;">${t('acc.site_scope', 'Site Scope')}</th>
                <th class="amount-num" style="width: 145px; text-align: right;">${isUrdu ? 'ڈیبٹ (Dr)' : 'Debit (Dr)'}</th>
                <th class="amount-num" style="width: 145px; text-align: right;">${isUrdu ? 'کریڈٹ (Cr)' : 'Credit (Cr)'}</th>
                <th class="amount-num" style="width: 155px; text-align: right;">${t('acc.net_balance', 'Net Balance')}</th>
                <th class="col-actions" style="width: 215px; min-width: 210px; text-align: right;">${t('cash.actions', 'Actions')}</th>
              </tr>
            </thead>
            <tbody>
              ${paginatedAccounts.length === 0 ? `
                <tr><td colspan="7" style="text-align: center; color: var(--t2); padding: 36px;">No account heads found.</td></tr>
              ` : paginatedAccounts.map(a => {
                const catLower = (a.category || '').toLowerCase().trim();
                const catClass = 'cat-' + catLower.replace(/\s+/g, '-');

                return `
                  <tr>
                    <td>
                      <div class="acc-name-cell">
                        <span class="acc-name-link btn-acc-drill" data-id="${a.id}" title="Click to view ledger">
                          ${escapeHtml(a.name)}
                        </span>
                      </div>
                    </td>
                    <td><span class="breakdown-category-badge ${catClass}">${escapeHtml(a.category)}</span></td>
                    <td style="text-align: center;">
                      <span class="option-chip" style="font-size: 11px; font-weight: 700; padding: 2px 8px;" title="${a.siteId ? escapeHtml(store.getSiteById(a.siteId)?.name || a.siteId) : 'Main Office'}">
                        ${a.siteId ? (store.getSiteById(a.siteId)?.code || store.getSiteById(a.siteId)?.name || 'SITE') : (this.currentSite === 'all' ? 'ALL' : 'MAIN')}
                      </span>
                    </td>
                    <td class="amount-num ${a.debit !== 0 ? 'debit-val' : ''}">
                      ${a.debit !== 0 ? formatMoney(a.debit) : '<span style="color: var(--t2); font-weight: 400;">-</span>'}
                    </td>
                    <td class="amount-num ${a.credit !== 0 ? 'credit-val' : ''}">
                      ${a.credit !== 0 ? formatMoney(a.credit) : '<span style="color: var(--t2); font-weight: 400;">-</span>'}
                    </td>
                    <td class="amount-num" style="font-weight: 800; color: var(--tx);">
                      ${formatMoney(a.balance)}
                    </td>
                    <td class="col-actions" style="text-align: right;">
                      <div class="row-actions" style="justify-content: flex-end;">
                        <button class="btn-tbl-action btn-view-ledger btn-acc-drill" data-id="${a.id}" title="Open Account Ledger">
                          <span>View Ledger</span>
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="5" y1="12" x2="19" y2="12"></line>
                            <polyline points="12 5 19 12 12 19"></polyline>
                          </svg>
                        </button>
                        ${(a.id.startsWith('acc-custom-') || a.id.startsWith('acc-ho-') || store.getMainAccounts().some(m => m.id === a.id)) ? `<button class="btn-tbl-action btn-edit-acc" data-id="${a.id}" title="Edit Account Head">Edit</button>` : ''}
                        <button class="btn-tbl-action delete btn-del-acc" data-id="${a.id}" title="Delete Account Head" aria-label="Delete Account Head">
                          ${BIN_ICON_SVG}
                        </button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
            <tfoot>
              <tr style="font-weight: 800; border-top: 2px solid var(--bd);">
                <td colspan="3" style="text-align: right; padding-right: 18px;">TOTALS:</td>
                <td class="amount-num debit-val">${formatMoney(totalDr)}</td>
                <td class="amount-num credit-val">${formatMoney(totalCr)}</td>
                <td class="amount-num" style="color: var(--ac); font-weight: 800;">${formatMoney(totalBal)}</td>
                <td class="col-actions"></td>
              </tr>
            </tfoot>
          </table>
        </div>

        ${this.renderPaginationHTML(this.accountsPage, totalAccountPages, totalAccounts, accStart, this.accountsPerPage, 'acc', 'accounts')}
      </div>
    `;

    this.mainContainer.appendChild(wrapper);

    // Event Bindings
    wrapper.querySelector('#btn-share-accounts')?.addEventListener('click', () => {
      this.openShareModal('accounts');
    });

    this.bindPaginationEvents(wrapper, 'acc', () => this.accountsPage, (p) => { this.accountsPage = p; }, totalAccountPages, () => this.renderAccountsView());

    wrapper.querySelector('#btn-add-account-dialog')?.addEventListener('click', () => {
      this.openNewAccountModal();
    });

    wrapper.querySelectorAll('.btn-acc-drill').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        this.selectedLedgerAccountId = id;
        this.ledgerPage = 1;
        this.switchTab('ledger');
      });
    });

    wrapper.querySelectorAll('.btn-edit-acc').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        this.openAccountModal('edit', id);
      });
    });

    wrapper.querySelectorAll('.btn-del-acc').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        store.deleteAccount(id);
        this.showToast('Account head deleted');
        this.renderAccountsView();
      });
    });
  }

  // =========================================================================
  // 4B. TRIAL BALANCE VIEW (Double-Entry Verification per Section 8)
  // =========================================================================
  renderTrialBalanceView() {
    this.mainContainer.innerHTML = '';
    const isUrdu = this.currentLang === 'ur' || getLanguage() === 'ur';
    const tb = store.getTrialBalance(this.currentSite);
    const filteredRows = tb.rows;
    const totalTB = filteredRows.length;
    const totalTBPages = Math.ceil(totalTB / this.trialBalancePerPage) || 1;
    if (this.trialBalancePage > totalTBPages) this.trialBalancePage = totalTBPages;
    if (this.trialBalancePage < 1) this.trialBalancePage = 1;
    const tbStart = (this.trialBalancePage - 1) * this.trialBalancePerPage;
    const paginatedTB = filteredRows.slice(tbStart, tbStart + this.trialBalancePerPage);

    const wrapper = document.createElement('div');
    wrapper.className = 'page-wrapper';

    wrapper.innerHTML = `
      <div class="overview-header">
        <div class="overview-title">
          <h1>${t('tb.title', 'Trial Balance')}</h1>
          <p>${t('tb.subtitle', 'Summary of account heads &bull; Total Debits = Total Credits')}</p>
        </div>
        <div class="overview-actions">
          <div class="site-scope-chip">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            <span>${tb.scopeName}</span>
          </div>
          <button class="btn-share-action" id="btn-share-tb" title="Share Trial Balance (${tb.scopeName})">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="18" cy="5" r="3"></circle>
              <circle cx="6" cy="12" r="3"></circle>
              <circle cx="18" cy="19" r="3"></circle>
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
            </svg>
            <span>${t('btn.share', 'Share')}</span>
          </button>
        </div>
      </div>

      <!-- Trial Balance Table -->
      <div class="table-card">
        <div class="table-header-row" style="padding: 14px 18px; border-bottom: 1px solid var(--bd); display: flex; justify-content: space-between; align-items: center;">
          <span class="table-title">${t('tb.statement', 'Trial Balance Statement')}</span>
          <span style="font-size: 12px; color: var(--t2); font-weight: 600;">${totalTB} Active Heads</span>
        </div>

        <div class="responsive-table-box">
          <table class="fintech-table table-tb">
            <thead>
              <tr>
                <th style="text-align: left;">${t('cash.account_head', 'Account Head')}</th>
                <th style="width: 140px; text-align: left;">${t('acc.category', 'Category / Head')}</th>
                <th style="width: 110px; text-align: left;">${t('acc.site_scope', 'Site Scope')}</th>
                <th class="amount-num" style="width: 160px; text-align: right;">${isUrdu ? 'ڈیبٹ (Dr)' : 'Debit (Dr)'} (PKR)</th>
                <th class="amount-num" style="width: 160px; text-align: right;">${isUrdu ? 'کریڈٹ (Cr)' : 'Credit (Cr)'} (PKR)</th>
              </tr>
            </thead>
            <tbody>
              ${paginatedTB.length === 0 ? `
                <tr><td colspan="5" style="text-align: center; color: var(--t2); padding: 36px;">No account balances recorded.</td></tr>
              ` : paginatedTB.map(r => {
                const catLower = (r.category || '').toLowerCase().trim();
                const catClass = 'cat-' + catLower.replace(/\s+/g, '-');

                return `
                  <tr>
                    <td><strong style="color: var(--tx);">${escapeHtml(r.name)}</strong></td>
                    <td><span class="breakdown-category-badge ${catClass}">${escapeHtml(r.category || 'General')}</span></td>
                    <td><span class="option-chip">${r.siteId ? r.siteId.toUpperCase() : 'MAIN'}</span></td>
                    <td class="amount-num ${r.debit !== 0 ? 'debit-val' : ''}">
                      ${r.debit !== 0 ? formatMoney(r.debit) : '-'}
                    </td>
                    <td class="amount-num ${r.credit !== 0 ? 'credit-val' : ''}">
                      ${r.credit !== 0 ? formatMoney(r.credit) : '-'}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
            <tfoot>
              <tr style="font-weight: 800; font-size: 13.5px; border-top: 2px solid var(--bd); background-color: var(--sf2);">
                <td colspan="3" style="text-align: right; padding-right: 18px;">${t('tb.total', 'TOTAL TRIAL BALANCE:')}</td>
                <td class="amount-num debit-val" style="font-size: 15px;">${formatMoney(tb.totalDebit)}</td>
                <td class="amount-num credit-val" style="font-size: 15px;">${formatMoney(tb.totalCredit)}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        ${this.renderPaginationHTML(this.trialBalancePage, totalTBPages, totalTB, tbStart, this.trialBalancePerPage, 'tb', 'account heads')}
      </div>

      <!-- Trial Balance Balancing Status Banner -->
      <div style="margin-top: 18px; padding: 14px 18px; border-radius: 14px; display: flex; justify-content: space-between; align-items: center; background: ${tb.isBalanced ? 'rgba(22, 163, 74, 0.08)' : 'rgba(225, 29, 72, 0.08)'}; border: 1.5px solid ${tb.isBalanced ? 'rgba(22, 163, 74, 0.35)' : 'rgba(225, 29, 72, 0.35)'};">
        <div style="display: flex; align-items: center; gap: 12px;">
          <span style="font-size: 22px;">${tb.isBalanced ? '✅' : '⚠️'}</span>
          <div>
            <div style="font-weight: 700; font-size: 14px; color: ${tb.isBalanced ? 'var(--up, #16A34A)' : 'var(--dn, #E11D48)'};">
              ${tb.isBalanced ? (isUrdu ? 'ٹرائل بیلنس 100% متوازن ہے (ٹوٹل ڈیبٹ = ٹوٹل کریڈٹ)' : 'Trial Balance Perfectly Balanced (Total Debit = Total Credit)') : (isUrdu ? 'ٹرائل بیلنس میں فرق موجود ہے' : 'Trial Balance Out of Balance')}
            </div>
            <small style="color: var(--t2); font-size: 11.5px;">
              ${isUrdu ? 'بنیادی اکاؤنٹنگ مساوات: اثاثہ جات - واجبات = سرمایہ (Assets - Liabilities = Capital)' : 'Fundamental Accounting Equation: Assets - Liabilities = Capital'}
            </small>
          </div>
        </div>
        <div style="text-align: right;">
          <span style="font-size: 11.5px; color: var(--t2); font-weight: 600;">${isUrdu ? 'فرق (Difference)' : 'Difference'}:</span>
          <div style="font-size: 16px; font-weight: 800; font-family: var(--font-mono); color: ${tb.isBalanced ? 'var(--up, #16A34A)' : 'var(--dn, #E11D48)'};">
            ${formatMoney(tb.difference)}
          </div>
        </div>
      </div>
    `;

    this.mainContainer.appendChild(wrapper);

    // Event Bindings
    wrapper.querySelector('#btn-share-tb')?.addEventListener('click', () => {
      this.openShareModal('trialbalance');
    });

    this.bindPaginationEvents(wrapper, 'tb', () => this.trialBalancePage, (p) => { this.trialBalancePage = p; }, totalTBPages, () => this.renderTrialBalanceView());
  }

  // =========================================================================
  // 5. SITES VIEW
  // =========================================================================
  renderSitesView() {
    this.mainContainer.innerHTML = '';
    const sites = store.getSites();
    const filteredSites = sites;
    const totalSites = filteredSites.length;
    const totalSitePages = Math.ceil(totalSites / this.sitesPerPage) || 1;
    if (this.sitesPage > totalSitePages) this.sitesPage = totalSitePages;
    if (this.sitesPage < 1) this.sitesPage = 1;
    const siteStart = (this.sitesPage - 1) * this.sitesPerPage;
    const paginatedSites = filteredSites.slice(siteStart, siteStart + this.sitesPerPage);

    const wrapper = document.createElement('div');
    wrapper.className = 'page-wrapper';

    wrapper.innerHTML = `
      <div class="section-top">
        <div class="section-title">
          <h2>${t('sites.title', 'Construction Sites & Projects')}</h2>
          <p>${t('sites.subtitle', 'Manage project budgets, expenses, and dedicated site workspaces')}</p>
        </div>
        <button class="btn btn-orange-hero" id="btn-add-site-view">${t('sites.add_new', '+ Add New Site')}</button>
      </div>

      <div class="sites-grid">
        ${sites.map(s => {
          const addressParts = [s.location, s.client].filter(Boolean);
          const addressHtml = addressParts.length > 0 
            ? `<div class="site-address">${escapeHtml(addressParts.join(' • '))}</div>` 
            : '';

          const cells = [];
          if (s.budget !== null && s.budget !== undefined && s.budget !== '') {
            cells.push(`
              <div class="grid-cell">
                <span class="grid-label">${t('sites.budget', 'Project Budget')}</span>
                <span class="grid-val">${formatMoney(s.budget)}</span>
              </div>
            `);
          }
          if (s.balance !== null && s.balance !== undefined && s.balance !== '') {
            cells.push(`
              <div class="grid-cell">
                <span class="grid-label">${t('cash.cash_in_hand', 'Cash in Hand')}</span>
                <span class="grid-val balance">${formatMoney(s.balance)}</span>
              </div>
            `);
          }
          if (s.inflow !== null && s.inflow !== undefined && s.inflow !== '') {
            cells.push(`
              <div class="grid-cell">
                <span class="grid-label">${t('cash.in', 'Funds Inflow')} (Dr)</span>
                <span class="grid-val inflow">+${formatMoney(s.inflow)}</span>
              </div>
            `);
          }
          if (s.spent !== null && s.spent !== undefined && s.spent !== '') {
            cells.push(`
              <div class="grid-cell">
                <span class="grid-label">${t('cash.out', 'Expenses Spent')} (Cr)</span>
                <span class="grid-val spent">-${formatMoney(s.spent)}</span>
              </div>
            `);
          }

          const innerBoxHtml = cells.length > 0 ? `
            <div class="site-inner-box">
              ${cells.join('')}
            </div>
          ` : '';

          return `
            <div class="site-card">
              <div class="site-card-top-row">
                <span class="site-chip">${s.code}</span>
                <button class="btn-edit-site-card" data-site-id="${s.id}" title="Edit site details">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 20h9"></path>
                    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                  </svg>
                  <span>Edit</span>
                </button>
              </div>
              <div class="site-title">${escapeHtml(s.name)}</div>
              ${addressHtml}
              ${innerBoxHtml}

              <div class="site-card-meta">
                <button type="button" class="site-meta-link btn-goto-site-accounts" data-site-id="${s.id}" title="View accounts for ${escapeHtml(s.name)}">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
                  </svg>
                  <span><strong>${s.accountsCount || 0}</strong> ${(s.accountsCount || 0) === 1 ? 'Linked Account' : 'Linked Accounts'}</span>
                </button>
                <span class="site-meta-dot">&bull;</span>
                <button type="button" class="site-meta-link btn-goto-site-transactions" data-site-id="${s.id}" title="View transactions for ${escapeHtml(s.name)}">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                    <polyline points="14 2 14 8 20 8"></polyline>
                    <line x1="16" y1="13" x2="8" y2="13"></line>
                    <line x1="16" y1="17" x2="8" y2="17"></line>
                    <polyline points="10 9 9 9 8 9"></polyline>
                  </svg>
                  <span><strong>${s.entriesCount || 0}</strong> ${(s.entriesCount || 0) === 1 ? 'Transaction' : 'Transactions'}</span>
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <!-- Construction Sites Register Table (10 per page) -->
      <div class="table-card" style="margin-top: 24px;">
        <div class="table-header-row" style="padding: 14px 18px; border-bottom: 1px solid var(--bd); display: flex; justify-content: space-between; align-items: center;">
          <div style="display: flex; align-items: center; gap: 10px;">
            <span class="table-title">Sites & Project Accounting Register</span>
            <span class="site-chip">${totalSites} Sites</span>
          </div>
          <span style="font-size: 12px; color: var(--t2); font-weight: 600;">10 per page</span>
        </div>

        <div class="responsive-table-box">
          <table class="fintech-table">
            <thead>
              <tr>
                <th style="width: 100px; text-align: left;">Site Code</th>
                <th style="text-align: left;">Project Name</th>
                <th style="text-align: left;">Location / Client</th>
                <th class="amount-num" style="width: 140px; text-align: right;">Budget</th>
                <th class="amount-num" style="width: 140px; text-align: right;">Funds Inflow (Dr)</th>
                <th class="amount-num" style="width: 140px; text-align: right;">Expenses (Cr)</th>
                <th class="amount-num" style="width: 140px; text-align: right;">Cash Balance</th>
                <th style="width: 140px; text-align: right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${paginatedSites.length === 0 ? `
                <tr><td colspan="8" style="text-align: center; color: var(--t2); padding: 36px;">No construction sites found.</td></tr>
              ` : paginatedSites.map(s => `
                <tr>
                  <td><span class="site-chip">${s.code}</span></td>
                  <td><strong>${escapeHtml(s.name)}</strong></td>
                  <td style="color: var(--t2);">${escapeHtml([s.location, s.client].filter(Boolean).join(' • ') || '-')}</td>
                  <td class="amount-num">${formatMoney(s.budget)}</td>
                  <td class="amount-num credit-val">${formatMoney(s.inflow)}</td>
                  <td class="amount-num debit-val">${formatMoney(s.spent)}</td>
                  <td class="amount-num" style="font-weight: 800; color: var(--balance);">${formatMoney(s.balance)}</td>
                  <td style="text-align: right;">
                    <div class="row-actions" style="justify-content: flex-end;">
                      <button class="btn-tbl-action btn-edit-site-row" data-site-id="${s.id}" title="Edit site">Edit</button>
                      <button class="btn-tbl-action delete btn-del-site-row" data-site-id="${s.id}" title="Delete site" aria-label="Delete site">${BIN_ICON_SVG}</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
            <tfoot>
              <tr style="font-weight: 800; border-top: 2px solid var(--bd); background-color: var(--sf2);">
                <td colspan="3" style="text-align: right; padding-right: 18px;">CONSOLIDATED SITES TOTAL:</td>
                <td class="amount-num">${formatMoney(sites.reduce((sum, s) => sum + (s.budget || 0), 0))}</td>
                <td class="amount-num credit-val">${formatMoney(sites.reduce((sum, s) => sum + (s.inflow || 0), 0))}</td>
                <td class="amount-num debit-val">${formatMoney(sites.reduce((sum, s) => sum + (s.spent || 0), 0))}</td>
                <td class="amount-num" style="font-size: 14px; color: var(--ac);">${formatMoney(sites.reduce((sum, s) => sum + (s.balance || 0), 0))}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>

        ${this.renderPaginationHTML(this.sitesPage, totalSitePages, totalSites, siteStart, this.sitesPerPage, 'site', 'sites')}
      </div>
    `;

    this.mainContainer.appendChild(wrapper);

    // Event Bindings
    this.bindPaginationEvents(wrapper, 'site', () => this.sitesPage, (p) => { this.sitesPage = p; }, totalSitePages, () => this.renderSitesView());

    wrapper.querySelector('#btn-add-site-view')?.addEventListener('click', () => {
      this.openSiteModal('add');
    });

    wrapper.querySelectorAll('.btn-edit-site-card, .btn-edit-site-row').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const siteId = e.currentTarget.getAttribute('data-site-id');
        this.openSiteModal('edit', siteId);
      });
    });

    wrapper.querySelectorAll('.btn-del-site-row').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const siteId = e.currentTarget.getAttribute('data-site-id');
        this.confirmDeleteSite(siteId);
      });
    });

    wrapper.querySelectorAll('.btn-goto-site-accounts').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const siteId = e.currentTarget.getAttribute('data-site-id');
        this.setSiteFilter(siteId);
        this.switchTab('accounts');
      });
    });

    wrapper.querySelectorAll('.btn-goto-site-transactions').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const siteId = e.currentTarget.getAttribute('data-site-id');
        this.setSiteFilter(siteId);
        this.switchTab('cashbook');
      });
    });
  }

  // =========================================================================
  // 6. REPORTS VIEW
  // =========================================================================
  renderReportsView() {
    this.mainContainer.innerHTML = '';
    const isUrdu = this.currentLang === 'ur' || getLanguage() === 'ur';
    const summary = store.getFinancialSummary(this.currentSite);
    const sites = store.getSites();
    const accounts = store.getAccounts(this.currentSite);

    const filteredSites = sites;
    const filteredAccs = accounts;

    // Pagination for Report 1: Sites
    const totalRepSites = filteredSites.length;
    const totalRepSitePages = Math.ceil(totalRepSites / this.reportsSitesPerPage) || 1;
    if (this.reportsSitesPage > totalRepSitePages) this.reportsSitesPage = totalRepSitePages;
    if (this.reportsSitesPage < 1) this.reportsSitesPage = 1;
    const startRepSites = (this.reportsSitesPage - 1) * this.reportsSitesPerPage;
    const paginatedRepSites = filteredSites.slice(startRepSites, startRepSites + this.reportsSitesPerPage);

    // Pagination for Report 2: Accounts
    const totalRepAccs = filteredAccs.length;
    const totalRepAccPages = Math.ceil(totalRepAccs / this.reportsAccountsPerPage) || 1;
    if (this.reportsAccountsPage > totalRepAccPages) this.reportsAccountsPage = totalRepAccPages;
    if (this.reportsAccountsPage < 1) this.reportsAccountsPage = 1;
    const startRepAccs = (this.reportsAccountsPage - 1) * this.reportsAccountsPerPage;
    const paginatedRepAccs = filteredAccs.slice(startRepAccs, startRepAccs + this.reportsAccountsPerPage);

    const wrapper = document.createElement('div');
    wrapper.className = 'page-wrapper';

    wrapper.innerHTML = `
      <div class="section-top">
        <div class="section-title">
          <h2>${t('rep.title', 'Financial Reports')} (${summary.scopeName})</h2>
          <p>Exportable project summaries and compliance accounting audits</p>
        </div>
        <div class="overview-actions">
          <button class="btn-share-action" id="btn-share-reports" title="Share Reports (${summary.scopeName})">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="18" cy="5" r="3"></circle>
              <circle cx="6" cy="12" r="3"></circle>
              <circle cx="18" cy="19" r="3"></circle>
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
            </svg>
            <span>${t('btn.share', 'Share')}</span>
          </button>
          <button class="btn btn-outline" id="btn-print-reports">${t('rep.print', 'Print Reports')}</button>
        </div>
      </div>

      <!-- Report 1: Site report -->
      <div class="table-card">
        <div class="table-header-row" style="padding: 14px 18px; border-bottom: 1px solid var(--bd); display: flex; justify-content: space-between; align-items: center;">
          <div class="table-title">${t('rep.site_report', '1. Site Summary Report')}</div>
          <span style="font-size: 12px; color: var(--t2); font-weight: 600;">${totalRepSites} Sites Recorded</span>
        </div>
        <div class="responsive-table-box">
          <table class="fintech-table table-reports-sites">
            <thead>
              <tr>
                <th style="width: 100px; text-align: left;">Site Code</th>
                <th style="text-align: left;">Project Name</th>
                <th class="amount-num" style="width: 150px; text-align: right;">${t('sites.budget', 'Budget')}</th>
                <th class="amount-num" style="width: 150px; text-align: right;">${t('cash.in_received', 'Total Cash In')}</th>
                <th class="amount-num" style="width: 150px; text-align: right;">${t('cash.out_spent', 'Total Cash Out')}</th>
                <th class="amount-num" style="width: 150px; text-align: right;">${t('cash.cash_in_hand', 'Cash in Hand')}</th>
              </tr>
            </thead>
            <tbody>
              ${paginatedRepSites.length === 0 ? `
                <tr><td colspan="6" style="text-align: center; color: var(--t2); padding: 36px;">No sites recorded.</td></tr>
              ` : paginatedRepSites.map(s => `
                <tr>
                  <td><strong class="site-chip">${s.code}</strong></td>
                  <td><strong>${escapeHtml(s.name)}</strong></td>
                  <td class="amount-num">${formatMoney(s.budget)}</td>
                  <td class="amount-num credit-val">${formatMoney(s.inflow)}</td>
                  <td class="amount-num debit-val">${formatMoney(s.spent)}</td>
                  <td class="amount-num" style="font-weight: 800; color: var(--balance);">${formatMoney(s.balance)}</td>
                </tr>
              `).join('')}
            </tbody>
            <tfoot>
              <tr style="font-weight: 800; border-top: 2px solid var(--bd); background-color: var(--sf2);">
                <td colspan="2" style="text-align: right; padding-right: 18px;">${t('rep.total_all_sites', 'TOTAL ALL SITES:')}</td>
                <td class="amount-num">${formatMoney(sites.reduce((sum, s) => sum + (s.budget || 0), 0))}</td>
                <td class="amount-num credit-val">${formatMoney(sites.reduce((sum, s) => sum + (s.inflow || 0), 0))}</td>
                <td class="amount-num debit-val">${formatMoney(sites.reduce((sum, s) => sum + (s.spent || 0), 0))}</td>
                <td class="amount-num" style="font-size: 14px; color: var(--ac);">${formatMoney(sites.reduce((sum, s) => sum + (s.balance || 0), 0))}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        ${this.renderPaginationHTML(this.reportsSitesPage, totalRepSitePages, totalRepSites, startRepSites, this.reportsSitesPerPage, 'repsite', 'sites')}
      </div>

      <!-- Report 2: Account report -->
      <div class="table-card" style="margin-top: 24px;">
        <div class="table-header-row" style="padding: 14px 18px; border-bottom: 1px solid var(--bd); display: flex; justify-content: space-between; align-items: center;">
          <div class="table-title">${t('rep.acc_report', '2. Account Balances Report')}</div>
          <span style="font-size: 12px; color: var(--t2); font-weight: 600;">${totalRepAccs} Accounts Recorded</span>
        </div>
        <div class="responsive-table-box">
          <table class="fintech-table table-reports-accounts">
            <thead>
              <tr>
                <th style="text-align: left;">${t('cash.account_head', 'Account Head')}</th>
                <th style="width: 140px; text-align: left;">${t('acc.category', 'Category')}</th>
                <th class="amount-num" style="width: 150px; text-align: right;">${isUrdu ? 'ڈیبٹ (Dr)' : 'Debit (Dr)'}</th>
                <th class="amount-num" style="width: 150px; text-align: right;">${isUrdu ? 'کریڈٹ (Cr)' : 'Credit (Cr)'}</th>
                <th class="amount-num" style="width: 160px; text-align: right;">${t('ledg.closing_balance', 'Closing Balance')}</th>
              </tr>
            </thead>
            <tbody>
              ${paginatedRepAccs.length === 0 ? `
                <tr><td colspan="5" style="text-align: center; color: var(--t2); padding: 36px;">No account heads found.</td></tr>
              ` : paginatedRepAccs.map(a => `
                <tr>
                  <td><strong>${escapeHtml(a.name)}</strong></td>
                  <td><span class="breakdown-category-badge cat-${(a.category || '').toLowerCase()}">${escapeHtml(a.category)}</span></td>
                  <td class="amount-num ${a.debit > 0 ? 'debit-val' : ''}">${a.debit > 0 ? formatMoney(a.debit) : '-'}</td>
                  <td class="amount-num ${a.credit > 0 ? 'credit-val' : ''}">${a.credit > 0 ? formatMoney(a.credit) : '-'}</td>
                  <td class="amount-num" style="font-weight: 800; color: var(--tx);">${formatMoney(a.balance)}</td>
                </tr>
              `).join('')}
            </tbody>
            <tfoot>
              <tr style="font-weight: 800; border-top: 2px solid var(--bd); background-color: var(--sf2);">
                <td colspan="2" style="text-align: right; padding-right: 18px;">${t('rep.total_all_accs', 'TOTAL ALL ACCOUNTS:')}</td>
                <td class="amount-num debit-val">${formatMoney(accounts.reduce((s, a) => s + (Number(a.debit) || 0), 0))}</td>
                <td class="amount-num credit-val">${formatMoney(accounts.reduce((s, a) => s + (Number(a.credit) || 0), 0))}</td>
                <td class="amount-num" style="font-size: 14px; color: var(--ac); font-weight: 800;">${formatMoney(accounts.reduce((s, a) => s + (Number(a.balance) || 0), 0))}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        ${this.renderPaginationHTML(this.reportsAccountsPage, totalRepAccPages, totalRepAccs, startRepAccs, this.reportsAccountsPerPage, 'repacc', 'accounts')}
      </div>
    `;

    this.mainContainer.appendChild(wrapper);

    // Event Bindings
    wrapper.querySelector('#btn-share-reports')?.addEventListener('click', () => {
      this.openShareModal('reports');
    });

    this.bindPaginationEvents(wrapper, 'repsite', () => this.reportsSitesPage, (p) => { this.reportsSitesPage = p; }, totalRepSitePages, () => this.renderReportsView());
    this.bindPaginationEvents(wrapper, 'repacc', () => this.reportsAccountsPage, (p) => { this.reportsAccountsPage = p; }, totalRepAccPages, () => this.renderReportsView());

    wrapper.querySelector('#btn-print-reports')?.addEventListener('click', () => {
      window.print();
    });
  }

  // =========================================================================
  // USER GUIDE & OPERATIONAL MANUAL VIEW
  // =========================================================================
  renderGuideView() {
    this.mainContainer.innerHTML = '';

    const wrapper = document.createElement('div');
    wrapper.className = 'page-wrapper guide-wrapper';

    wrapper.innerHTML = `
      <!-- Guide Hero Banner -->
      <div class="guide-hero">
        <div class="guide-hero-info">
          <h1>
            <span>📖</span>
            <span>Accounting Operational Manual & User Guide</span>
          </h1>
          <p>Summit Estate & Builders — Standard Double-Entry Operating Procedures, Site Expenses, Cash Book & Workflow</p>
        </div>
        <div class="guide-hero-actions">
          <button class="btn btn-primary" id="btn-guide-new-entry" style="display: flex; align-items: center; gap: 8px;">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            <span>Practice New Entry</span>
          </button>
          <button class="btn btn-outline" id="btn-print-guide" style="display: flex; align-items: center; gap: 8px;">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="6 9 6 2 18 2 18 9"></polyline>
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
              <rect x="6" y="14" width="12" height="8"></rect>
            </svg>
            <span>Print Manual</span>
          </button>
        </div>
      </div>

      <!-- Quick Navigation Tabs -->
      <div class="guide-quick-nav">
        <button class="guide-nav-pill active" data-target="guide-sec-principles">🏗️ 1. Core Principles (Main vs Site)</button>
        <button class="guide-nav-pill" data-target="guide-sec-scenarios">📝 2. How to Enter: 6 Practical Scenarios</button>
        <button class="guide-nav-pill" data-target="guide-sec-screens">📊 3. System Screens Explained</button>
        <button class="guide-nav-pill" data-target="guide-sec-mistakes">⚠️ 4. Common Errors & Best Practices</button>
      </div>

      <!-- SECTION 1: CORE ACCOUNTING RULES -->
      <div class="guide-section" id="guide-sec-principles">
        <div class="guide-section-header">
          <h2>
            <span>🏗️</span>
            <span>Section 1: Core Principles (Main Head Office vs Construction Site)</span>
          </h2>
          <span style="font-size: 12px; color: var(--t2); font-weight: 600;">Fundamental Architecture</span>
        </div>

        <div class="guide-cards-grid">
          <!-- Card 1 -->
          <div class="guide-card">
            <div class="guide-card-header">
              <div class="guide-icon-badge" style="color: #2563eb; background: rgba(37, 99, 235, 0.1);">🏢</div>
              <div>
                <div class="guide-card-title">What is Main / Head Office?</div>
                <div class="guide-card-subtitle">Central Company Command & Control</div>
              </div>
            </div>
            <div class="guide-card-body">
              <p>Head Office manages the central financial accounts of the company:</p>
              <ul>
                <li><strong>Main Office Safe:</strong> Holds central company cash on hand.</li>
                <li><strong>Bank Accounts:</strong> Meezan Bank, Bank Alfalah, and company deposits.</li>
                <li><strong>Project Inflows:</strong> Client contract payments, running bills, and progress checks are collected here.</li>
                <li><strong>Partners' Capital:</strong> Equity injections and owner drawings.</li>
              </ul>
            </div>
          </div>

          <!-- Card 2 -->
          <div class="guide-card">
            <div class="guide-card-header">
              <div class="guide-icon-badge" style="color: #059669; background: rgba(5, 150, 105, 0.1);">🏗️</div>
              <div>
                <div class="guide-card-title">What is a Site? (e.g. City School)</div>
                <div class="guide-card-subtitle">Project Cost Center Only</div>
              </div>
            </div>
            <div class="guide-card-body">
              <p>A Site is a project workspace, not a separate corporate entity:</p>
              <ul>
                <li><strong>Sites have NO independent bank accounts.</strong></li>
                <li><strong>Sites have NO direct client contract revenue.</strong></li>
                <li>Sites hold only petty cash remitted to them by Head Office.</li>
                <li>Sites incur project costs: cement, sand, steel, labor, and local transport.</li>
              </ul>
            </div>
          </div>

          <!-- Card 3 -->
          <div class="guide-card">
            <div class="guide-card-header">
              <div class="guide-icon-badge" style="color: #d97706; background: rgba(217, 119, 6, 0.1);">🔄</div>
              <div>
                <div class="guide-card-title">The Cash Flow Cycle</div>
                <div class="guide-card-subtitle">One-Way Flow of Operating Funds</div>
              </div>
            </div>
            <div class="guide-card-body">
              <p>Money moves in a disciplined sequence:</p>
              <div class="guide-step-box" style="margin-top: 6px;">
                <div class="guide-step-row">
                  <span class="guide-step-label">1. Client / Project Payment ➔</span>
                  <span class="guide-step-val" style="color: #059669;">Head Office (Cash In)</span>
                </div>
                <div class="guide-step-row">
                  <span class="guide-step-label">2. Funds Sent to Site ➔</span>
                  <span class="guide-step-val" style="color: #2563eb;">Site Cash (Transfer)</span>
                </div>
                <div class="guide-step-row">
                  <span class="guide-step-label">3. Site Spends Money ➔</span>
                  <span class="guide-step-val" style="color: #dc2626;">Materials / Labor (Cash Out)</span>
                </div>
              </div>
              <p style="margin-top: 10px; font-size: 12px; color: var(--t2);">
                ✨ Following this sequence guarantees Site Cash in Hand never turns negative!
              </p>
            </div>
          </div>
        </div>

        <div class="guide-alert-box info">
          <span style="font-size: 18px;">💡</span>
          <div>
            <strong>The Universal Accounting Rule:</strong> 
            Every transaction creates exactly 1 Debit (where money went or what asset/expense was acquired) and 1 Credit (which account provided the funds). Never enter the same expense twice under both Head Office and Site!
          </div>
        </div>
      </div>

      <!-- SECTION 2: NEW ENTRY STEP-BY-STEP SCENARIOS -->
      <div class="guide-section" id="guide-sec-scenarios">
        <div class="guide-section-header">
          <h2>
            <span>📝</span>
            <span>Section 2: How to Enter Transactions (6 Everyday Scenarios)</span>
          </h2>
          <span style="font-size: 12px; color: var(--t2); font-weight: 600;">Standard Operating Procedures</span>
        </div>

        <div class="guide-cards-grid">
          <!-- Scenario 1 -->
          <div class="guide-card">
            <div class="guide-card-header">
              <span class="badge badge-cash-in" style="font-size: 11px; padding: 4px 8px; border-radius: 6px; font-weight: 700;">CASH IN</span>
              <div>
                <div class="guide-card-title">1. Client / Project Payment Received</div>
                <div class="guide-card-subtitle">Project Inflow / Progress & Running Bill Payment</div>
              </div>
            </div>
            <div class="guide-card-body">
              <p>When a client or party deposits cash or a check into the company:</p>
              <div class="guide-step-box">
                <div class="guide-step-row">
                  <span class="guide-step-label">Entry Type:</span>
                  <span class="guide-step-val" style="color: #059669;">Cash In</span>
                </div>
                <div class="guide-step-row">
                  <span class="guide-step-label">Scope Dropdown:</span>
                  <span class="guide-step-val">Main / Head Office</span>
                </div>
                <div class="guide-step-row">
                  <span class="guide-step-label">From Account (Payer):</span>
                  <span class="guide-step-val" style="color: #2563eb;">Select Specific Client Account</span>
                </div>
                <div class="guide-step-row">
                  <span class="guide-step-label">To Account (Received into):</span>
                  <span class="guide-step-val">Main Cash in Hand (Safe) or Bank</span>
                </div>
              </div>
              <div class="guide-alert-box info" style="padding: 8px 10px; font-size: 12px; margin-top: 8px;">
                <span>⚠️</span>
                <span><strong>Key Rule:</strong> Never leave "From Account" empty! Selecting the client account reduces their outstanding receivables ledger.</span>
              </div>
            </div>
          </div>

          <!-- Scenario 2 -->
          <div class="guide-card">
            <div class="guide-card-header">
              <span class="badge badge-transfer" style="font-size: 11px; padding: 4px 8px; border-radius: 6px; font-weight: 700;">TRANSFER</span>
              <div>
                <div class="guide-card-title">2. Head Office Sends Cash to Site</div>
                <div class="guide-card-subtitle">Site Remittance / Petty Cash Replenishment</div>
              </div>
            </div>
            <div class="guide-card-body">
              <p>When sending funds (e.g. PKR 50,000) from Office Safe to Site Supervisor:</p>
              <div class="guide-step-box">
                <div class="guide-step-row">
                  <span class="guide-step-label">Entry Type:</span>
                  <span class="guide-step-val" style="color: #2563eb;">Transfer</span>
                </div>
                <div class="guide-step-row">
                  <span class="guide-step-label">From Account (Source):</span>
                  <span class="guide-step-val">Main Cash in Hand (Office Safe)</span>
                </div>
                <div class="guide-step-row">
                  <span class="guide-step-label">To Account / Site (Destination):</span>
                  <span class="guide-step-val" style="color: #059669;">The City School (Wash Room)</span>
                </div>
              </div>
              <p style="margin-top: 8px; font-size: 12.5px; color: var(--t2);">
                ✨ Automatically decreases Office Safe balance and increases Site Cash in Hand in one clean entry.
              </p>
            </div>
          </div>

          <!-- Scenario 3 -->
          <div class="guide-card">
            <div class="guide-card-header">
              <span class="badge badge-cash-out" style="font-size: 11px; padding: 4px 8px; border-radius: 6px; font-weight: 700;">CASH OUT</span>
              <div>
                <div class="guide-card-title">3. Site Daily Expense (Material / Labor)</div>
                <div class="guide-card-subtitle">Daily Purchases Paid by Site Supervisor</div>
              </div>
            </div>
            <div class="guide-card-body">
              <p>When site cash is spent on cement, sand, brick, cartage, or site tea:</p>
              <div class="guide-step-box">
                <div class="guide-step-row">
                  <span class="guide-step-label">Entry Type:</span>
                  <span class="guide-step-val" style="color: #dc2626;">Cash Out</span>
                </div>
                <div class="guide-step-row">
                  <span class="guide-step-label">Scope Dropdown:</span>
                  <span class="guide-step-val">The City School (Select Site)</span>
                </div>
                <div class="guide-step-row">
                  <span class="guide-step-label">Paid From (Source):</span>
                  <span class="guide-step-val">Cash in Hand (Site Cash)</span>
                </div>
                <div class="guide-step-row">
                  <span class="guide-step-label">Account Head (Category):</span>
                  <span class="guide-step-val">Site M & R Works or Material Head</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Scenario 4 -->
          <div class="guide-card" style="border: 1.5px solid rgba(239, 68, 68, 0.4);">
            <div class="guide-card-header">
              <span class="badge badge-cash-out" style="font-size: 11px; padding: 4px 8px; border-radius: 6px; font-weight: 700;">CASH OUT</span>
              <div>
                <div class="guide-card-title">4. Head Office Directly Pays a Site Bill</div>
                <div class="guide-card-subtitle">Direct Vendor Payments (e.g. Paint or Commission)</div>
              </div>
            </div>
            <div class="guide-card-body">
              <p>When Head Office directly pays a major vendor bill for a site (e.g. Paint 3,110 or Commission 250,000):</p>
              <div class="guide-step-box">
                <div class="guide-step-row">
                  <span class="guide-step-label">Entry Type:</span>
                  <span class="guide-step-val" style="color: #dc2626;">Cash Out</span>
                </div>
                <div class="guide-step-row">
                  <span class="guide-step-label">Scope Dropdown:</span>
                  <span class="guide-step-val">The City School (Select Site)</span>
                </div>
                <div class="guide-step-row">
                  <span class="guide-step-label">Paid From:</span>
                  <span class="guide-step-val" style="color: #2563eb;">The City School Head Office</span>
                </div>
                <div class="guide-step-row">
                  <span class="guide-step-label">Account Head:</span>
                  <span class="guide-step-val">Commission Account or Paint Work</span>
                </div>
              </div>
              <div class="guide-alert-box danger" style="padding: 8px 10px; font-size: 12px; margin-top: 8px;">
                <span>⚠️</span>
                <span><strong>The 400k Rule:</strong> Do NOT record this expense a second time under Main Office! Booking it under the Site as "Paid by Head Office" automatically debits the site expense and credits Head Office funding.</span>
              </div>
            </div>
          </div>

          <!-- Scenario 5 -->
          <div class="guide-card">
            <div class="guide-card-header">
              <span class="badge badge-cash-out" style="font-size: 11px; padding: 4px 8px; border-radius: 6px; font-weight: 700;">CASH OUT</span>
              <div>
                <div class="guide-card-title">5. Partner Personal Withdrawal (Drawings)</div>
                <div class="guide-card-subtitle">Personal Expenses of Directors / Partners</div>
              </div>
            </div>
            <div class="guide-card-body">
              <p>When a partner withdraws cash from the safe or bank for personal use:</p>
              <div class="guide-step-box">
                <div class="guide-step-row">
                  <span class="guide-step-label">Entry Type:</span>
                  <span class="guide-step-val" style="color: #dc2626;">Cash Out</span>
                </div>
                <div class="guide-step-row">
                  <span class="guide-step-label">Scope Dropdown:</span>
                  <span class="guide-step-val">Main / Head Office</span>
                </div>
                <div class="guide-step-row">
                  <span class="guide-step-label">Account Head:</span>
                  <span class="guide-step-val" style="color: #2563eb;">Partner Name (e.g. Farooq Irshad, Faraz Nadeem)</span>
                </div>
                <div class="guide-step-row">
                  <span class="guide-step-label">Paid From:</span>
                  <span class="guide-step-val">Main Cash in Hand (Safe)</span>
                </div>
              </div>
              <p style="margin-top: 8px; font-size: 12px; color: var(--t2);">
                Write in particulars: <em>"Self / Personal Drawing"</em>.
              </p>
            </div>
          </div>

          <!-- Scenario 6 -->
          <div class="guide-card">
            <div class="guide-card-header">
              <span class="badge badge-transfer" style="font-size: 11px; padding: 4px 8px; border-radius: 6px; font-weight: 700;">LOAN / DASTI</span>
              <div>
                <div class="guide-card-title">6. Temporary Cash Loan (Dasti Cash)</div>
                <div class="guide-card-subtitle">Short-term Borrowing or Repayment</div>
              </div>
            </div>
            <div class="guide-card-body">
              <p>When borrowing temporary cash from associates or returning it:</p>
              <ul>
                <li><strong>When Borrowed:</strong> <span style="color: #059669; font-weight: 700;">Cash In</span> ➔ From Account: <code>Dasti Cash Account</code> ➔ To: <code>Office Safe</code>.</li>
                <li><strong>When Repaid:</strong> <span style="color: #dc2626; font-weight: 700;">Cash Out</span> ➔ Account Head: <code>Dasti Cash Account</code> ➔ Paid From: <code>Office Safe</code>.</li>
              </ul>
              <p style="margin-top: 8px; font-size: 12px; color: var(--t2);">
                This keeps project profits clean and maintains a dedicated Dasti Cash ledger balance.
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- SECTION 3: SCREENS GUIDE -->
      <div class="guide-section" id="guide-sec-screens">
        <div class="guide-section-header">
          <h2>
            <span>📊</span>
            <span>Section 3: System Screens Explained</span>
          </h2>
          <span style="font-size: 12px; color: var(--t2); font-weight: 600;">Purpose & Functional Flow</span>
        </div>

        <div class="guide-cards-grid">
          <!-- Screen 1: Dashboard -->
          <div class="guide-card">
            <div class="guide-card-header">
              <div class="guide-icon-badge">📱</div>
              <div>
                <div class="guide-card-title">1. Dashboard</div>
                <div class="guide-card-subtitle">Real-Time Business Command Center</div>
              </div>
            </div>
            <div class="guide-card-body">
              <ul>
                <li><strong>Safe Balance Card:</strong> Real-time available cash in office safe (Live verified).</li>
                <li><strong>Site Hero Card:</strong> Cash in hand and monthly expenditure for the active site.</li>
                <li><strong>Recent Activity:</strong> Instant transaction stream with quick edit capabilities.</li>
              </ul>
            </div>
          </div>

          <!-- Screen 2: Cash Book -->
          <div class="guide-card">
            <div class="guide-card-header">
              <div class="guide-icon-badge">📔</div>
              <div>
                <div class="guide-card-title">2. Cash Book (Roznamcha)</div>
                <div class="guide-card-subtitle">Day-by-Day Cash Reconciliation</div>
              </div>
            </div>
            <div class="guide-card-body">
              <ul>
                <li>Each business day has its own dedicated reconciliation box.</li>
                <li><strong>Opening Cash:</strong> Previous day's closing cash carried forward automatically.</li>
                <li><strong>Receipts & Expenses:</strong> Total inflows and outflows for the date.</li>
                <li><strong>Closing Cash:</strong> Exact cash in hand at the end of the day.</li>
              </ul>
            </div>
          </div>

          <!-- Screen 3: Ledger -->
          <div class="guide-card">
            <div class="guide-card-header">
              <div class="guide-icon-badge">📑</div>
              <div>
                <div class="guide-card-title">3. Ledger (Khata)</div>
                <div class="guide-card-subtitle">Individual Statement of Accounts</div>
              </div>
            </div>
            <div class="guide-card-body">
              <ul>
                <li>View full running balances for any client, vendor, partner, or bank account.</li>
                <li>Inspect every debit, credit, voucher number, and running balance.</li>
                <li>Export professional PDF statements or print statements directly for parties.</li>
              </ul>
            </div>
          </div>

          <!-- Screen 4: Trial Balance -->
          <div class="guide-card">
            <div class="guide-card-header">
              <div class="guide-icon-badge">⚖️</div>
              <div>
                <div class="guide-card-title">4. Trial Balance (Meezan Nama)</div>
                <div class="guide-card-subtitle">Mathematical Proof of Equilibrium</div>
              </div>
            </div>
            <div class="guide-card-body">
              <ul>
                <li>Audit check of the entire double-entry book.</li>
                <li><code>Total Debits = Total Credits</code> across all accounts.</li>
                <li>A green <strong>BALANCED (Diff = 0)</strong> badge guarantees that the books are error-free.</li>
              </ul>
            </div>
          </div>

          <!-- Screen 5: Worker Payments -->
          <div class="guide-card">
            <div class="guide-card-header">
              <div class="guide-icon-badge">👷</div>
              <div>
                <div class="guide-card-title">5. Worker Payments</div>
                <div class="guide-card-subtitle">Labor Wages & Contractor Disbursals</div>
              </div>
            </div>
            <div class="guide-card-body">
              <ul>
                <li>Track masons, plumbers, electricians, and daily wage workers.</li>
                <li>Recording a worker payment automatically links it as a site labor expense.</li>
              </ul>
            </div>
          </div>

          <!-- Screen 6: Sites -->
          <div class="guide-card">
            <div class="guide-card-header">
              <div class="guide-icon-badge">🏢</div>
              <div>
                <div class="guide-card-title">6. Sites Manager</div>
                <div class="guide-card-subtitle">Project Setup & Budget Controls</div>
              </div>
            </div>
            <div class="guide-card-body">
              <ul>
                <li>Create and configure projects (e.g. City School, Commercial Plaza).</li>
                <li>Monitor approved project budgets against real-time cumulative expenses.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <!-- SECTION 4: COMMON MISTAKES & HOW TO AVOID THEM -->
      <div class="guide-section" id="guide-sec-mistakes">
        <div class="guide-section-header">
          <h2>
            <span>⚠️</span>
            <span>Section 4: Common Mistakes & How to Prevent Them</span>
          </h2>
          <span style="font-size: 12px; color: var(--t2); font-weight: 600;">Error Prevention Best Practices</span>
        </div>

        <div class="guide-comparison-grid">
          <!-- Comparison 1 -->
          <div class="guide-card" style="border-left: 4px solid #dc2626;">
            <div class="guide-card-title" style="color: #dc2626; display: flex; align-items: center; gap: 8px;">
              <span>❌</span>
              <span>Incorrect: The 400k Double-Entry Trap</span>
            </div>
            <div class="guide-card-body">
              <p>Entering an expense of 400,000 as a lump sum under Main Office, and then re-entering the same 400,000 in 3 parts (Commission 250k + Paint 3.1k + Office bills 146k) under the Site.</p>
              <div class="guide-alert-box danger" style="margin-top: 8px; font-size: 12px;">
                Result: Expenses double to 800,000, creating an artificial mismatch!
              </div>
            </div>
          </div>

          <!-- Fix 1 -->
          <div class="guide-card" style="border-left: 4px solid #059669;">
            <div class="guide-card-title" style="color: #059669; display: flex; align-items: center; gap: 8px;">
              <span>✅</span>
              <span>Correct: Single Site Entry with Head Office Funding</span>
            </div>
            <div class="guide-card-body">
              <p>If Head Office paid directly for a site expense, record it <strong>only once under the Site</strong> and set <em>"Paid From"</em> to <strong>[Site Name] Head Office</strong>.</p>
              <div class="guide-alert-box success" style="margin-top: 8px; font-size: 12px;">
                Result: Total expense remains exact, site cash never goes negative, and books stay balanced.
              </div>
            </div>
          </div>

          <!-- Comparison 2 -->
          <div class="guide-card" style="border-left: 4px solid #dc2626;">
            <div class="guide-card-title" style="color: #dc2626; display: flex; align-items: center; gap: 8px;">
              <span>❌</span>
              <span>Incorrect: Anonymous Cash In</span>
            </div>
            <div class="guide-card-body">
              <p>Receiving client or contract payments with "From Account" left blank and typing generic notes like "cash amad".</p>
              <div class="guide-alert-box danger" style="margin-top: 8px; font-size: 12px;">
                Result: The client's ledger never shows the payment, leaving their account balance incorrect.
              </div>
            </div>
          </div>

          <!-- Fix 2 -->
          <div class="guide-card" style="border-left: 4px solid #059669;">
            <div class="guide-card-title" style="color: #059669; display: flex; align-items: center; gap: 8px;">
              <span>✅</span>
              <span>Correct: Always Select Client / Customer Account</span>
            </div>
            <div class="guide-card-body">
              <p>Always pick the specific <strong>Customer or Partner Account</strong> from the <em>"From Account"</em> dropdown.</p>
              <div class="guide-alert-box success" style="margin-top: 8px; font-size: 12px;">
                Result: Automatically reduces client receivables and produces a clean, professional statement.
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    this.mainContainer.appendChild(wrapper);

    // Bind Button Events inside Guide
    wrapper.querySelector('#btn-guide-new-entry')?.addEventListener('click', () => {
      this.openNewEntryModal();
    });

    wrapper.querySelector('#btn-print-guide')?.addEventListener('click', () => {
      window.print();
    });

    // In-page smooth scroll navigation
    wrapper.querySelectorAll('.guide-nav-pill').forEach(btn => {
      btn.addEventListener('click', (e) => {
        wrapper.querySelectorAll('.guide-nav-pill').forEach(p => p.classList.remove('active'));
        e.currentTarget.classList.add('active');
        const targetId = e.currentTarget.getAttribute('data-target');
        const targetEl = wrapper.querySelector('#' + targetId);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  // =========================================================================
  // MODALS & CRUD HANDLERS
  // =========================================================================

  // Entry Modal (Add or Edit)
  openNewEntryModal(preselectedAccount = null) {
    this.openEntryFormModal('add', null, preselectedAccount);
  }

  openEditEntryModal(entryId) {
    const rawTx = store.getTransactionById(entryId);
    const entry = store.getEntryById(entryId);
    if (!entry && !rawTx) return;
    this.openEntryFormModal('edit', entry, null, rawTx);
  }

  openEntryFormModal(mode = 'add', existing = null, preselectedAccount = null, rawTx = null) {
    const sites = store.getSites();
    const workers = store.getWorkers('all');
    const isEdit = mode === 'edit' && (existing || rawTx);
    const tx = rawTx || (existing ? store.getTransactionById(existing.id) : null);

    // Determine entry mode: 'cash-in', 'cash-out', or 'transfer'
    let defaultType = 'cash-out';
    if (tx) {
      if (tx.type === 'income') defaultType = 'cash-in';
      else if (tx.type === 'transfer') defaultType = 'transfer';
      else defaultType = 'cash-out';
    } else if (existing) {
      if (existing.type === 'credit' && this.currentSite === 'main') defaultType = 'cash-in';
      else defaultType = 'cash-out';
    }

    const defaultDate = tx ? tx.date : (existing ? existing.date : (this.globalWorkingDate || getPakistanDate()));
    const defaultAmount = tx ? tx.amount : (existing ? existing.amount : '');
    const defaultParticular = tx ? tx.particular : (existing ? existing.description : '');
    const defaultRef = tx ? (tx.ref || '') : (existing ? (existing.ref || '') : '');
    let defaultSite = 'main';
    if (tx) {
      defaultSite = tx.siteId || tx.toSiteId || 'main';
    } else if (this.currentSite && this.currentSite !== 'all') {
      defaultSite = this.currentSite;
    } else if (sites[0]) {
      defaultSite = sites[0].id;
    }

    const defaultSiteObj = (defaultSite && defaultSite !== 'main') ? store.getSiteById(defaultSite) : null;
    const defaultSiteName = defaultSiteObj ? defaultSiteObj.name : '';

    let defaultHead = 'Material';
    if (tx) {
      defaultHead = tx.accountHead || (tx.type === 'income' ? (tx.revenueHead || '') : 'Material');
    } else if (preselectedAccount) {
      const allAccs = store.getAccounts('all');
      const matched = allAccs.find(a => a.id === preselectedAccount || a.name === preselectedAccount);
      if (matched) defaultHead = matched.name;
      else defaultHead = preselectedAccount;
    }

    // Determine location selector behavior based on current active scope
    const isMainScope = this.currentSite === 'main' && (!isEdit || (tx && tx.siteId === 'main'));
    const isSpecificSiteScope = this.currentSite !== 'all' && this.currentSite !== 'main';

    let defaultOutFromAcc = 'Cash In Hand (Site Office)';
    if (tx && tx.fromAccount) {
      defaultOutFromAcc = tx.fromAccount;
    } else if (isMainScope) {
      defaultOutFromAcc = 'Main Cash in Hand (Office Safe)';
    }

    let defaultFromAcc = (tx && tx.fromAccount) ? tx.fromAccount : (isMainScope ? 'Main Cash in Hand (Office Safe)' : 'Cash In Hand (Site Office)');
    const defaultToAcc = tx && tx.toAccount ? tx.toAccount : (isMainScope ? 'Main Cash in Hand (Office Safe)' : 'Cash In Hand (Site Office)');
    const defaultWorkerId = tx && tx.workerId ? tx.workerId : (workers[0] ? workers[0].id : '');
    const defaultIncHead = tx ? (tx.revenueHead || '') : '';

    const mainAccounts = store.getMainAccounts();
    const dynamicBankCash = mainAccounts
      .filter(a => isBankAccount(a.name, a.category) || isMainSafeAccount(a.name) || isCashSafeAccount(a.name) || (a.name && a.name.toLowerCase().includes('dasti')))
      .map(a => a.name);
    const bankCashAccounts = Array.from(new Set(['Main Cash in Hand (Office Safe)', ...dynamicBankCash]));
    const partnerCustomAccounts = mainAccounts
      .filter(a => !bankCashAccounts.includes(a.name))
      .map(a => a.name);
    const allBankCashAccounts = Array.from(new Set([...bankCashAccounts, ...partnerCustomAccounts, defaultFromAcc, defaultToAcc].filter(acc => {
      if (!acc) return false;
      if (isMainScope && (acc.toLowerCase().includes('site office') || acc.toLowerCase().includes('site cash'))) return false;
      return true;
    })));

    const isUrdu = this.currentLang === 'ur' || getLanguage() === 'ur';

    let outLocationHtml = '';
    if (isMainScope) {
      outLocationHtml = `
        <div class="form-group">
          <label class="form-label">${isUrdu ? 'خرچ کی جگہ / آفس' : 'Expense Location'}</label>
          <div style="height: 44px; display: flex; align-items: center; padding: 0 14px; background-color: var(--sf2); border: 1px solid var(--bd); border-radius: 10px; font-weight: 700; font-size: 13.5px; color: var(--tx);">
            🏛️ ${isUrdu ? 'مین / ہیڈ آفس (مستقل بلاک)' : 'Main / Head Office (Locked)'}
          </div>
          <input type="hidden" id="form-out-site" value="main" />
        </div>
      `;
    } else if (isSpecificSiteScope) {
      const curSiteObj = store.getSiteById(this.currentSite);
      outLocationHtml = `
        <div class="form-group">
          <label class="form-label">${isUrdu ? 'خرچ کی جگہ / تعمیراتی سائٹ' : 'Expense Location / Site'}</label>
          <div style="height: 44px; display: flex; align-items: center; padding: 0 14px; background-color: var(--sf2); border: 1px solid var(--bd); border-radius: 10px; font-weight: 700; font-size: 13.5px; color: var(--tx);">
            🏗️ ${escapeHtml(curSiteObj ? curSiteObj.name : 'Selected Site')}
          </div>
          <input type="hidden" id="form-out-site" value="${escapeHtml(this.currentSite)}" />
        </div>
      `;
    } else {
      outLocationHtml = `
        <div class="form-group">
          <label class="form-label">${isUrdu ? 'خرچ کی جگہ / تعمیراتی سائٹ' : 'Expense Location / Site'}</label>
          <select id="form-out-site" class="form-select">
            <option value="main" ${defaultSite === 'main' ? 'selected' : ''}>${isUrdu ? 'مین / ہیڈ آفس' : 'Main / Head Office'}</option>
            ${sites.map(s => `<option value="${s.id}" ${defaultSite === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
          </select>
        </div>
      `;
    }

    let inLocationHtml = '';
    if (isMainScope) {
      inLocationHtml = `
        <div class="form-group">
          <label class="form-label">${isUrdu ? 'متعلقہ لوکیشن / کھاتہ' : 'Associated Location'}</label>
          <div style="height: 44px; display: flex; align-items: center; padding: 0 14px; background-color: var(--sf2); border: 1px solid var(--bd); border-radius: 10px; font-weight: 700; font-size: 13.5px; color: var(--tx);">
            🏛️ ${isUrdu ? 'مین / ہیڈ آفس' : 'Main / Head Office'}
          </div>
          <input type="hidden" id="form-in-site" value="main" />
        </div>
      `;
    } else if (isSpecificSiteScope) {
      const curSiteObj = store.getSiteById(this.currentSite);
      inLocationHtml = `
        <div class="form-group">
          <label class="form-label">${isUrdu ? 'متعلقہ تعمیراتی سائٹ' : 'Associated Construction Site'}</label>
          <div style="height: 44px; display: flex; align-items: center; padding: 0 14px; background-color: var(--sf2); border: 1px solid var(--bd); border-radius: 10px; font-weight: 700; font-size: 13.5px; color: var(--tx);">
            🏗️ ${escapeHtml(curSiteObj ? curSiteObj.name : 'Selected Site')}
          </div>
          <input type="hidden" id="form-in-site" value="${escapeHtml(this.currentSite)}" />
        </div>
      `;
    } else {
      inLocationHtml = `
        <div class="form-group">
          <label class="form-label">${isUrdu ? 'متعلقہ تعمیراتی سائٹ / لوکیشن' : 'Associated Site / Location'}</label>
          <select id="form-in-site" class="form-select">
            <option value="main" ${defaultSite === 'main' ? 'selected' : ''}>${isUrdu ? 'مین / ہیڈ آفس' : 'Main / Head Office'}</option>
            ${sites.map(s => `<option value="${s.id}" ${defaultSite === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
          </select>
        </div>
      `;
    }

    let trfLocationHtml = `
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">${isUrdu ? 'کہاں سے (بھیجنے والی جگہ / سائٹ)' : 'Transfer From (Site / Office)'}</label>
          <select id="form-trf-from-site" class="form-select">
            <option value="main" ${(!tx && (!this.currentSite || this.currentSite === 'all' || this.currentSite === 'main')) || (tx && (tx.fromSiteId === 'main' || !tx.fromSiteId)) ? 'selected' : ''}>🏛️ ${isUrdu ? 'مین / ہیڈ آفس' : 'Main / Head Office'}</option>
            ${sites.map(s => `<option value="${s.id}" ${((!tx && this.currentSite === s.id) || (tx && tx.fromSiteId === s.id)) ? 'selected' : ''}>🏗️ ${escapeHtml(s.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">${isUrdu ? 'کہاں کو (وصول کنندہ جگہ / سائٹ)' : 'Transfer To (Destination Site / Office)'}</label>
          <select id="form-trf-to-site" class="form-select">
            <option value="main" ${(tx && tx.toSiteId === 'main') || (!tx && this.currentSite && this.currentSite !== 'main' && this.currentSite !== 'all') ? 'selected' : ''}>🏛️ ${isUrdu ? 'مین / ہیڈ آفس' : 'Main / Head Office'}</option>
            ${sites.map(s => `<option value="${s.id}" ${((tx && tx.toSiteId === s.id) || (!tx && (defaultSite === s.id || (this.currentSite === 'main' && sites[0]?.id === s.id)))) ? 'selected' : ''}>🏗️ ${escapeHtml(s.name)}</option>`).join('')}
          </select>
        </div>
      </div>
    `;

    this.modalContainer.innerHTML = `
      <div class="modal-overlay" id="entry-modal-overlay">
        <div class="modal-card" style="max-width: 760px; width: 95%;">
          <div class="modal-header">
            <h3>${isEdit ? (isUrdu ? 'کھاتہ اندراج میں ترمیم' : 'Edit Accounting Transaction') : (isUrdu ? 'نیا کھاتہ اندراج درج کریں' : 'Record Accounting Transaction')}</h3>
            <button class="modal-close-btn" id="modal-close">&times;</button>
          </div>
          <form id="entry-form">
            <div class="modal-body" style="padding: 22px 26px;">
              <!-- 3 WORKFLOW OPTIONS: CASH IN, CASH OUT, TRANSFER -->
              <div class="form-group" style="margin-bottom: 20px;">
                <label class="form-label">${isUrdu ? 'اندراج کی نوعیت' : 'Transaction Type'}</label>
                <div class="type-segmented-control" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;">
                  <button type="button" class="type-segment-btn ${defaultType === 'cash-in' ? 'active-credit' : ''}" id="seg-cash-in" style="padding: 12px 10px; font-size: 13.5px; font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 6px;">
                    <span style="font-size: 15px;">🟢</span>
                    <span>${isUrdu ? 'کیش اِن (Cash In)' : 'Cash In'}</span>
                  </button>
                  <button type="button" class="type-segment-btn ${defaultType === 'cash-out' ? 'active-debit' : ''}" id="seg-cash-out" style="padding: 12px 10px; font-size: 13.5px; font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 6px;">
                    <span style="font-size: 15px;">🔴</span>
                    <span>${isUrdu ? 'کیش آؤٹ (Cash Out)' : 'Cash Out'}</span>
                  </button>
                  <button type="button" class="type-segment-btn ${defaultType === 'transfer' ? 'active-transfer' : ''}" id="seg-transfer" style="padding: 12px 10px; font-size: 13.5px; font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 6px;">
                    <span style="font-size: 15px;">🔄</span>
                    <span>${isUrdu ? 'ٹرانسفر (Transfer)' : 'Transfer'}</span>
                  </button>
                </div>
              </div>

              <!-- Date & Amount (Always visible) -->
              <div class="form-row" style="margin-bottom: 16px;">
                <div class="form-group">
                  <label class="form-label">${isUrdu ? 'تاریخ' : 'Date'}</label>
                  <input type="date" id="form-date" class="form-input" value="${defaultDate}" required />
                </div>
                <div class="form-group">
                  <label class="form-label">${isUrdu ? 'رقم (روپے)' : 'Amount (PKR)'}</label>
                  <input type="number" id="form-amount" class="form-input" placeholder="0" min="0" step="any" value="${defaultAmount}" required />
                </div>
              </div>

              <!-- CASH IN FIELDS -->
              <div id="fields-cash-in" class="entry-subfields" style="${defaultType === 'cash-in' ? '' : 'display: none;'} margin-bottom: 16px;">
                <div class="form-row">
                  <div class="form-group">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                      <label class="form-label" style="margin-bottom: 0;">${isUrdu ? 'آمدن کا کھاتہ / کلائنٹ / پارٹنر (کہاں سے آئے)' : 'Revenue / Source Head (Received From)'}</label>
                      <button type="button" id="btn-quick-add-in-head" style="font-size: 11.5px; color: var(--primary); font-weight: 700; cursor: pointer; background: none; border: none; padding: 0;">+ ${isUrdu ? 'نیا کھاتہ شامل کریں' : 'Add Account Head'}</button>
                    </div>
                    <select id="form-in-head" class="form-select"></select>
                    <!-- Inline quick add box for Revenue Head -->
                    <div id="box-quick-add-in-head" style="display: none; margin-top: 8px; padding: 10px; background: var(--sf2); border: 1px dashed var(--bd); border-radius: 8px;">
                      <div style="font-size: 11.5px; font-weight: 700; margin-bottom: 6px; color: var(--tx);">${isUrdu ? 'نیا کھاتہ درج کریں:' : 'Enter New Account Head:'}</div>
                      <div style="display: flex; gap: 8px;">
                        <input type="text" id="input-quick-add-in-head" class="form-input" style="height: 38px; font-size: 13px;" placeholder="${isUrdu ? 'کھاتے کا نام لکھیں...' : 'Account name...'}" />
                        <button type="button" id="btn-save-quick-in-head" class="btn btn-sm btn-orange-hero" style="white-space: nowrap;">${isUrdu ? 'محفوظ کریں' : 'Save'}</button>
                        <button type="button" id="btn-cancel-quick-in-head" class="btn btn-sm btn-outline">${isUrdu ? 'منسوخ' : 'Cancel'}</button>
                      </div>
                    </div>
                  </div>
                  <div class="form-group">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                      <label class="form-label" style="margin-bottom: 0;">${isUrdu ? 'جمع شدہ کھاتہ (بینک / کیش سیف)' : 'Deposited To (Bank / Safe)'}</label>
                      <button type="button" id="btn-quick-add-in-to" style="font-size: 11.5px; color: var(--primary); font-weight: 700; cursor: pointer; background: none; border: none; padding: 0;">+ ${isUrdu ? 'نیا کھاتہ شامل کریں' : 'Add Account Head'}</button>
                    </div>
                    <select id="form-in-to" class="form-select"></select>
                    <!-- Inline quick add box for Deposited To -->
                    <div id="box-quick-add-in-to" style="display: none; margin-top: 8px; padding: 10px; background: var(--sf2); border: 1px dashed var(--bd); border-radius: 8px;">
                      <div style="font-size: 11.5px; font-weight: 700; margin-bottom: 6px; color: var(--tx);">${isUrdu ? 'نیا کھاتہ درج کریں:' : 'Enter New Account Head:'}</div>
                      <div style="display: flex; gap: 8px;">
                        <input type="text" id="input-quick-add-in-to" class="form-input" style="height: 38px; font-size: 13px;" placeholder="${isUrdu ? 'کھاتے کا نام لکھیں...' : 'Account name...'}" />
                        <button type="button" id="btn-save-quick-in-to" class="btn btn-sm btn-orange-hero" style="white-space: nowrap;">${isUrdu ? 'محفوظ کریں' : 'Save'}</button>
                        <button type="button" id="btn-cancel-quick-in-to" class="btn btn-sm btn-outline">${isUrdu ? 'منسوخ' : 'Cancel'}</button>
                      </div>
                    </div>
                  </div>
                </div>
                ${inLocationHtml}
              </div>

              <!-- TRANSFER FIELDS -->
              <div id="fields-transfer" class="entry-subfields" style="${defaultType === 'transfer' ? '' : 'display: none;'} margin-bottom: 16px;">
                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label">${isUrdu ? 'کہاں سے نکالے (ٹرانسفر شدہ کھاتہ)' : 'Transfer From (Sender Account)'}</label>
                    <select id="form-trf-from" class="form-select"></select>
                  </div>
                  <div class="form-group">
                    <label class="form-label">${isUrdu ? 'کہاں جمع کیے (وصول کنندہ کھاتہ)' : 'Transfer To (Recipient Account)'}</label>
                    <select id="form-trf-to" class="form-select"></select>
                  </div>
                </div>
                ${trfLocationHtml}
              </div>

              <!-- CASH OUT FIELDS -->
              <div id="fields-cash-out" class="entry-subfields" style="${defaultType === 'cash-out' ? '' : 'display: none;'}">
                <div class="form-row">
                  ${outLocationHtml}
                  <div class="form-group">
                    <label class="form-label">${isUrdu ? 'خرچے کا کھاتہ / مد' : 'Expense Head / Account'}</label>
                    <select id="form-out-head" class="form-select"></select>
                  </div>
                </div>

                <!-- Dynamic Worker Selection Row (only when Worker Wage selected) -->
                <div id="row-worker-select" class="form-row" style="${(defaultHead === 'Worker' || defaultHead === 'Worker Wage' || (tx && tx.workerId)) ? '' : 'display: none;'}">
                  <div class="form-group" style="width: 100%;">
                    <label class="form-label">${isUrdu ? 'رجسٹرڈ مزدور منتخب کریں' : 'Select Registered Worker'}</label>
                    <select id="form-out-worker" class="form-select">
                      ${workers.map(w => {
                        const ws = store.getSiteById(w.siteId);
                        return `<option value="${w.id}" data-site="${w.siteId || ''}" ${defaultWorkerId === w.id ? 'selected' : ''}>${escapeHtml(w.name)} (${w.role || 'Worker'}${ws ? ' - ' + ws.code : ''})</option>`;
                      }).join('')}
                    </select>
                  </div>
                </div>

                <div class="form-group">
                  <label class="form-label">${isUrdu ? 'ادائیگی کا ذریعہ (کہاں سے دیے)' : 'Paid From (Bank / Safe / Partner Account)'}</label>
                  <select id="form-out-from" class="form-select"></select>
                </div>
              </div>

              <!-- Particulars / Description (Always visible) -->
              <div class="form-group">
                <label class="form-label">${isUrdu ? 'تفصیل / وجہ اندراج' : 'Particulars / Description'}</label>
                <input type="text" id="form-desc" class="form-input" placeholder="${isUrdu ? 'مثلاً 100 بوری سیمنٹ، چیک ادائیگی، مزدور اجرت، کلائنٹ ایڈوانس' : 'e.g. Purchased 100 bags cement, Cheque payment, Worker wage, Client advance'}" value="${escapeHtml(defaultParticular)}" required />
              </div>

              <!-- Voucher / Cheque Ref (Always visible) -->
              <div class="form-group">
                <label class="form-label">${isUrdu ? 'واؤچر / چیک حوالہ نمبر (اختیاری)' : 'Voucher / Cheque Ref (Optional)'}</label>
                <input type="text" id="form-ref" class="form-input" placeholder="${isUrdu ? 'مثلاً VOU-105 یا چیک نمبر' : 'e.g. VOU-105, CHQ-99120'}" value="${escapeHtml(defaultRef)}" />
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-outline" id="modal-cancel">${isUrdu ? 'منسوخ' : 'Cancel'}</button>
              <button type="submit" class="btn btn-orange-hero">${isEdit ? (isUrdu ? 'اندراج تبدیل کریں' : 'Update Transaction') : (isUrdu ? 'اندراج محفوظ کریں' : 'Save Transaction')}</button>
            </div>
          </form>
        </div>
      </div>
    `;

    const initialOutSite = isMainScope ? 'main' : (isSpecificSiteScope ? this.currentSite : defaultSite);
    const initialInSite = isMainScope ? 'main' : (isSpecificSiteScope ? this.currentSite : defaultSite);
    const initialTrfFromSite = (!tx && (!this.currentSite || this.currentSite === 'all' || this.currentSite === 'main')) || (tx && (tx.fromSiteId === 'main' || !tx.fromSiteId)) ? 'main' : (tx ? tx.fromSiteId : this.currentSite);
    const initialTrfToSite = (tx && tx.toSiteId) ? tx.toSiteId : (this.currentSite && this.currentSite !== 'main' && this.currentSite !== 'all' ? 'main' : (sites[0]?.id || 'main'));

    const renderOutScopeDropdowns = (targetSiteId, selectedHead = '', selectedFrom = '') => {
      const isMain = targetSiteId === 'main';
      const outHeadSelect = document.getElementById('form-out-head');
      const outFromSelect = document.getElementById('form-out-from');
      if (!outHeadSelect || !outFromSelect) return;

      const allAccounts = store.getMainAccounts();
      const curSiteObj = store.getSiteById(targetSiteId);

      if (isMain) {
        const mainAccountsList = allAccounts.filter(a => (!a.siteId || a.siteId === 'main') && !a.name.toLowerCase().includes('site office') && !a.name.toLowerCase().includes('site cash'));
        const mainBanks = mainAccountsList.filter(a => isBankAccount(a.name, a.category)).map(a => a.name);
        const mainHeads = mainAccountsList.filter(a => !isBankAccount(a.name, a.category) && !isMainSafeAccount(a.name)).map(a => a.name);
        const mainPartners = mainHeads;

        const standardMain = ['Office Admin', 'Miscellaneous Expenses', 'Transfer to Site', 'Other'];
        let headHtml = `
          <optgroup label="${isUrdu ? 'مین آفس اخراجات' : 'Head Office Expense Heads'}">
            <option value="Office Admin" ${selectedHead === 'Office Admin' ? 'selected' : ''}>${isUrdu ? 'آفس ایڈمنسٹریشن اور یوٹیلٹی بلز' : 'Office Admin & Utility'}</option>
            <option value="Miscellaneous Expenses" ${selectedHead === 'Miscellaneous Expenses' ? 'selected' : ''}>${isUrdu ? 'متفرق اخراجات (Miscellaneous Expenses)' : 'Miscellaneous Expenses'}</option>
            <option value="Transfer to Site" ${selectedHead === 'Transfer to Site' ? 'selected' : ''}>${isUrdu ? 'سائٹ کو رقم کی منتقلی (Transfer to Site)' : 'Transfer to Site'}</option>
            <option value="Other" ${selectedHead === 'Other' ? 'selected' : ''}>${isUrdu ? 'دیگر اخراجات' : 'Other Expenses'}</option>
          </optgroup>
        `;
        const customOnly = mainHeads.filter(h => !standardMain.includes(h));
        if (customOnly.length > 0) {
          headHtml += `
            <optgroup label="${isUrdu ? 'مین کسٹم کھاتے و پارٹنرز' : 'Main Custom & Partner Accounts'}">
              ${customOnly.map(h => `<option value="${escapeHtml(h)}" ${selectedHead === h ? 'selected' : ''}>👤 ${escapeHtml(h)}</option>`).join('')}
            </optgroup>
          `;
        }
        if (selectedHead && !standardMain.includes(selectedHead) && !customOnly.includes(selectedHead)) {
          headHtml += `<option value="${escapeHtml(selectedHead)}" selected>${escapeHtml(selectedHead)}</option>`;
        }
        outHeadSelect.innerHTML = headHtml;

        let fromHtml = `
          <optgroup label="${isUrdu ? 'مین کیش سیف' : 'Main Cash Safe'}">
            <option value="Main Cash in Hand (Office Safe)" ${selectedFrom === 'Main Cash in Hand (Office Safe)' || !selectedFrom ? 'selected' : ''}>🏛️ Main Cash in Hand (Office Safe)</option>
          </optgroup>
        `;
        if (mainBanks.length > 0) {
          fromHtml += `
            <optgroup label="${isUrdu ? 'بینک کھاتے' : 'Bank Accounts'}">
              ${mainBanks.map(b => `<option value="${escapeHtml(b)}" ${selectedFrom === b ? 'selected' : ''}>🏦 ${escapeHtml(b)}</option>`).join('')}
            </optgroup>
          `;
        }
        if (mainPartners.length > 0) {
          fromHtml += `
            <optgroup label="${isUrdu ? 'پارٹنرز و کسٹم کھاتے' : 'Partner & Custom Accounts'}">
              ${mainPartners.map(p => `<option value="${escapeHtml(p)}" ${selectedFrom === p ? 'selected' : ''}>👤 ${escapeHtml(p)}</option>`).join('')}
            </optgroup>
          `;
        }
        if (selectedFrom && selectedFrom !== 'Main Cash in Hand (Office Safe)' && !mainBanks.includes(selectedFrom) && !mainPartners.includes(selectedFrom) && !selectedFrom.toLowerCase().includes('site office')) {
          fromHtml += `<option value="${escapeHtml(selectedFrom)}" selected>${escapeHtml(selectedFrom)}</option>`;
        }
        outFromSelect.innerHTML = fromHtml;
      } else {
        const siteAccounts = allAccounts.filter(a => a.siteId === targetSiteId);
        const siteCustomHeads = siteAccounts.filter(a => !isCashSafeAccount(a.name));
        const siteHoAccs = siteAccounts.filter(a => {
          const cat = (a.category || '').toLowerCase();
          const nm = (a.name || '').toLowerCase();
          return cat.includes('head office') || cat.includes('liability') || nm.includes('head office');
        }).map(a => a.name);

        const standardSite = ['Material', 'Labour', 'Worker Wage', 'Transport', 'Contractor', 'Other'];
        let headHtml = `
          <optgroup label="${isUrdu ? 'معیاری تعمیراتی کھاتے' : 'Standard Construction Heads'}">
            <option value="Material" ${selectedHead === 'Material' ? 'selected' : ''}>${isUrdu ? 'مٹیریل (سیمنٹ، سریا، اینٹیں، ریت)' : 'Material (Cement, Steel, Bricks, Sand)'}</option>
            <option value="Labour" ${selectedHead === 'Labour' ? 'selected' : ''}>${isUrdu ? 'لیبر (ٹھیکیدار / لیبر گروپ)' : 'Labour (Contractor / Group Labour)'}</option>
            <option value="Worker Wage" ${selectedHead === 'Worker' || selectedHead === 'Worker Wage' ? 'selected' : ''}>${isUrdu ? 'مزدور دیہاڑی (Worker Wage)' : 'Worker Wage'}</option>
            <option value="Transport" ${selectedHead === 'Transport' ? 'selected' : ''}>${isUrdu ? 'ٹرانسپورٹ و کرایہ (ڈمپر، ٹرالی)' : 'Transport & Freight (Dumper, Trolley)'}</option>
            <option value="Contractor" ${selectedHead === 'Contractor' ? 'selected' : ''}>${isUrdu ? 'ٹھیکیدار (مشینری، شٹرنگ)' : 'Contractor (Machinery & shuttering)'}</option>
            <option value="Other" ${selectedHead === 'Other' ? 'selected' : ''}>${isUrdu ? 'دیگر اخراجات' : 'Other Expenses'}</option>
          </optgroup>
        `;
        if (siteCustomHeads.length > 0) {
          headHtml += `
            <optgroup label="${isUrdu ? 'سائٹ کے کسٹم کھاتہ جات' : 'Site Custom Account Heads'}">
              ${siteCustomHeads.map(a => `<option value="${escapeHtml(a.name)}" ${selectedHead === a.name ? 'selected' : ''}>${escapeHtml(a.name)} (${escapeHtml(a.category)})</option>`).join('')}
            </optgroup>
          `;
        }
        if (selectedHead && !standardSite.includes(selectedHead) && !siteCustomHeads.some(a => a.name === selectedHead)) {
          headHtml += `<option value="${escapeHtml(selectedHead)}" selected>${escapeHtml(selectedHead)}</option>`;
        }
        outHeadSelect.innerHTML = headHtml;

        let fromHtml = `
          <optgroup label="${isUrdu ? 'سائٹ کیش کھاتہ (Site Cash)' : 'Site Cash In Hand'}">
            <option value="Cash In Hand (Site Office)" ${selectedFrom === 'Cash In Hand (Site Office)' || !selectedFrom || selectedFrom === 'Main Cash in Hand (Office Safe)' ? 'selected' : ''}>💵 Cash In Hand (Site Office)</option>
            <option value="Cash in Hand" ${selectedFrom === 'Cash in Hand' ? 'selected' : ''}>💵 Cash in Hand</option>
          </optgroup>
        `;
        const siteOtherAccs = siteAccounts.filter(a => !isCashSafeAccount(a.name)).map(a => a.name);
        if (siteOtherAccs.length > 0) {
          fromHtml += `
            <optgroup label="${isUrdu ? 'سائٹ کے کھاتہ جات' : 'Site Accounts'}">
              ${siteOtherAccs.map(h => `<option value="${escapeHtml(h)}" ${selectedFrom === h ? 'selected' : ''}>📋 ${escapeHtml(h)}</option>`).join('')}
            </optgroup>
          `;
        } else if (curSiteObj) {
          fromHtml += `
            <optgroup label="${isUrdu ? 'سائٹ کے کھاتہ جات' : 'Site Accounts'}">
              <option value="${escapeHtml(curSiteObj.name)} Head Office" ${selectedFrom === `${curSiteObj.name} Head Office` ? 'selected' : ''}>📋 ${escapeHtml(curSiteObj.name)} Head Office</option>
            </optgroup>
          `;
        }
        outFromSelect.innerHTML = fromHtml;
      }

      const rowWorker = document.getElementById('row-worker-select');
      if (rowWorker) {
        rowWorker.style.display = (outHeadSelect.value === 'Worker Wage' || outHeadSelect.value === 'Worker') ? 'block' : 'none';
      }
      if (this.outHeadSearchable) {
        this.outHeadSearchable.refresh();
      }
      if (this.outFromSearchable) {
        this.outFromSearchable.refresh();
      }
    };

    const renderInScopeDropdowns = (targetSiteId, selectedHead = '', selectedTo = '') => {
      const isMain = targetSiteId === 'main';
      const inHeadSelect = document.getElementById('form-in-head');
      const inToSelect = document.getElementById('form-in-to');
      if (!inHeadSelect || !inToSelect) return;

      const allAccounts = store.getMainAccounts();

      if (isMain) {
        const mainAccountsList = allAccounts.filter(a => (!a.siteId || a.siteId === 'main') && !a.name.toLowerCase().includes('site office') && !a.name.toLowerCase().includes('site cash'));
        const mainBanks = mainAccountsList.filter(a => isBankAccount(a.name, a.category)).map(a => a.name);
        const mainHeads = mainAccountsList.filter(a => !isBankAccount(a.name, a.category) && !isMainSafeAccount(a.name)).map(a => a.name);

        let headHtml = '';
        if (mainHeads.length > 0) {
          headHtml += `
            <optgroup label="${isUrdu ? 'پارٹنرز و کسٹم کھاتے' : 'Partners & Custom Accounts'}">
              ${mainHeads.map(a => `<option value="${escapeHtml(a)}" ${selectedHead === a ? 'selected' : ''}>👤 ${escapeHtml(a)}</option>`).join('')}
            </optgroup>
          `;
        }
        if (mainBanks.length > 0) {
          headHtml += `
            <optgroup label="${isUrdu ? 'بینک کھاتے' : 'Bank Accounts'}">
              ${mainBanks.map(b => `<option value="${escapeHtml(b)}" ${selectedHead === b ? 'selected' : ''}>🏦 ${escapeHtml(b)}</option>`).join('')}
            </optgroup>
          `;
        }
        headHtml += `
          <optgroup label="${isUrdu ? 'معیاری وصولیاں' : 'Standard Income Heads'}">
            <option value="Client / Project Payment" ${selectedHead === 'Client / Project Payment' ? 'selected' : ''}>${isUrdu ? 'کلائنٹ یا پروجیکٹ وصولی' : 'Client / Project Payment'}</option>
            <option value="Running Bill Payment" ${selectedHead === 'Running Bill Payment' ? 'selected' : ''}>${isUrdu ? 'رننگ بل وصولی (Running Bill)' : 'Running Bill Payment'}</option>
            <option value="Final Settlement" ${selectedHead === 'Final Settlement' ? 'selected' : ''}>${isUrdu ? 'فائنل سیٹلمنٹ (Final Settlement)' : 'Final Settlement'}</option>
            <option value="Other Inflow" ${selectedHead === 'Other Inflow' ? 'selected' : ''}>${isUrdu ? 'دیگر آمدن (Other Inflow)' : 'Other Inflow'}</option>
          </optgroup>
        `;
        if (selectedHead && !mainHeads.includes(selectedHead) && !mainBanks.includes(selectedHead) && !['Client / Project Payment', 'Running Bill Payment', 'Final Settlement', 'Other Inflow'].includes(selectedHead)) {
          headHtml += `<option value="${escapeHtml(selectedHead)}" selected>${escapeHtml(selectedHead)}</option>`;
        }
        inHeadSelect.innerHTML = headHtml;

        let toHtml = `
          <optgroup label="${isUrdu ? 'مین کیش سیف' : 'Main Cash Safe'}">
            <option value="Main Cash in Hand (Office Safe)" ${selectedTo === 'Main Cash in Hand (Office Safe)' || !selectedTo ? 'selected' : ''}>🏛️ Main Cash in Hand (Office Safe)</option>
          </optgroup>
        `;
        if (mainBanks.length > 0) {
          toHtml += `
            <optgroup label="${isUrdu ? 'بینک کھاتے' : 'Bank Accounts'}">
              ${mainBanks.map(b => `<option value="${escapeHtml(b)}" ${selectedTo === b ? 'selected' : ''}>🏦 ${escapeHtml(b)}</option>`).join('')}
            </optgroup>
          `;
        }
        if (mainHeads.length > 0) {
          toHtml += `
            <optgroup label="${isUrdu ? 'کسٹم و دیگر کھاتے' : 'Custom & Other Accounts'}">
              ${mainHeads.map(h => `<option value="${escapeHtml(h)}" ${selectedTo === h ? 'selected' : ''}>👤 ${escapeHtml(h)}</option>`).join('')}
            </optgroup>
          `;
        }
        if (selectedTo && selectedTo !== 'Main Cash in Hand (Office Safe)' && !mainBanks.includes(selectedTo) && !mainHeads.includes(selectedTo) && !selectedTo.toLowerCase().includes('site office')) {
          toHtml += `<option value="${escapeHtml(selectedTo)}" selected>${escapeHtml(selectedTo)}</option>`;
        }
        inToSelect.innerHTML = toHtml;
      } else {
        const siteAccounts = allAccounts.filter(a => a.siteId === targetSiteId);
        const siteCustomAccounts = siteAccounts.filter(a => !isCashSafeAccount(a.name));

        let headHtml = `
          <optgroup label="${isUrdu ? 'معیاری وصولیاں' : 'Standard Income Heads'}">
            <option value="Funds from Head Office" ${selectedHead === 'Funds from Head Office' || !selectedHead ? 'selected' : ''}>${isUrdu ? 'ہیڈ آفس سے فنڈز وصولی' : 'Funds from Head Office'}</option>
            <option value="Client / Project Payment" ${selectedHead === 'Client / Project Payment' ? 'selected' : ''}>${isUrdu ? 'کلائنٹ یا پروجیکٹ وصولی' : 'Client / Project Payment'}</option>
            <option value="Running Bill Payment" ${selectedHead === 'Running Bill Payment' ? 'selected' : ''}>${isUrdu ? 'رننگ بل وصولی (Running Bill)' : 'Running Bill Payment'}</option>
            <option value="Final Settlement" ${selectedHead === 'Final Settlement' ? 'selected' : ''}>${isUrdu ? 'فائنل سیٹلمنٹ (Final Settlement)' : 'Final Settlement'}</option>
            <option value="Other Inflow" ${selectedHead === 'Other Inflow' ? 'selected' : ''}>${isUrdu ? 'دیگر آمدن (Other Inflow)' : 'Other Inflow'}</option>
          </optgroup>
        `;
        if (siteCustomAccounts.length > 0) {
          headHtml += `
            <optgroup label="${isUrdu ? 'سائٹ کے کسٹم کھاتے' : 'Site Custom Accounts'}">
              ${siteCustomAccounts.map(a => `<option value="${escapeHtml(a.name)}" ${selectedHead === a.name ? 'selected' : ''}>📋 ${escapeHtml(a.name)}</option>`).join('')}
            </optgroup>
          `;
        }
        if (selectedHead && !siteCustomAccounts.some(a => a.name === selectedHead) && !['Funds from Head Office', 'Client / Project Payment', 'Running Bill Payment', 'Final Settlement', 'Other Inflow'].includes(selectedHead)) {
          headHtml += `<option value="${escapeHtml(selectedHead)}" selected>${escapeHtml(selectedHead)}</option>`;
        }
        inHeadSelect.innerHTML = headHtml;

        let toHtml = `
          <optgroup label="${isUrdu ? 'کیش کھاتے' : 'Cash Accounts'}">
            <option value="Cash In Hand (Site Office)" ${selectedTo === 'Cash In Hand (Site Office)' || !selectedTo ? 'selected' : ''}>💵 Cash In Hand (Site Office)</option>
            <option value="Cash in Hand" ${selectedTo === 'Cash in Hand' ? 'selected' : ''}>💵 Cash in Hand</option>
          </optgroup>
        `;
        if (siteCustomAccounts.length > 0) {
          toHtml += `
            <optgroup label="${isUrdu ? 'سائٹ کے کسٹم کھاتے' : 'Site Custom Accounts'}">
              ${siteCustomAccounts.map(a => `<option value="${escapeHtml(a.name)}" ${selectedTo === a.name ? 'selected' : ''}>📋 ${escapeHtml(a.name)}</option>`).join('')}
            </optgroup>
          `;
        }
        if (selectedTo && selectedTo !== 'Cash In Hand (Site Office)' && selectedTo !== 'Cash in Hand' && !siteCustomAccounts.some(a => a.name === selectedTo)) {
          toHtml += `<option value="${escapeHtml(selectedTo)}" selected>${escapeHtml(selectedTo)}</option>`;
        }
        inToSelect.innerHTML = toHtml;
      }
      if (this.inHeadSearchable) {
        this.inHeadSearchable.refresh();
      }
      if (this.inToSearchable) {
        this.inToSearchable.refresh();
      }
    };

    const renderTrfScopeDropdowns = (fromSiteId, toSiteId, selectedFrom = '', selectedTo = '') => {
      const trfFromSelect = document.getElementById('form-trf-from');
      const trfToSelect = document.getElementById('form-trf-to');
      if (!trfFromSelect || !trfToSelect) return;

      const allAccounts = store.getMainAccounts();
      const isFromMain = fromSiteId === 'main';
      const isToMain = toSiteId === 'main';

      if (isFromMain) {
        const mainAccountsList = allAccounts.filter(a => (!a.siteId || a.siteId === 'main') && !a.name.toLowerCase().includes('site office') && !a.name.toLowerCase().includes('site cash'));
        const mainBanks = mainAccountsList.filter(a => isBankAccount(a.name, a.category)).map(a => a.name);
        const mainPartners = mainAccountsList.filter(a => !isBankAccount(a.name, a.category) && !isMainSafeAccount(a.name)).map(a => a.name);

        let fromHtml = `
          <optgroup label="${isUrdu ? 'مین کیش سیف' : 'Main Cash Safe'}">
            <option value="Main Cash in Hand (Office Safe)" ${selectedFrom === 'Main Cash in Hand (Office Safe)' || !selectedFrom ? 'selected' : ''}>🏛️ Main Cash in Hand (Office Safe)</option>
          </optgroup>
        `;
        if (mainBanks.length > 0) {
          fromHtml += `
            <optgroup label="${isUrdu ? 'بینک کھاتے' : 'Bank Accounts'}">
              ${mainBanks.map(b => `<option value="${escapeHtml(b)}" ${selectedFrom === b ? 'selected' : ''}>🏦 ${escapeHtml(b)}</option>`).join('')}
            </optgroup>
          `;
        }
        if (mainPartners.length > 0) {
          fromHtml += `
            <optgroup label="${isUrdu ? 'پارٹنرز و کسٹم کھاتے' : 'Partner & Custom Accounts'}">
              ${mainPartners.map(p => `<option value="${escapeHtml(p)}" ${selectedFrom === p ? 'selected' : ''}>👤 ${escapeHtml(p)}</option>`).join('')}
            </optgroup>
          `;
        }
        trfFromSelect.innerHTML = fromHtml;
      } else {
        trfFromSelect.innerHTML = `
          <option value="Cash In Hand (Site Office)" ${selectedFrom === 'Cash In Hand (Site Office)' || !selectedFrom ? 'selected' : ''}>💵 Cash In Hand (Site Office)</option>
          <option value="Cash in Hand" ${selectedFrom === 'Cash in Hand' ? 'selected' : ''}>💵 Cash in Hand</option>
        `;
      }

      if (isToMain) {
        const mainAccountsList = allAccounts.filter(a => (!a.siteId || a.siteId === 'main') && !a.name.toLowerCase().includes('site office') && !a.name.toLowerCase().includes('site cash'));
        const mainBanks = mainAccountsList.filter(a => isBankAccount(a.name, a.category)).map(a => a.name);
        const mainCustom = mainAccountsList.filter(a => !isBankAccount(a.name, a.category) && !isMainSafeAccount(a.name)).map(a => a.name);

        let toHtml = `
          <optgroup label="${isUrdu ? 'مین کیش سیف' : 'Main Cash Safe'}">
            <option value="Main Cash in Hand (Office Safe)" ${selectedTo === 'Main Cash in Hand (Office Safe)' || !selectedTo ? 'selected' : ''}>🏛️ Main Cash in Hand (Office Safe)</option>
          </optgroup>
        `;
        if (mainBanks.length > 0) {
          toHtml += `
            <optgroup label="${isUrdu ? 'بینک کھاتے' : 'Bank Accounts'}">
              ${mainBanks.map(b => `<option value="${escapeHtml(b)}" ${selectedTo === b ? 'selected' : ''}>🏦 ${escapeHtml(b)}</option>`).join('')}
            </optgroup>
          `;
        }
        if (mainCustom.length > 0) {
          toHtml += `
            <optgroup label="${isUrdu ? 'پارٹنرز و کسٹم کھاتے' : 'Partner & Custom Accounts'}">
              ${mainCustom.map(p => `<option value="${escapeHtml(p)}" ${selectedTo === p ? 'selected' : ''}>👤 ${escapeHtml(p)}</option>`).join('')}
            </optgroup>
          `;
        }
        if (selectedTo && selectedTo !== 'Main Cash in Hand (Office Safe)' && !mainBanks.includes(selectedTo) && !mainCustom.includes(selectedTo) && !selectedTo.toLowerCase().includes('site office')) {
          toHtml += `<option value="${escapeHtml(selectedTo)}" selected>${escapeHtml(selectedTo)}</option>`;
        }
        trfToSelect.innerHTML = toHtml;
      } else {
        const siteAccounts = allAccounts.filter(a => a.siteId === toSiteId);
        const siteCustomAccounts = siteAccounts.filter(a => !isCashSafeAccount(a.name));

        let toHtml = `
          <optgroup label="${isUrdu ? 'سائٹ کیش کھاتہ (Site Cash)' : 'Site Cash In Hand'}">
            <option value="Cash In Hand (Site Office)" ${selectedTo === 'Cash In Hand (Site Office)' || !selectedTo ? 'selected' : ''}>💵 Cash In Hand (Site Office)</option>
            <option value="Cash in Hand" ${selectedTo === 'Cash in Hand' ? 'selected' : ''}>💵 Cash in Hand</option>
          </optgroup>
        `;
        if (siteCustomAccounts.length > 0) {
          toHtml += `
            <optgroup label="${isUrdu ? 'سائٹ کے کسٹم کھاتے' : 'Site Custom Accounts'}">
              ${siteCustomAccounts.map(a => `<option value="${escapeHtml(a.name)}" ${selectedTo === a.name ? 'selected' : ''}>📋 ${escapeHtml(a.name)}</option>`).join('')}
            </optgroup>
          `;
        }
        if (selectedTo && selectedTo !== 'Cash In Hand (Site Office)' && selectedTo !== 'Cash in Hand' && !siteCustomAccounts.some(a => a.name === selectedTo)) {
          toHtml += `<option value="${escapeHtml(selectedTo)}" selected>${escapeHtml(selectedTo)}</option>`;
        }
        trfToSelect.innerHTML = toHtml;
      }
      if (this.trfFromSearchable) {
        this.trfFromSearchable.refresh();
      }
      if (this.trfToSearchable) {
        this.trfToSearchable.refresh();
      }
    };

    renderOutScopeDropdowns(initialOutSite, defaultHead, defaultOutFromAcc);
    renderInScopeDropdowns(initialInSite, defaultIncHead, defaultToAcc);
    renderTrfScopeDropdowns(initialTrfFromSite, initialTrfToSite, defaultFromAcc, defaultToAcc);

    this.outHeadSearchable = setupSearchableSelect(document.getElementById('form-out-head'), {
      placeholder: isUrdu ? '🔍 کھاتہ تلاش کریں...' : '🔍 Type to search head...',
      noResultsText: isUrdu ? 'کوئی کھاتہ نہیں ملا' : 'No matching accounts found'
    });

    this.outFromSearchable = setupSearchableSelect(document.getElementById('form-out-from'), {
      placeholder: isUrdu ? '🔍 ادائیگی کا کھاتہ تلاش کریں...' : '🔍 Type to search paid from...',
      noResultsText: isUrdu ? 'کوئی کھاتہ نہیں ملا' : 'No matching accounts found'
    });

    this.inHeadSearchable = setupSearchableSelect(document.getElementById('form-in-head'), {
      placeholder: isUrdu ? '🔍 آمدن کا کھاتہ تلاش کریں...' : '🔍 Type to search revenue head...',
      noResultsText: isUrdu ? 'کوئی کھاتہ نہیں ملا' : 'No matching accounts found'
    });

    this.inToSearchable = setupSearchableSelect(document.getElementById('form-in-to'), {
      placeholder: isUrdu ? '🔍 جمع شدہ کھاتہ تلاش کریں...' : '🔍 Type to search deposited to...',
      noResultsText: isUrdu ? 'کوئی کھاتہ نہیں ملا' : 'No matching accounts found'
    });

    this.trfFromSearchable = setupSearchableSelect(document.getElementById('form-trf-from'), {
      placeholder: isUrdu ? '🔍 بھیجنے والا کھاتہ تلاش کریں...' : '🔍 Type to search sender account...',
      noResultsText: isUrdu ? 'کوئی کھاتہ نہیں ملا' : 'No matching accounts found'
    });

    this.trfToSearchable = setupSearchableSelect(document.getElementById('form-trf-to'), {
      placeholder: isUrdu ? '🔍 وصول کنندہ کھاتہ تلاش کریں...' : '🔍 Type to search recipient account...',
      noResultsText: isUrdu ? 'کوئی کھاتہ نہیں ملا' : 'No matching accounts found'
    });

    const form = document.getElementById('entry-form');
    const overlay = document.getElementById('entry-modal-overlay');
    const closeBtn = document.getElementById('modal-close');
    const cancelBtn = document.getElementById('modal-cancel');

    let currentType = defaultType;

    const setEntryType = (type) => {
      currentType = type;
      const btnIn = document.getElementById('seg-cash-in');
      const btnOut = document.getElementById('seg-cash-out');
      const btnTrf = document.getElementById('seg-transfer');
      const boxIn = document.getElementById('fields-cash-in');
      const boxOut = document.getElementById('fields-cash-out');
      const boxTrf = document.getElementById('fields-transfer');

      if (btnIn) btnIn.className = (type === 'cash-in') ? 'type-segment-btn active-credit' : 'type-segment-btn';
      if (btnOut) btnOut.className = (type === 'cash-out') ? 'type-segment-btn active-debit' : 'type-segment-btn';
      if (btnTrf) btnTrf.className = (type === 'transfer') ? 'type-segment-btn active-transfer' : 'type-segment-btn';

      if (boxIn) boxIn.style.display = (type === 'cash-in') ? 'block' : 'none';
      if (boxOut) boxOut.style.display = (type === 'cash-out') ? 'block' : 'none';
      if (boxTrf) boxTrf.style.display = (type === 'transfer') ? 'block' : 'none';
    };

    document.getElementById('seg-cash-in')?.addEventListener('click', () => setEntryType('cash-in'));
    document.getElementById('seg-cash-out')?.addEventListener('click', () => setEntryType('cash-out'));
    document.getElementById('seg-transfer')?.addEventListener('click', () => setEntryType('transfer'));

    document.getElementById('form-out-head')?.addEventListener('change', (e) => {
      const rowWorker = document.getElementById('row-worker-select');
      if (rowWorker) {
        rowWorker.style.display = (e.target.value === 'Worker Wage' || e.target.value === 'Worker') ? 'block' : 'none';
      }
    });

    document.getElementById('form-out-worker')?.addEventListener('change', (e) => {
      const opt = e.target.selectedOptions[0];
      const sId = opt?.getAttribute('data-site');
      if (sId) {
        const siteSelect = document.getElementById('form-out-site');
        if (siteSelect) {
          siteSelect.value = sId;
          siteSelect.dispatchEvent(new Event('change'));
        }
      }
    });

    document.getElementById('form-out-site')?.addEventListener('change', (e) => {
      renderOutScopeDropdowns(e.target.value);
    });
    document.getElementById('form-in-site')?.addEventListener('change', (e) => {
      renderInScopeDropdowns(e.target.value);
    });
    document.getElementById('form-trf-from-site')?.addEventListener('change', (e) => {
      const fromS = e.target.value;
      const toS = document.getElementById('form-trf-to-site')?.value || 'main';
      renderTrfScopeDropdowns(fromS, toS, document.getElementById('form-trf-from')?.value, document.getElementById('form-trf-to')?.value);
    });
    document.getElementById('form-trf-to-site')?.addEventListener('change', (e) => {
      const toS = e.target.value;
      const fromS = document.getElementById('form-trf-from-site')?.value || 'main';
      renderTrfScopeDropdowns(fromS, toS, document.getElementById('form-trf-from')?.value, document.getElementById('form-trf-to')?.value);
    });

    // Quick Add Account Head handlers for Cash In
    const btnQuickHead = document.getElementById('btn-quick-add-in-head');
    const boxQuickHead = document.getElementById('box-quick-add-in-head');
    const inputQuickHead = document.getElementById('input-quick-add-in-head');
    const btnSaveQuickHead = document.getElementById('btn-save-quick-in-head');
    const btnCancelQuickHead = document.getElementById('btn-cancel-quick-in-head');

    btnQuickHead?.addEventListener('click', () => {
      if (!boxQuickHead) return;
      const isVisible = boxQuickHead.style.display !== 'none';
      boxQuickHead.style.display = isVisible ? 'none' : 'block';
      if (!isVisible && inputQuickHead) {
        inputQuickHead.value = '';
        inputQuickHead.focus();
      }
    });

    btnCancelQuickHead?.addEventListener('click', () => {
      if (boxQuickHead) boxQuickHead.style.display = 'none';
    });

    btnSaveQuickHead?.addEventListener('click', () => {
      const rawName = inputQuickHead?.value?.trim();
      if (!rawName) {
        alert(isUrdu ? 'برائے مہربانی کھاتے کا نام درج کریں۔' : 'Please enter an account name.');
        return;
      }
      const formInSiteEl = document.getElementById('form-in-site');
      const targetSiteId = formInSiteEl ? formInSiteEl.value : ((this.currentSite && this.currentSite !== 'all') ? this.currentSite : 'main');
      
      store.addAccount({
        name: rawName,
        category: 'Revenue',
        siteId: targetSiteId
      });

      this.showToast(isUrdu ? `کھاتہ "${rawName}" کامیابی سے بن گیا!` : `Account "${rawName}" created!`);
      if (boxQuickHead) boxQuickHead.style.display = 'none';
      
      renderInScopeDropdowns(targetSiteId, rawName, document.getElementById('form-in-to')?.value);
    });

    const btnQuickTo = document.getElementById('btn-quick-add-in-to');
    const boxQuickTo = document.getElementById('box-quick-add-in-to');
    const inputQuickTo = document.getElementById('input-quick-add-in-to');
    const btnSaveQuickTo = document.getElementById('btn-save-quick-in-to');
    const btnCancelQuickTo = document.getElementById('btn-cancel-quick-in-to');

    btnQuickTo?.addEventListener('click', () => {
      if (!boxQuickTo) return;
      const isVisible = boxQuickTo.style.display !== 'none';
      boxQuickTo.style.display = isVisible ? 'none' : 'block';
      if (!isVisible && inputQuickTo) {
        inputQuickTo.value = '';
        inputQuickTo.focus();
      }
    });

    btnCancelQuickTo?.addEventListener('click', () => {
      if (boxQuickTo) boxQuickTo.style.display = 'none';
    });

    btnSaveQuickTo?.addEventListener('click', () => {
      const rawName = inputQuickTo?.value?.trim();
      if (!rawName) {
        alert(isUrdu ? 'برائے مہربانی کھاتے کا نام درج کریں۔' : 'Please enter an account name.');
        return;
      }
      const formInSiteEl = document.getElementById('form-in-site');
      const targetSiteId = formInSiteEl ? formInSiteEl.value : ((this.currentSite && this.currentSite !== 'all') ? this.currentSite : 'main');
      
      store.addAccount({
        name: rawName,
        category: 'Asset',
        siteId: targetSiteId
      });

      this.showToast(isUrdu ? `کھاتہ "${rawName}" کامیابی سے بن گیا!` : `Account "${rawName}" created!`);
      if (boxQuickTo) boxQuickTo.style.display = 'none';
      
      renderInScopeDropdowns(targetSiteId, document.getElementById('form-in-head')?.value, rawName);
    });

    const closeModal = () => { 
      if (this.outHeadSearchable) { this.outHeadSearchable.destroy(); this.outHeadSearchable = null; }
      if (this.outFromSearchable) { this.outFromSearchable.destroy(); this.outFromSearchable = null; }
      if (this.inHeadSearchable) { this.inHeadSearchable.destroy(); this.inHeadSearchable = null; }
      if (this.inToSearchable) { this.inToSearchable.destroy(); this.inToSearchable = null; }
      if (this.trfFromSearchable) { this.trfFromSearchable.destroy(); this.trfFromSearchable = null; }
      if (this.trfToSearchable) { this.trfToSearchable.destroy(); this.trfToSearchable = null; }
      this.modalContainer.innerHTML = ''; 
    };

    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const date = document.getElementById('form-date').value;
      const amount = parseFloat(document.getElementById('form-amount').value);
      const particular = document.getElementById('form-desc').value.trim();
      const ref = document.getElementById('form-ref').value.trim();

      if (!date || isNaN(amount) || amount === 0 || !particular) {
        alert(isUrdu ? 'برائے مہربانی تاریخ، رقم اور تفصیل درج کریں۔' : 'Please fill in Date, Amount, and Particulars.');
        return;
      }

      if (currentType === 'transfer') {
        const fromAccount = document.getElementById('form-trf-from').value;
        const toAccount = document.getElementById('form-trf-to').value;
        const fromSiteId = document.getElementById('form-trf-from-site')?.value || 'main';
        const toSiteId = document.getElementById('form-trf-to-site')?.value || document.getElementById('form-trf-site')?.value || 'main';
        const siteId = toSiteId !== 'main' ? toSiteId : fromSiteId;

        if (fromAccount === toAccount && fromSiteId === toSiteId) {
          alert(isUrdu ? 'بھیجنے والا اور وصول کنندہ کھاتہ اور سائٹ دونوں ایک جیسی نہیں ہو سکتیں!' : 'Source and destination cannot be identical!');
          return;
        }

        if (isEdit && tx) {
          store.updateTransaction(tx.id, {
            type: 'transfer',
            fromSiteId,
            toSiteId,
            siteId,
            fromAccount,
            toAccount,
            date,
            amount,
            particular,
            ref
          });
          this.showToast(isUrdu ? 'ٹرانسفر اندراج کامیابی سے اپ ڈیٹ ہو گیا!' : 'Transfer transaction updated!');
        } else {
          const newTx = store.addTransaction({
            date,
            type: 'transfer',
            fromSiteId,
            toSiteId,
            siteId,
            fromAccount,
            toAccount,
            amount,
            particular,
            ref: ref || `TRF-${Math.floor(100 + Math.random() * 900)}`
          });
          if (newTx && newTx.id) {
            this.lastAddedEntryId = newTx.id;
            setTimeout(() => { this.lastAddedEntryId = null; }, 2500);
          }
          this.showToast(isUrdu ? 'ٹرانسفر اندراج کامیابی سے محفوظ ہو گیا!' : 'Transfer transaction saved!');
        }
      } else if (currentType === 'cash-in') {
        const inputHead = (document.getElementById('form-in-head').value || '').trim();
        let toAccount = document.getElementById('form-in-to').value;
        const formInSiteEl = document.getElementById('form-in-site');
        const selectedSite = formInSiteEl ? formInSiteEl.value : ((this.currentSite && this.currentSite !== 'all') ? this.currentSite : 'main');
        const siteId = (selectedSite && selectedSite !== 'all') ? selectedSite : 'main';

        if (siteId === 'main') {
          if (toAccount && (toAccount.toLowerCase().includes('site office') || toAccount.toLowerCase().includes('site cash'))) {
            toAccount = 'Main Cash in Hand (Office Safe)';
          }
        } else {
          if (toAccount && (toAccount === 'Main Cash in Hand (Office Safe)' || isMainSafeAccount(toAccount))) {
            toAccount = 'Cash In Hand (Site Office)';
          }
        }

        const revenueHead = inputHead || particular || (isUrdu ? 'کیش آمدن' : 'Cash Inflow');

        if (isEdit && tx) {
          store.updateTransaction(tx.id, {
            type: 'income',
            siteId,
            toAccount,
            revenueHead,
            accountHead: revenueHead,
            date,
            amount,
            particular,
            ref
          });
          this.showToast(isUrdu ? 'کیش اِن اندراج کامیابی سے اپ ڈیٹ ہو گیا!' : 'Cash In transaction updated!');
        } else {
          const newTx = store.addTransaction({
            date,
            type: 'income',
            siteId,
            toAccount,
            revenueHead,
            accountHead: revenueHead,
            amount,
            particular,
            ref: ref || `RCPT-${Math.floor(100 + Math.random() * 900)}`
          });
          if (newTx && newTx.id) {
            this.lastAddedEntryId = newTx.id;
            setTimeout(() => { this.lastAddedEntryId = null; }, 2500);
          }
          this.showToast(isUrdu ? 'کیش اِن (آمدن) کامیابی سے محفوظ ہو گیا!' : 'Cash In transaction saved!');
        }
      } else {
        // cash-out
        let siteId = document.getElementById('form-out-site')?.value || (this.currentSite !== 'all' ? this.currentSite : 'main');
        if (isMainScope) siteId = 'main';
        const accountHead = document.getElementById('form-out-head').value;
        let fromAccount = document.getElementById('form-out-from').value;

        if (!accountHead) {
          alert(isUrdu ? 'برائے مہربانی خرچے کا کھاتہ منتخب کریں۔' : 'Please select an Expense Head.');
          return;
        }

        // Strict Main & Site isolation guard
        if (siteId === 'main') {
          if (fromAccount && (fromAccount.toLowerCase().includes('site office') || fromAccount.toLowerCase().includes('site cash'))) {
            fromAccount = 'Main Cash in Hand (Office Safe)';
          }
        } else {
          if (fromAccount && (fromAccount === 'Main Cash in Hand (Office Safe)' || isMainSafeAccount(fromAccount))) {
            fromAccount = 'Cash In Hand (Site Office)';
          }
        }

        const isTransferToSite = accountHead === 'Transfer to Site' || (siteId !== 'main' && accountHead.includes('Site Remittance'));
        const isWorker = accountHead === 'Worker Wage' || accountHead === 'Worker';

        if (isEdit && tx) {
          if (isTransferToSite) {
            store.updateTransaction(tx.id, {
              type: 'transfer',
              fromSiteId: 'main',
              toSiteId: siteId === 'main' ? (sites[0]?.id || '') : siteId,
              fromAccount,
              toAccount: 'Cash in Hand',
              date,
              amount,
              particular,
              ref
            });
          } else if (isWorker) {
            const workerId = document.getElementById('form-out-worker')?.value || null;
            const w = workerId ? store.getWorkerById(workerId) : null;
            store.updateTransaction(tx.id, {
              type: 'expense',
              siteId,
              accountHead: 'Worker',
              workerId,
              workerName: w ? w.name : (particular || 'Worker'),
              fromAccount,
              date,
              amount,
              particular,
              ref
            });
          } else {
            store.updateTransaction(tx.id, {
              type: 'expense',
              siteId,
              accountHead,
              fromAccount,
              date,
              amount,
              particular,
              ref
            });
          }
          this.showToast(isUrdu ? 'کیش آؤٹ اندراج کامیابی سے اپ ڈیٹ ہو گیا!' : 'Cash Out transaction updated!');
        } else {
          let newTx = null;
          if (isTransferToSite) {
            newTx = store.addTransaction({
              date,
              type: 'transfer',
              fromSiteId: 'main',
              toSiteId: siteId === 'main' ? (sites[0]?.id || '') : siteId,
              fromAccount,
              toAccount: 'Cash in Hand',
              amount,
              particular,
              ref: ref || `TRF-${Math.floor(100 + Math.random() * 900)}`
            });
          } else if (isWorker) {
            const workerId = document.getElementById('form-out-worker')?.value || null;
            newTx = store.addWorkerPayment({
              date,
              workerId,
              siteId,
              amount,
              note: particular
            });
          } else {
            newTx = store.addTransaction({
              date,
              type: 'expense',
              siteId,
              accountHead,
              fromAccount,
              amount,
              particular,
              ref: ref || `VOU-${Math.floor(100 + Math.random() * 900)}`
            });
          }
          if (newTx && newTx.id) {
            this.lastAddedEntryId = newTx.id;
            setTimeout(() => { this.lastAddedEntryId = null; }, 2500);
          }
          this.showToast(isUrdu ? 'کیش آؤٹ (خرچ) کامیابی سے محفوظ ہو گیا!' : 'Cash Out transaction saved!');
        }
      }

      // Tactile button tick feedback
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.innerHTML = `<span>✓ Saved</span>`;
        submitBtn.style.background = '#059669';
      }
      setTimeout(() => {
        closeModal();
        this.render();
      }, 750);
    });
  }

  confirmDeleteEntry(entryId) {
    const row = document.querySelector(`tr[data-entry-id="${entryId}"]`) || document.querySelector(`button[data-id="${entryId}"]`)?.closest('tr');
    if (row) {
      row.classList.add('row-deleting');
      setTimeout(() => {
        store.deleteEntry(entryId);
        this.showToast('Transaction deleted');
        this.render();
      }, 180);
    } else {
      store.deleteEntry(entryId);
      this.showToast('Transaction deleted');
      this.render();
    }
  }

  // Site Modal (Add or Edit)
  openSiteModal(mode = 'add', siteId = null) {
    const isEdit = mode === 'edit' && siteId;
    const site = isEdit ? store.getSiteById(siteId) : null;
    const isUrdu = this.currentLang === 'ur' || getLanguage() === 'ur';

    const defaultCode = isEdit ? site.code : `SITE-${String.fromCharCode(65 + store.getSites().length)}`;
    const defaultName = isEdit ? site.name : '';
    const defaultLoc = isEdit ? site.location : '';
    const defaultClient = isEdit ? site.client : '';
    const defaultBudget = isEdit && site.budget !== null && site.budget !== undefined ? site.budget : '';

    this.modalContainer.innerHTML = `
      <div class="modal-overlay" id="site-modal-overlay">
        <div class="modal-card">
          <div class="modal-header">
            <h3>${isEdit ? (isUrdu ? 'تعمیراتی سائٹ میں ترمیم' : 'Edit Construction Site') : (isUrdu ? 'نئی تعمیراتی سائٹ شامل کریں' : 'Add New Construction Site')}</h3>
            <button class="modal-close-btn" id="modal-close">&times;</button>
          </div>
          <form id="site-form">
            <div class="modal-body">
              <div style="background: rgba(5, 158, 222, 0.08); border: 1px solid rgba(5, 158, 222, 0.25); border-radius: 6px; padding: 10px 14px; font-size: 12px; color: var(--tx); margin-bottom: 12px;">
                <strong>${isUrdu ? 'اکاؤنٹنگ اصول:' : 'Accounting Rule:'}</strong> ${isUrdu ? 'سائٹس کا کوئی الگ بینک یا آمدن کھاتہ نہیں ہوتا۔ ہیڈ آفس رقم منتقل کرتا ہے اور سائٹ اخراجات کرتی ہے۔' : 'Sites have NO separate bank accounts or revenue. Head Office transfers funds and Site spends them on expenses.'}
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">${isUrdu ? 'سائٹ کوڈ' : 'Site Code'}</label>
                  <input type="text" id="site-code" class="form-input" placeholder="${isUrdu ? 'مثلاً SITE-D' : 'e.g. SITE-D'}" value="${escapeHtml(defaultCode)}" required />
                </div>
                <div class="form-group">
                  <label class="form-label">${isUrdu ? 'پروجیکٹ / سائٹ کا نام' : 'Project / Site Name'}</label>
                  <input type="text" id="site-name" class="form-input" placeholder="${isUrdu ? 'مثلاً سائٹ ڈی - ایئرپورٹ روڈ پلازہ' : 'e.g. Site D - Airport Road Plaza'}" value="${escapeHtml(defaultName)}" required />
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">${isUrdu ? 'پروجیکٹ بجٹ (روپے)' : 'Project Budget (PKR)'} <span style="font-size: 11px; color: var(--t2);">${isUrdu ? '(صرف معلومات کے لیے)' : '(Information Only)'}</span></label>
                <input type="number" id="site-budget" class="form-input" placeholder="0" step="any" value="${defaultBudget}" />
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">${isUrdu ? 'مقام / پتہ' : 'Location / Address'}</label>
                  <input type="text" id="site-loc" class="form-input" placeholder="${isUrdu ? 'مثلاً ایئرپورٹ روڈ، بہاولپور' : 'e.g. Airport Road, Bahawalpur'}" value="${escapeHtml(defaultLoc)}" />
                </div>
                <div class="form-group">
                  <label class="form-label">${isUrdu ? 'کلائنٹ / ڈویلپر' : 'Client / Developer'}</label>
                  <input type="text" id="site-client" class="form-input" placeholder="${isUrdu ? 'مثلاً الرحمان ہولڈنگز' : 'e.g. Al-Rehman Infra Holdings'}" value="${escapeHtml(defaultClient)}" />
                </div>
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-outline" id="modal-cancel">${isUrdu ? 'منسوخ' : 'Cancel'}</button>
              <button type="submit" class="btn btn-orange-hero">${isEdit ? (isUrdu ? 'سائٹ اپ ڈیٹ کریں' : 'Update Site') : (isUrdu ? 'سائٹ بنائیں' : 'Create Site')}</button>
            </div>
          </form>
        </div>
      </div>
    `;

    const form = document.getElementById('site-form');
    const overlay = document.getElementById('site-modal-overlay');
    const closeBtn = document.getElementById('modal-close');
    const cancelBtn = document.getElementById('modal-cancel');

    const closeModal = () => { this.modalContainer.innerHTML = ''; };

    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const rawCode = document.getElementById('site-code').value.trim();
      const code = rawCode || (isEdit ? site.code : `SITE-${String.fromCharCode(65 + store.getSites().length)}`);
      const name = document.getElementById('site-name').value.trim() || `Site ${code}`;
      const location = document.getElementById('site-loc').value.trim();
      const client = document.getElementById('site-client').value.trim();
      const rawBudget = document.getElementById('site-budget').value.trim();
      const budget = rawBudget !== '' ? parseFloat(rawBudget) : 0;

      const payload = { code, name, location, client, budget };

      if (isEdit) {
        store.updateSite(site.id, payload);
        this.showToast(isUrdu ? 'سائٹ کامیابی سے اپ ڈیٹ ہو گئی!' : 'Site updated successfully!');
      } else {
        const newSite = store.addSite(payload);
        this.showToast(isUrdu ? `سائٹ ${newSite.code} کیش بک اور لیجر کے ساتھ بن گئی!` : `Site ${newSite.code} created with separate Cash Book & Ledger!`);
      }

      this.populateSiteDropdown();
      closeModal();
      this.render();
    });
  }

  confirmDeleteSite(siteId) {
    const site = store.getSiteById(siteId);
    if (!site) return;

    store.deleteSite(siteId);
    if (this.currentSite === siteId) {
      this.currentSite = 'all';
      try { sessionStorage.setItem('summit_active_site', 'all'); } catch (e) {}
    }
    this.populateSiteDropdown();
    this.showToast(`Site "${site.name}" deleted and accounting records updated`);
    this.render();
  }

  // Account Modal
  openNewAccountModal() {
    this.openAccountModal('add');
  }

  openAccountModal(mode = 'add', accountId = null) {
    const isEdit = mode === 'edit' && accountId;
    const existingAcc = isEdit ? store.getAccountById(accountId) : null;
    const sites = store.getSites();
    const isUrdu = this.currentLang === 'ur' || getLanguage() === 'ur';

    const title = isEdit 
      ? (isUrdu ? 'کھاتے کے ریکارڈ میں ترمیم' : 'Edit Account Head') 
      : (isUrdu ? 'نیا کھاتہ شامل کریں' : 'Add New Account Head');
    const submitBtnText = isEdit 
      ? (isUrdu ? 'تبدیلیاں محفوظ کریں' : 'Save Changes') 
      : (isUrdu ? 'کھاتہ بنائیں' : 'Create Account');
    const defaultName = existingAcc ? escapeHtml(existingAcc.name) : '';
    const defaultCategory = existingAcc ? existingAcc.category : 'Labour';
    const defaultSiteId = existingAcc ? (existingAcc.siteId || '') : (this.currentSite !== 'all' && this.currentSite !== 'main' ? this.currentSite : '');
    const defaultBal = existingAcc && existingAcc.openingBalance !== undefined ? Math.abs(existingAcc.openingBalance) : '';

    // Determine initial balanceType (Debit vs Credit)
    let currentBalanceType = 'debit';
    if (existingAcc) {
      if (existingAcc.balanceType) {
        currentBalanceType = existingAcc.balanceType;
      } else {
        const cat = (existingAcc.category || '').toLowerCase();
        const nm = (existingAcc.name || '').toLowerCase();
        if (Number(existingAcc.openingBalance) < 0) {
          currentBalanceType = 'debit';
        } else if (cat.includes('client') || cat.includes('revenue') || nm.includes('partner') || nm.includes('capital')) {
          currentBalanceType = 'credit';
        } else {
          currentBalanceType = 'debit';
        }
      }
    } else {
      currentBalanceType = (defaultCategory === 'Client' || defaultCategory === 'Revenue') ? 'credit' : 'debit';
    }

    this.modalContainer.innerHTML = `
      <div class="modal-overlay" id="acc-modal-overlay">
        <div class="modal-card" style="max-width: 520px;">
          <div class="modal-header">
            <h3>${title}</h3>
            <button class="modal-close-btn" id="modal-close">&times;</button>
          </div>
          <form id="acc-form">
            <div class="modal-body">
              <div class="form-group">
                <label class="form-label">${isUrdu ? 'کھاتے کا نام / عنوان' : 'Account Head Title'}</label>
                <input type="text" id="acc-name" class="form-input" placeholder="${isUrdu ? 'مثلاً الائیڈ بینک لمیٹڈ / میزان بینک / سیمنٹ سپلائر' : 'e.g. Allied Bank / Meezan Bank / Cement Supplier'}" value="${defaultName}" required />
              </div>

              <div class="form-group">
                <label class="form-label">${isUrdu ? 'کیٹیگری / کھاتے کی قسم' : 'Category / Account Head'}</label>
                <select id="acc-cat" class="form-select">
                  <option value="Labour" ${defaultCategory === 'Labour' ? 'selected' : ''}>${isUrdu ? 'لیبر اجرت اور روزانہ کام' : 'Labour Wages & Daily Work'}</option>
                  <option value="Material" ${defaultCategory === 'Material' ? 'selected' : ''}>${isUrdu ? 'تعمیراتی میٹریل اور سپلائرز (سیمنٹ، سریا، اینٹیں وغیرہ)' : 'Material & Suppliers (Cement, Steel, Bricks, etc.)'}</option>
                  <option value="Transport" ${defaultCategory === 'Transport' ? 'selected' : ''}>${isUrdu ? 'ٹرانسپورٹ اور لاجسٹکس' : 'Transport & Logistics'}</option>
                  <option value="Contractor" ${defaultCategory === 'Contractor' ? 'selected' : ''}>${isUrdu ? 'ٹھیکیدار اور مشینری کرایہ' : 'Contractor & Equipment Rental'}</option>
                  <option value="Bank" ${defaultCategory === 'Bank' ? 'selected' : ''}>${isUrdu ? 'بینک اکاؤنٹ (Bank Account)' : 'Bank Account'}</option>
                  <option value="Imprest" ${defaultCategory === 'Imprest' ? 'selected' : ''}>${isUrdu ? 'امپریسٹ / پیٹی کیش' : 'Imprest / Petty Cash'}</option>
                  <option value="Client" ${defaultCategory === 'Client' ? 'selected' : ''}>${isUrdu ? 'کلائنٹ کنٹریکٹ ایڈوانس اور وصولیاں' : 'Client Contract Advances & Receipts'}</option>
                  <option value="Office Admin" ${defaultCategory === 'Office Admin' ? 'selected' : ''}>${isUrdu ? 'آفس ایڈمنسٹریشن اور یوٹیلٹی بلز' : 'Office Administration & Utility'}</option>
                  <option value="Other" ${defaultCategory === 'Other' ? 'selected' : ''}>${isUrdu ? 'دیگر کھاتے' : 'Other Accounts'}</option>
                </select>
              </div>

              <!-- ACCOUNT NATURE (DEBIT / CREDIT) BUTTON TOGGLE -->
              <div class="form-group" style="margin-bottom: 16px;">
                <label class="form-label" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                  <span>${isUrdu ? 'کھاتے کی نوعیت (اکاؤنٹ کس سائیڈ پر بڑھے گا؟)' : 'Account Nature (Increases On)'} <span style="color: var(--dn, #E11D48);">*</span></span>
                  <span id="acc-nature-badge" style="font-size: 11px; padding: 3px 9px; border-radius: 6px; font-weight: 700; background: ${currentBalanceType === 'debit' ? 'rgba(5, 158, 222, 0.15)' : 'rgba(22, 163, 74, 0.15)'}; color: ${currentBalanceType === 'debit' ? 'var(--ac-ink, #0376B0)' : 'var(--up, #16A34A)'};">
                    ${currentBalanceType === 'debit' ? (isUrdu ? 'ڈیبٹ میں اضافہ (Debit / Dr)' : 'Increases on Debit (Dr)') : (isUrdu ? 'کریڈٹ میں اضافہ (Credit / Cr)' : 'Increases on Credit (Cr)')}
                  </span>
                </label>
                <div class="account-nature-selector" style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                  <button type="button" id="btn-nature-debit" class="nature-toggle-btn" style="display: flex; flex-direction: column; align-items: flex-start; text-align: left; padding: 12px 14px; border-radius: 12px; cursor: pointer; transition: all 0.2s ease; border: 2px solid ${currentBalanceType === 'debit' ? 'var(--ac, #059EDE)' : 'var(--bd)'}; background: ${currentBalanceType === 'debit' ? 'rgba(5, 158, 222, 0.10)' : 'var(--sf)'}; color: var(--tx);">
                    <div style="display: flex; align-items: center; justify-content: space-between; width: 100%;">
                      <span style="font-size: 13.5px; font-weight: 700; color: ${currentBalanceType === 'debit' ? 'var(--ac-ink, #0376B0)' : 'var(--tx)'};">
                        📥 ${isUrdu ? 'ڈیبٹ (Debit / Dr)' : 'Debit (Dr)'}
                      </span>
                      <span class="nature-radio-indicator" style="width: 16px; height: 16px; border-radius: 50%; border: 2px solid ${currentBalanceType === 'debit' ? 'var(--ac, #059EDE)' : 'var(--bd)'}; background: ${currentBalanceType === 'debit' ? 'var(--ac, #059EDE)' : 'transparent'}; display: inline-flex; align-items: center; justify-content: center;">
                        ${currentBalanceType === 'debit' ? '<span style="width: 6px; height: 6px; border-radius: 50%; background: #fff;"></span>' : ''}
                      </span>
                    </div>
                    <div style="font-size: 11.5px; font-weight: 600; margin-top: 4px; color: ${currentBalanceType === 'debit' ? 'var(--ac-ink, #0376B0)' : 'var(--t2)'};">
                      ${isUrdu ? 'اضافہ ڈیبٹ پر ہوگا (+)' : 'Increases on Debit (+)'}
                    </div>
                    <div style="font-size: 10px; margin-top: 2px; color: var(--t2); line-height: 1.35;">
                      ${isUrdu ? 'اثاثہ جات، بینک کھاتہ، کیش، اخراجات، وصولیاں' : 'Assets, Bank Account, Cash, Expenses'}
                    </div>
                  </button>

                  <button type="button" id="btn-nature-credit" class="nature-toggle-btn" style="display: flex; flex-direction: column; align-items: flex-start; text-align: left; padding: 12px 14px; border-radius: 12px; cursor: pointer; transition: all 0.2s ease; border: 2px solid ${currentBalanceType === 'credit' ? 'var(--up, #16A34A)' : 'var(--bd)'}; background: ${currentBalanceType === 'credit' ? 'rgba(22, 163, 74, 0.10)' : 'var(--sf)'}; color: var(--tx);">
                    <div style="display: flex; align-items: center; justify-content: space-between; width: 100%;">
                      <span style="font-size: 13.5px; font-weight: 700; color: ${currentBalanceType === 'credit' ? 'var(--up, #16A34A)' : 'var(--tx)'};">
                        📤 ${isUrdu ? 'کریڈٹ (Credit / Cr)' : 'Credit (Cr)'}
                      </span>
                      <span class="nature-radio-indicator" style="width: 16px; height: 16px; border-radius: 50%; border: 2px solid ${currentBalanceType === 'credit' ? 'var(--up, #16A34A)' : 'var(--bd)'}; background: ${currentBalanceType === 'credit' ? 'var(--up, #16A34A)' : 'transparent'}; display: inline-flex; align-items: center; justify-content: center;">
                        ${currentBalanceType === 'credit' ? '<span style="width: 6px; height: 6px; border-radius: 50%; background: #fff;"></span>' : ''}
                      </span>
                    </div>
                    <div style="font-size: 11.5px; font-weight: 600; margin-top: 4px; color: ${currentBalanceType === 'credit' ? 'var(--up, #16A34A)' : 'var(--t2)'};">
                      ${isUrdu ? 'اضافہ کریڈٹ پر ہوگا (+)' : 'Increases on Credit (+)'}
                    </div>
                    <div style="font-size: 10px; margin-top: 2px; color: var(--t2); line-height: 1.35;">
                      ${isUrdu ? 'سرمایہ، پارٹنرز، واجبات، آمدنی، ایڈوانس' : 'Capital, Partners, Liabilities, Revenue'}
                    </div>
                  </button>
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">${isUrdu ? 'متعلقہ تعمیراتی سائٹ' : 'Associate with Site'}</label>
                <select id="acc-site" class="form-select">
                  <option value="">${isUrdu ? 'ہیڈ آفس / عمومی (جنرل)' : 'Head Office / General'}</option>
                  ${sites.map(s => `<option value="${s.id}" ${defaultSiteId === s.id ? 'selected' : ''}>${s.name}</option>`).join('')}
                </select>
              </div>

              <div class="form-group">
                <label class="form-label" style="display: flex; justify-content: space-between; align-items: center;">
                  <span>
                    ${isUrdu ? 'ابتدائی بیلنس (روپے)' : 'Opening Balance (PKR)'} 
                    <span id="bal-side-indicator" style="font-weight: 700; color: ${currentBalanceType === 'debit' ? 'var(--ac-ink, #0376B0)' : 'var(--up, #16A34A)'};">(${currentBalanceType === 'debit' ? 'Debit / Dr' : 'Credit / Cr'})</span>
                  </span>
                  <small style="color: var(--t2); font-weight: 400;">${isUrdu ? 'ہمیشہ مثبت رقم لکھیں (منفی کی ضرورت نہیں)' : 'Enter positive figure'}</small>
                </label>
                <input type="number" id="acc-bal" class="form-input" placeholder="${isUrdu ? 'مثلاً 50000 (مثبت رقم درج کریں)' : 'e.g. 50000'}" min="0" step="any" value="${defaultBal}" />
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-outline" id="modal-cancel">${isUrdu ? 'منسوخ' : 'Cancel'}</button>
              <button type="submit" class="btn btn-orange-hero">${submitBtnText}</button>
            </div>
          </form>
        </div>
      </div>
    `;

    const overlay = document.getElementById('acc-modal-overlay');
    const closeBtn = document.getElementById('modal-close');
    const cancelBtn = document.getElementById('modal-cancel');
    const form = document.getElementById('acc-form');

    let selectedBalanceType = currentBalanceType;

    const updateNatureUI = (type) => {
      selectedBalanceType = type;
      const btnDebit = document.getElementById('btn-nature-debit');
      const btnCredit = document.getElementById('btn-nature-credit');
      const statusBadge = document.getElementById('acc-nature-badge');
      const sideIndicator = document.getElementById('bal-side-indicator');

      if (type === 'debit') {
        if (btnDebit) {
          btnDebit.style.borderColor = 'var(--ac, #059EDE)';
          btnDebit.style.background = 'rgba(5, 158, 222, 0.10)';
          const ind = btnDebit.querySelector('.nature-radio-indicator');
          if (ind) {
            ind.style.borderColor = 'var(--ac, #059EDE)';
            ind.style.background = 'var(--ac, #059EDE)';
            ind.innerHTML = '<span style="width: 6px; height: 6px; border-radius: 50%; background: #fff;"></span>';
          }
          const drText = btnDebit.querySelector('span');
          if (drText) drText.style.color = 'var(--ac-ink, #0376B0)';
        }
        if (btnCredit) {
          btnCredit.style.borderColor = 'var(--bd)';
          btnCredit.style.background = 'var(--sf)';
          const ind = btnCredit.querySelector('.nature-radio-indicator');
          if (ind) {
            ind.style.borderColor = 'var(--bd)';
            ind.style.background = 'transparent';
            ind.innerHTML = '';
          }
          const crText = btnCredit.querySelector('span');
          if (crText) crText.style.color = 'var(--tx)';
        }
        if (statusBadge) {
          statusBadge.style.background = 'rgba(5, 158, 222, 0.15)';
          statusBadge.style.color = 'var(--ac-ink, #0376B0)';
          statusBadge.textContent = isUrdu ? 'ڈیبٹ میں اضافہ (Debit / Dr)' : 'Increases on Debit (Dr)';
        }
        if (sideIndicator) {
          sideIndicator.textContent = '(Debit / Dr)';
          sideIndicator.style.color = 'var(--ac-ink, #0376B0)';
        }
      } else {
        if (btnCredit) {
          btnCredit.style.borderColor = 'var(--up, #16A34A)';
          btnCredit.style.background = 'rgba(22, 163, 74, 0.10)';
          const ind = btnCredit.querySelector('.nature-radio-indicator');
          if (ind) {
            ind.style.borderColor = 'var(--up, #16A34A)';
            ind.style.background = 'var(--up, #16A34A)';
            ind.innerHTML = '<span style="width: 6px; height: 6px; border-radius: 50%; background: #fff;"></span>';
          }
          const crText = btnCredit.querySelector('span');
          if (crText) crText.style.color = 'var(--up, #16A34A)';
        }
        if (btnDebit) {
          btnDebit.style.borderColor = 'var(--bd)';
          btnDebit.style.background = 'var(--sf)';
          const ind = btnDebit.querySelector('.nature-radio-indicator');
          if (ind) {
            ind.style.borderColor = 'var(--bd)';
            ind.style.background = 'transparent';
            ind.innerHTML = '';
          }
          const drText = btnDebit.querySelector('span');
          if (drText) drText.style.color = 'var(--tx)';
        }
        if (statusBadge) {
          statusBadge.style.background = 'rgba(22, 163, 74, 0.15)';
          statusBadge.style.color = 'var(--up, #16A34A)';
          statusBadge.textContent = isUrdu ? 'کریڈٹ میں اضافہ (Credit / Cr)' : 'Increases on Credit (Cr)';
        }
        if (sideIndicator) {
          sideIndicator.textContent = '(Credit / Cr)';
          sideIndicator.style.color = 'var(--up, #16A34A)';
        }
      }
    };

    document.getElementById('btn-nature-debit')?.addEventListener('click', () => updateNatureUI('debit'));
    document.getElementById('btn-nature-credit')?.addEventListener('click', () => updateNatureUI('credit'));

    const catSelect = document.getElementById('acc-cat');
    if (catSelect && !isEdit) {
      catSelect.addEventListener('change', (e) => {
        const val = e.target.value;
        if (val === 'Client' || val === 'Revenue') {
          updateNatureUI('credit');
        } else {
          updateNatureUI('debit');
        }
      });
    }

    const closeModal = () => { this.modalContainer.innerHTML = ''; };

    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('acc-name').value.trim();
      const category = document.getElementById('acc-cat').value;
      const siteId = document.getElementById('acc-site').value || null;
      const balRaw = document.getElementById('acc-bal').value;
      const openingBalance = balRaw !== '' ? Math.abs(parseFloat(balRaw) || 0) : 0;
      const balanceType = selectedBalanceType;

      if (!name) return;

      if (isEdit) {
        store.updateAccount(accountId, {
          name,
          category,
          siteId,
          openingBalance,
          balanceType
        });
        this.showToast(isUrdu ? 'کھاتہ کامیابی سے اپ ڈیٹ ہو گیا!' : 'Account head updated!');
      } else {
        store.addAccount({
          name,
          category,
          siteId,
          openingBalance,
          balanceType
        });
        this.showToast(isUrdu ? 'نیا کھاتہ کامیابی سے بن گیا!' : 'Account head created!');
      }

      closeModal();
      this.render();
    });
  }

  // Worker Record Modal (Add or Edit)
  openWorkerModal(mode = 'add', workerId = null) {
    const isEdit = mode === 'edit' && workerId;
    const worker = isEdit ? store.getWorkerById(workerId) : null;
    const sites = store.getSites();
    const isUrdu = this.currentLang === 'ur' || getLanguage() === 'ur';

    const defaultName = isEdit ? worker.name : '';
    const defaultSite = isEdit ? worker.siteId : (this.currentSite !== 'all' && this.currentSite !== 'main' ? this.currentSite : (sites[0] ? sites[0].id : ''));
    const defaultRole = isEdit ? worker.role : 'Mason';
    const defaultPhone = isEdit ? (worker.phone || '') : '';

    this.modalContainer.innerHTML = `
      <div class="modal-overlay" id="wrk-modal-overlay">
        <div class="modal-card">
          <div class="modal-header">
            <h3>${isEdit ? (isUrdu ? 'مزدور کے ریکارڈ میں ترمیم' : 'Edit Worker Record') : (isUrdu ? 'نیا مزدور شامل کریں' : 'Add Worker Record')}</h3>
            <button class="modal-close-btn" id="modal-close">&times;</button>
          </div>
          <form id="wrk-form">
            <div class="modal-body">
              <div class="form-group">
                <label class="form-label">${isUrdu ? 'مزدور کا نام' : 'Worker Name'}</label>
                <input type="text" id="wrk-name" class="form-input" placeholder="${isUrdu ? 'مثلاً محمد رمضان، غلام عباس' : 'e.g. Muhammad Ramzan, Ghulam Abbas'}" value="${escapeHtml(defaultName)}" required />
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">${isUrdu ? 'متعلقہ تعمیراتی سائٹ' : 'Assigned Construction Site'}</label>
                  <select id="wrk-site" class="form-select">
                    <option value="" ${!defaultSite ? 'selected' : ''}>${isUrdu ? 'غیر متعین / عمومی لیبر فورس' : 'Unassigned / General Workforce'}</option>
                    ${sites.map(s => `<option value="${s.id}" ${defaultSite === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
                  </select>
                </div>

                <div class="form-group">
                  <label class="form-label">${isUrdu ? 'ہنر / پیشہ (ٹریڈ)' : 'Trade / Skill'}</label>
                  <input type="text" id="wrk-role" class="form-input" placeholder="${isUrdu ? 'مثلاً راج مزدور (Mason)، شٹرنگ، سٹیل فکسر، ہیلپر' : 'e.g. Mason, Shuttering, Steel Fixer, Helper'}" value="${escapeHtml(defaultRole)}" required />
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">${isUrdu ? 'فون نمبر (اختیاری)' : 'Phone Number (Optional)'}</label>
                <input type="text" id="wrk-phone" class="form-input" placeholder="${isUrdu ? 'مثلاً 1234567-0300' : 'e.g. 0300-1234567'}" value="${escapeHtml(defaultPhone)}" />
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-outline" id="modal-cancel">${isUrdu ? 'منسوخ' : 'Cancel'}</button>
              <button type="submit" class="btn btn-orange-hero">${isEdit ? (isUrdu ? 'مزدور اپ ڈیٹ کریں' : 'Update Worker') : (isUrdu ? 'مزدور محفوظ کریں' : 'Save Worker')}</button>
            </div>
          </form>
        </div>
      </div>
    `;

    const form = document.getElementById('wrk-form');
    const overlay = document.getElementById('wrk-modal-overlay');
    const closeBtn = document.getElementById('modal-close');
    const cancelBtn = document.getElementById('modal-cancel');

    const closeModal = () => { this.modalContainer.innerHTML = ''; };

    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('wrk-name').value.trim();
      const siteId = document.getElementById('wrk-site').value || '';
      const role = document.getElementById('wrk-role').value.trim();
      const phone = document.getElementById('wrk-phone').value.trim();

      if (!name) return;

      if (isEdit) {
        store.updateWorker(workerId, { name, siteId, role, phone });
        this.showToast(isUrdu ? 'مزدور کا ریکارڈ اپ ڈیٹ ہو گیا!' : 'Worker record updated!');
      } else {
        store.addWorker({ name, siteId, role, phone });
        this.showToast(isUrdu ? 'نیا مزدور کامیابی سے شامل ہو گیا!' : 'Worker record added!');
      }

      closeModal();
      this.render();
    });
  }

  // Edit Wage Payment Modal
  openEditWorkerPaymentModal(txId) {
    const tx = store.getTransactionById(txId);
    if (!tx) return;
    const sites = store.getSites();
    const workers = store.getWorkers('all');
    const isUrdu = this.currentLang === 'ur' || getLanguage() === 'ur';

    this.modalContainer.innerHTML = `
      <div class="modal-overlay" id="wpe-modal-overlay">
        <div class="modal-card">
          <div class="modal-header">
            <h3>${isUrdu ? 'مزدور دیہاڑی ادائیگی میں ترمیم' : 'Edit Worker Wage Payment'}</h3>
            <button class="modal-close-btn" id="modal-close">&times;</button>
          </div>
          <form id="wpe-form">
            <div class="modal-body">
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">${isUrdu ? 'ادائیگی کی تاریخ' : 'Payment Date'}</label>
                  <input type="date" id="wpe-date" class="form-input" value="${tx.date}" required />
                </div>
                <div class="form-group">
                  <label class="form-label">${isUrdu ? 'دیہاڑی کی رقم (روپے)' : 'Wage Amount (PKR)'}</label>
                  <input type="number" id="wpe-amount" class="form-input" step="any" value="${tx.amount}" required />
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">${isUrdu ? 'مزدور' : 'Worker'}</label>
                  <select id="wpe-worker" class="form-select" required>
                    ${workers.map(w => `<option value="${w.id}" ${w.id === tx.workerId ? 'selected' : ''}>${escapeHtml(w.name)}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">${isUrdu ? 'تعمیراتی سائٹ' : 'Site'}</label>
                  <select id="wpe-site" class="form-select" required>
                    ${sites.map(s => `<option value="${s.id}" ${s.id === tx.siteId ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
                  </select>
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">${isUrdu ? 'تفصیل / کام کی نوعیت' : 'Particulars / Work Note'}</label>
                <input type="text" id="wpe-particular" class="form-input" value="${escapeHtml(tx.particular || '')}" required />
              </div>

              <div class="form-group">
                <label class="form-label">${isUrdu ? 'واؤچر نمبر / رسید' : 'Voucher Ref'}</label>
                <input type="text" id="wpe-ref" class="form-input" value="${escapeHtml(tx.ref || '')}" />
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-outline" id="modal-cancel">${isUrdu ? 'منسوخ' : 'Cancel'}</button>
              <button type="submit" class="btn btn-orange-hero">${isUrdu ? 'ادائیگی اپ ڈیٹ کریں' : 'Update Wage Payment'}</button>
            </div>
          </form>
        </div>
      </div>
    `;

    const form = document.getElementById('wpe-form');
    const overlay = document.getElementById('wpe-modal-overlay');
    const closeBtn = document.getElementById('modal-close');
    const cancelBtn = document.getElementById('modal-cancel');

    const closeModal = () => { this.modalContainer.innerHTML = ''; };

    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const date = document.getElementById('wpe-date').value;
      const amount = parseFloat(document.getElementById('wpe-amount').value);
      const workerId = document.getElementById('wpe-worker').value;
      const siteId = document.getElementById('wpe-site').value;
      const particular = document.getElementById('wpe-particular').value.trim();
      const ref = document.getElementById('wpe-ref').value.trim();

      if (!date || isNaN(amount) || amount === 0 || !particular) {
        alert(isUrdu ? 'برائے مہربانی تاریخ، رقم اور کام کی تفصیل درج کریں۔' : 'Please fill in date, amount, and work particulars.');
        return;
      }

      const w = store.getWorkerById(workerId);

      store.updateTransaction(txId, {
        date,
        amount,
        siteId,
        workerId,
        workerName: w ? w.name : tx.workerName,
        accountHead: 'Worker',
        particular,
        ref
      });

      this.showToast(isUrdu ? 'مزدور کی ادائیگی کیش بک اور لیجر میں اپ ڈیٹ ہو گئی!' : 'Worker payment updated across Cash Book & Ledger!');
      closeModal();
      this.render();
    });
  }

  openShareModal(viewType = this.currentTab) {
    const isUrdu = this.currentLang === 'ur' || getLanguage() === 'ur';
    const today = new Date();
    const formattedDate = today.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

    // Determine scope name dynamically from store
    const summary = store.getFinancialSummary(this.currentSite);
    const scopeName = summary.scopeName;

    // Base URL for share link with state parameters
    let finalShareUrl = window.location.href;
    try {
      const shareUrl = new URL(window.location.href);
      shareUrl.searchParams.set('site', this.currentSite);
      shareUrl.searchParams.set('tab', viewType);
      if (viewType === 'ledger' && this.selectedLedgerAccountId) {
        shareUrl.searchParams.set('acc', this.selectedLedgerAccountId);
      } else {
        shareUrl.searchParams.delete('acc');
      }
      finalShareUrl = shareUrl.toString();
    } catch (e) {
      // fallback
    }

    let pageTitle = '';
    let summaryText = '';
    let previewHtml = '';

    const brandHeaderHtml = `
      <div class="share-brand-wrapper">
        <img src="/logo-Photoroom.png" alt="Summit Estate Logo" class="share-brand-logo" />
        <div class="share-brand-info">
          <span class="share-doc-comp">Summit Estate &amp; Builders Bahawalpur</span>
          <span class="share-doc-tag">Strong Foundation....Solid Heights</span>
          <div class="share-doc-contact">
            <span>✉ summitestatebuilders@gmail.com</span>
            <span>&bull;</span>
            <span>📞 0345-8726775</span>
          </div>
        </div>
      </div>
    `;

    if (viewType === 'cashbook') {
      pageTitle = isUrdu ? 'کیش بک رجسٹر' : 'Cash Book';
      const cashBookData = store.getCashBookData(this.currentSite);
      const entries = cashBookData.entries || [];

      summaryText = `Summit Estate & Builders Bahawalpur\n${scopeName}\nCash Book\nDate: ${formattedDate}\n\nOpening Cash: ${formatMoney(cashBookData.initialCash)}\nCash In: +${formatMoney(cashBookData.totalCashIn)}\nCash Out: -${formatMoney(cashBookData.totalCashOut)}\nClosing Cash / Cash in Hand: ${formatMoney(cashBookData.currentCashInHand)}\n\nLink: ${finalShareUrl}`;

      previewHtml = `
        <div class="share-preview-wrapper" id="share-print-area">
          <div class="share-doc-header">
            ${brandHeaderHtml}
            <div class="share-doc-meta">
              <div><strong>Scope / Site:</strong> <span class="share-highlight-scope">${escapeHtml(scopeName)}</span></div>
              <div><strong>Document:</strong> Cash Book Register</div>
              <div><strong>Generated Date:</strong> ${formattedDate}</div>
            </div>
          </div>

          <div class="share-metrics-grid">
            <div class="share-metric-card">
              <span class="share-metric-label">Opening Cash</span>
              <span class="share-metric-val">${formatMoney(cashBookData.initialCash)}</span>
            </div>
            <div class="share-metric-card">
              <span class="share-metric-label">Cash In (Dr)</span>
              <span class="share-metric-val credit-val">+${formatMoney(cashBookData.totalCashIn)}</span>
            </div>
            <div class="share-metric-card">
              <span class="share-metric-label">Cash Out (Cr)</span>
              <span class="share-metric-val debit-val">-${formatMoney(cashBookData.totalCashOut)}</span>
            </div>
            <div class="share-metric-card highlight">
              <span class="share-metric-label">Closing Cash in Hand</span>
              <span class="share-metric-val" style="color: var(--ac);">${formatMoney(cashBookData.currentCashInHand)}</span>
            </div>
          </div>

          <div class="share-table-title">
            <span>Cash Book Entries &bull; Scope: ${escapeHtml(scopeName)}</span>
            <span style="font-size: 11.5px; color: var(--t2); font-weight: 500;">${entries.length} Total Records</span>
          </div>

          <div class="share-doc-table-box">
            <table class="fintech-table share-doc-table">
              <thead>
                <tr>
                  <th style="width: 13%;">Date</th>
                  <th style="width: 25%;">Particular / Narration</th>
                  <th style="width: 17%;">Account Head</th>
                  <th style="width: 11%;">Site</th>
                  <th class="amount-num" style="width: 11%;">In (Dr)</th>
                  <th class="amount-num" style="width: 11%;">Out (Cr)</th>
                  <th class="amount-num" style="width: 12%;">Balance</th>
                </tr>
              </thead>
              <tbody>
                ${entries.length === 0 ? '<tr><td colspan="7" style="text-align: center; color: var(--t2); padding: 24px;">No cash book entries recorded.</td></tr>' :
                  entries.map(e => `
                    <tr>
                      <td style="font-family: var(--font-mono); font-weight: 600;">${e.date}</td>
                      <td><strong>${escapeHtml(e.description)}</strong></td>
                      <td>${escapeHtml(e.account)}</td>
                      <td><span class="option-chip">${escapeHtml(e.siteName)}</span></td>
                      <td class="amount-num ${e.debit > 0 ? 'credit-val' : ''}">${e.debit > 0 ? '+' + formatNumberOnly(e.debit) : '-'}</td>
                      <td class="amount-num ${e.credit > 0 ? 'debit-val' : ''}">${e.credit > 0 ? '-' + formatNumberOnly(e.credit) : '-'}</td>
                      <td class="amount-num" style="font-weight: 700;">${formatNumberOnly(e.runningBalance)}</td>
                    </tr>
                  `).join('')}
              </tbody>
              <tfoot>
                <tr style="font-weight: 800; border-top: 2px solid var(--bd);">
                  <td colspan="4" style="text-align: right; padding-right: 14px;">TOTAL:</td>
                  <td class="amount-num credit-val">+${formatNumberOnly(cashBookData.totalCashIn)}</td>
                  <td class="amount-num debit-val">-${formatNumberOnly(cashBookData.totalCashOut)}</td>
                  <td class="amount-num" style="color: var(--ac); font-weight: 800;">${formatNumberOnly(cashBookData.currentCashInHand)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      `;
    } else if (viewType === 'ledger') {
      pageTitle = isUrdu ? 'کھاتہ لیجر اسٹیٹمنٹ' : 'General Ledger';
      const accounts = store.getAccounts(this.currentSite);
      const accId = this.selectedLedgerAccountId || (accounts.length > 0 ? accounts[0].id : null);
      const ledgerData = accId ? store.getLedgerData(accId, this.currentSite) : null;
      const accName = ledgerData ? ledgerData.account.name : 'All Accounts';
      const rows = ledgerData ? ledgerData.rows : [];

      summaryText = `Summit Estate & Builders Bahawalpur\n${scopeName}\nGeneral Ledger\nAccount: ${accName}\nDate: ${formattedDate}\n\nOpening Balance: ${ledgerData ? formatMoney(ledgerData.openingBalance) : '0'}\nTotal Debit (Dr): ${ledgerData ? formatMoney(ledgerData.totalDebit) : '0'}\nTotal Credit (Cr): ${ledgerData ? formatMoney(ledgerData.totalCredit) : '0'}\nClosing Balance: ${ledgerData ? formatMoney(ledgerData.closingBalance) : '0'}\n\nLink: ${finalShareUrl}`;

      previewHtml = `
        <div class="share-preview-wrapper" id="share-print-area">
          <div class="share-doc-header">
            ${brandHeaderHtml}
            <div class="share-doc-meta">
              <div><strong>Scope / Site:</strong> <span class="share-highlight-scope">${escapeHtml(scopeName)}</span></div>
              <div><strong>Document:</strong> General Ledger Statement</div>
              <div><strong>Account Head:</strong> ${escapeHtml(accName)}</div>
              <div><strong>Generated Date:</strong> ${formattedDate}</div>
            </div>
          </div>

          ${ledgerData ? `
            <div class="share-metrics-grid">
              <div class="share-metric-card">
                <span class="share-metric-label">Opening Balance</span>
                <span class="share-metric-val">${formatMoney(ledgerData.openingBalance)}</span>
              </div>
              <div class="share-metric-card">
                <span class="share-metric-label">Total Debit (Dr)</span>
                <span class="share-metric-val debit-val">${formatMoney(ledgerData.totalDebit)}</span>
              </div>
              <div class="share-metric-card">
                <span class="share-metric-label">Total Credit (Cr)</span>
                <span class="share-metric-val credit-val">${formatMoney(ledgerData.totalCredit)}</span>
              </div>
              <div class="share-metric-card highlight">
                <span class="share-metric-label">Closing Net Balance</span>
                <span class="share-metric-val" style="color: var(--ac);">${formatMoney(ledgerData.closingBalance)}</span>
              </div>
            </div>

            <div class="share-table-title">
              <span>Account Statement &bull; ${escapeHtml(accName)}</span>
              <span style="font-size: 11.5px; color: var(--t2); font-weight: 500;">${rows.length} Total Entries</span>
            </div>

            <div class="share-doc-table-box">
              <table class="fintech-table share-doc-table">
                <thead>
                  <tr>
                    <th style="width: 14%;">Date</th>
                    <th style="width: 32%;">Particular / Narration</th>
                    <th style="width: 12%;">Site</th>
                    <th class="amount-num" style="width: 14%;">Debit (Dr)</th>
                    <th class="amount-num" style="width: 14%;">Credit (Cr)</th>
                    <th class="amount-num" style="width: 14%;">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  ${rows.length === 0 ? '<tr><td colspan="6" style="text-align: center; color: var(--t2); padding: 24px;">No ledger entries found.</td></tr>' :
                    rows.map(r => `
                      <tr>
                        <td style="font-family: var(--font-mono); font-weight: 600;">${r.date}</td>
                        <td><strong>${escapeHtml(r.description)}</strong></td>
                        <td><span class="option-chip">${escapeHtml(r.siteName)}</span></td>
                        <td class="amount-num ${r.debit > 0 ? 'debit-val' : ''}">${r.debit > 0 ? formatNumberOnly(r.debit) : '-'}</td>
                        <td class="amount-num ${r.credit > 0 ? 'credit-val' : ''}">${r.credit > 0 ? formatNumberOnly(r.credit) : '-'}</td>
                        <td class="amount-num" style="font-weight: 700;">${formatNumberOnly(r.runningBalance)}</td>
                      </tr>
                    `).join('')}
                </tbody>
                <tfoot>
                  <tr style="font-weight: 800; border-top: 2px solid var(--bd);">
                    <td colspan="3" style="text-align: right; padding-right: 14px;">TOTALS:</td>
                    <td class="amount-num debit-val">${formatNumberOnly(ledgerData.totalDebit)}</td>
                    <td class="amount-num credit-val">${formatNumberOnly(ledgerData.totalCredit)}</td>
                    <td class="amount-num" style="color: var(--ac); font-weight: 800;">${formatNumberOnly(ledgerData.closingBalance)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          ` : '<p style="padding: 24px; text-align: center; color: var(--t2);">No account selected.</p>'}
        </div>
      `;
    } else if (viewType === 'accounts') {
      pageTitle = isUrdu ? 'چارٹ آف اکاؤنٹس' : 'Chart of Accounts';
      const accounts = store.getAccounts(this.currentSite);
      const totalDr = accounts.reduce((s, a) => s + (Number(a.debit) || 0), 0);
      const totalCr = accounts.reduce((s, a) => s + (Number(a.credit) || 0), 0);
      const totalBal = accounts.reduce((s, a) => s + (Number(a.balance) || 0), 0);

      summaryText = `Summit Estate & Builders Bahawalpur\n${scopeName}\nChart of Accounts\nDate: ${formattedDate}\n\nTotal Accounts: ${accounts.length}\nTotal Debits: ${formatMoney(totalDr)}\nTotal Credits: ${formatMoney(totalCr)}\nNet Ledger Balance: ${formatMoney(totalBal)}\n\nLink: ${finalShareUrl}`;

      previewHtml = `
        <div class="share-preview-wrapper" id="share-print-area">
          <div class="share-doc-header">
            ${brandHeaderHtml}
            <div class="share-doc-meta">
              <div><strong>Scope / Site:</strong> <span class="share-highlight-scope">${escapeHtml(scopeName)}</span></div>
              <div><strong>Document:</strong> Chart of Accounts Registry</div>
              <div><strong>Generated Date:</strong> ${formattedDate}</div>
            </div>
          </div>

          <div class="share-metrics-grid">
            <div class="share-metric-card">
              <span class="share-metric-label">Total Debit</span>
              <span class="share-metric-val debit-val">${formatMoney(totalDr)}</span>
            </div>
            <div class="share-metric-card">
              <span class="share-metric-label">Total Credit</span>
              <span class="share-metric-val credit-val">${formatMoney(totalCr)}</span>
            </div>
            <div class="share-metric-card highlight">
              <span class="share-metric-label">Net Total Balances</span>
              <span class="share-metric-val" style="color: var(--ac);">${formatMoney(totalBal)}</span>
            </div>
          </div>

          <div class="share-table-title">
            <span>Accounts Head Registry &bull; Scope: ${escapeHtml(scopeName)}</span>
            <span style="font-size: 11.5px; color: var(--t2); font-weight: 500;">${accounts.length} Active Heads</span>
          </div>

          <div class="share-doc-table-box">
            <table class="fintech-table share-doc-table">
              <thead>
                <tr>
                  <th style="width: 30%;">Account Name</th>
                  <th style="width: 18%;">Category</th>
                  <th style="width: 12%;">Site</th>
                  <th class="amount-num" style="width: 13%;">Debit</th>
                  <th class="amount-num" style="width: 13%;">Credit</th>
                  <th class="amount-num" style="width: 14%;">Balance</th>
                </tr>
              </thead>
              <tbody>
                ${accounts.length === 0 ? '<tr><td colspan="6" style="text-align: center; color: var(--t2); padding: 24px;">No accounts found.</td></tr>' :
                  accounts.map(a => `
                    <tr>
                      <td><strong>${escapeHtml(a.name)}</strong></td>
                      <td>${escapeHtml(a.category)}</td>
                      <td><span class="option-chip">${escapeHtml(a.siteId ? a.siteId.toUpperCase() : 'MAIN')}</span></td>
                      <td class="amount-num ${a.debit > 0 ? 'debit-val' : ''}">${a.debit > 0 ? formatNumberOnly(a.debit) : '-'}</td>
                      <td class="amount-num ${a.credit > 0 ? 'credit-val' : ''}">${a.credit > 0 ? formatNumberOnly(a.credit) : '-'}</td>
                      <td class="amount-num" style="font-weight: 700;">${formatNumberOnly(a.balance)}</td>
                    </tr>
                  `).join('')}
              </tbody>
              <tfoot>
                <tr style="font-weight: 800; border-top: 2px solid var(--bd);">
                  <td colspan="3" style="text-align: right; padding-right: 14px;">TOTALS:</td>
                  <td class="amount-num debit-val">${formatNumberOnly(totalDr)}</td>
                  <td class="amount-num credit-val">${formatNumberOnly(totalCr)}</td>
                  <td class="amount-num" style="color: var(--ac); font-weight: 800;">${formatNumberOnly(totalBal)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      `;
    } else if (viewType === 'trialbalance') {
      pageTitle = isUrdu ? 'ٹرائل بیلنس' : 'Trial Balance';
      const tb = store.getTrialBalance(this.currentSite);
      const rows = tb.rows || [];
      const totalShareEndBalance = rows.reduce((sum, r) => sum + (Number(r.balance) || 0), 0);
      summaryText = `Summit Estate & Builders Bahawalpur\n${scopeName}\nTrial Balance (Net)\nDate: ${formattedDate}\n\nStatus: ${tb.isBalanced ? 'Balanced' : 'Unbalanced'}\nTotal Debits: ${formatMoney(tb.totalDebit)}\nTotal Credits: ${formatMoney(tb.totalCredit)}\nDifference: ${formatMoney(tb.difference)}\n\nLink: ${finalShareUrl}`;

      previewHtml = `
        <div class="share-preview-wrapper" id="share-print-area">
          <div class="share-doc-header">
            ${brandHeaderHtml}
            <div class="share-doc-meta">
              <div><strong>Scope / Site:</strong> <span class="share-highlight-scope">${escapeHtml(scopeName)}</span></div>
              <div><strong>Document:</strong> Trial Balance Statement</div>
              <div><strong>Verification:</strong> <strong style="color: ${tb.isBalanced ? '#059669' : '#dc2626'};">${tb.isBalanced ? '✓ BALANCED' : '⚠ UNBALANCED'}</strong></div>
              <div><strong>Generated Date:</strong> ${formattedDate}</div>
            </div>
          </div>

          <div class="share-metrics-grid">
            <div class="share-metric-card">
              <span class="share-metric-label">Total Debit Balance</span>
              <span class="share-metric-val debit-val">${formatMoney(tb.totalDebit)}</span>
            </div>
            <div class="share-metric-card">
              <span class="share-metric-label">Total Credit Balance</span>
              <span class="share-metric-val credit-val">${formatMoney(tb.totalCredit)}</span>
            </div>
            <div class="share-metric-card highlight">
              <span class="share-metric-label">Balance Verification</span>
              <span class="share-metric-val" style="color: ${tb.isBalanced ? '#059669' : '#dc2626'}; font-size: 14px;">
                ${tb.isBalanced ? 'Debit = Credit (0 Diff)' : `Diff: ${formatMoney(tb.difference)}`}
              </span>
            </div>
          </div>

          <div class="share-table-title">
            <span>Trial Balance Statement &bull; Scope: ${escapeHtml(scopeName)}</span>
            <span style="font-size: 11.5px; color: var(--t2); font-weight: 500;">${rows.length} Active Heads</span>
          </div>

          <div class="share-doc-table-box">
            <table class="fintech-table share-doc-table">
              <thead>
                <tr>
                  <th style="width: 30%;">Account Head</th>
                  <th style="width: 24%;">Category</th>
                  <th style="width: 16%;">Site</th>
                  <th class="amount-num" style="width: 15%;">Debit (Dr)</th>
                  <th class="amount-num" style="width: 15%;">Credit (Cr)</th>
                </tr>
              </thead>
              <tbody>
                ${rows.length === 0 ? '<tr><td colspan="5" style="text-align: center; color: var(--t2); padding: 24px;">No account balances recorded.</td></tr>' :
                  rows.map(r => `
                    <tr>
                      <td><strong>${escapeHtml(r.name)}</strong></td>
                      <td>${escapeHtml(r.category || 'General')}</td>
                      <td><span class="option-chip">${escapeHtml(r.siteId ? r.siteId.toUpperCase() : 'MAIN')}</span></td>
                      <td class="amount-num ${r.debit > 0 ? 'debit-val' : ''}">${r.debit > 0 ? formatNumberOnly(r.debit) : '-'}</td>
                      <td class="amount-num ${r.credit > 0 ? 'credit-val' : ''}">${r.credit > 0 ? formatNumberOnly(r.credit) : '-'}</td>
                    </tr>
                  `).join('')}
              </tbody>
              <tfoot>
                <tr style="font-weight: 800; border-top: 2px solid var(--bd);">
                  <td colspan="3" style="text-align: right; padding-right: 14px;">TOTAL TRIAL BALANCE:</td>
                  <td class="amount-num debit-val">${formatNumberOnly(tb.totalDebit)}</td>
                  <td class="amount-num credit-val">${formatNumberOnly(tb.totalCredit)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      `;
    } else if (viewType === 'reports') {
      pageTitle = isUrdu ? 'مالیاتی رپورٹس' : 'Reports';
      const sites = store.getSites();
      const accounts = store.getAccounts(this.currentSite);

      summaryText = `Summit Estate & Builders Bahawalpur\n${scopeName}\nReports\nDate: ${formattedDate}\n\nCash in Hand: ${formatMoney(summary.totalBalance)}\nTotal Revenue: ${formatMoney(summary.totalRevenue)}\nTotal Expenses: ${formatMoney(summary.totalExpenses)}\nSites: ${sites.length} | Accounts: ${accounts.length}\n\nLink: ${finalShareUrl}`;

      previewHtml = `
        <div class="share-preview-wrapper" id="share-print-area">
          <div class="share-doc-header">
            ${brandHeaderHtml}
            <div class="share-doc-meta">
              <div><strong>Scope / Site:</strong> <span class="share-highlight-scope">${escapeHtml(scopeName)}</span></div>
              <div><strong>Document:</strong> Financial Reports Summary</div>
              <div><strong>Generated Date:</strong> ${formattedDate}</div>
            </div>
          </div>

          <div class="share-metrics-grid">
            <div class="share-metric-card highlight">
              <span class="share-metric-label">Cash in Hand</span>
              <span class="share-metric-val" style="color: var(--ac);">${formatMoney(summary.totalBalance)}</span>
            </div>
            <div class="share-metric-card">
              <span class="share-metric-label">Total Inflow (Revenue)</span>
              <span class="share-metric-val credit-val">+${formatMoney(summary.totalRevenue)}</span>
            </div>
            <div class="share-metric-card">
              <span class="share-metric-label">Total Outflow (Spent)</span>
              <span class="share-metric-val debit-val">-${formatMoney(summary.totalExpenses)}</span>
            </div>
          </div>

          <div class="share-table-title">
            <span>1. Site Summary Report</span>
            <span style="font-size: 11.5px; color: var(--t2); font-weight: 500;">${sites.length} Sites</span>
          </div>

          <div class="share-doc-table-box">
            <table class="fintech-table share-doc-table">
              <thead>
                <tr>
                  <th style="width: 12%;">Code</th>
                  <th style="width: 28%;">Project Name</th>
                  <th class="amount-num" style="width: 15%;">Budget</th>
                  <th class="amount-num" style="width: 15%;">Inflow</th>
                  <th class="amount-num" style="width: 15%;">Spent</th>
                  <th class="amount-num" style="width: 15%;">Balance</th>
                </tr>
              </thead>
              <tbody>
                ${sites.map(s => `
                  <tr>
                    <td><span class="site-chip">${s.code}</span></td>
                    <td><strong>${escapeHtml(s.name)}</strong></td>
                    <td class="amount-num">${formatNumberOnly(s.budget)}</td>
                    <td class="amount-num credit-val">${formatNumberOnly(s.inflow)}</td>
                    <td class="amount-num debit-val">${formatNumberOnly(s.spent)}</td>
                    <td class="amount-num" style="font-weight: 700; color: var(--balance);">${formatNumberOnly(s.balance)}</td>
                  </tr>
                `).join('')}
              </tbody>
              <tfoot>
                <tr style="font-weight: 800; border-top: 2px solid var(--bd);">
                  <td colspan="2" style="text-align: right; padding-right: 14px;">TOTAL ALL SITES:</td>
                  <td class="amount-num">${formatNumberOnly(sites.reduce((s, x) => s + (x.budget || 0), 0))}</td>
                  <td class="amount-num credit-val">${formatNumberOnly(sites.reduce((s, x) => s + (x.inflow || 0), 0))}</td>
                  <td class="amount-num debit-val">${formatNumberOnly(sites.reduce((s, x) => s + (x.spent || 0), 0))}</td>
                  <td class="amount-num" style="color: var(--ac); font-weight: 800;">${formatNumberOnly(sites.reduce((s, x) => s + (x.balance || 0), 0))}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      `;
    } else if (viewType === 'workers') {
      pageTitle = isUrdu ? 'مزدور اجرت رجسٹر' : 'Worker Payments';
      const workerTxs = store.getTransactions({ siteId: this.currentSite, accountHead: 'Worker' });
      const totalWage = workerTxs.reduce((sum, t) => sum + t.amount, 0);
      summaryText = `Summit Estate & Builders Bahawalpur\n${scopeName}\nWorker Payments Register\nDate: ${formattedDate}\nTotal Workers: ${store.getWorkers(this.currentSite).length}\nTotal Wages Paid: ${formatMoney(totalWage)}\n\nLink: ${finalShareUrl}`;

      previewHtml = `
        <div class="share-preview-wrapper" id="share-print-area">
          <div class="share-doc-header">
            ${brandHeaderHtml}
            <div class="share-doc-meta">
              <div><strong>Scope / Site:</strong> <span class="share-highlight-scope">${escapeHtml(scopeName)}</span></div>
              <div><strong>Document:</strong> Worker Payments Register</div>
              <div><strong>Generated Date:</strong> ${formattedDate}</div>
            </div>
          </div>

          <div class="share-metrics-grid">
            <div class="share-metric-card highlight">
              <span class="share-metric-label">Total Wages Paid</span>
              <span class="share-metric-val debit-val">-${formatMoney(totalWage)}</span>
            </div>
            <div class="share-metric-card">
              <span class="share-metric-label">Total Wage Vouchers</span>
              <span class="share-metric-val">${workerTxs.length} Records</span>
            </div>
            <div class="share-metric-card">
              <span class="share-metric-label">Site Cash in Hand</span>
              <span class="share-metric-val" style="color: var(--ac);">${formatMoney(summary.totalBalance)}</span>
            </div>
          </div>

          <div class="share-table-title">
            <span>Worker Wage Payment History</span>
            <span style="font-size: 11.5px; color: var(--t2); font-weight: 500;">${workerTxs.length} Transactions</span>
          </div>

          <div class="share-doc-table-box">
            <table class="fintech-table share-doc-table">
              <thead>
                <tr>
                  <th style="width: 14%;">Date</th>
                  <th style="width: 22%;">Worker Name</th>
                  <th style="width: 14%;">Site</th>
                  <th style="width: 32%;">Particular / Note</th>
                  <th class="amount-num" style="width: 18%;">Amount (PKR)</th>
                </tr>
              </thead>
              <tbody>
                ${workerTxs.length === 0 ? '<tr><td colspan="5" style="text-align: center; color: var(--t2); padding: 24px;">No worker payments recorded.</td></tr>' :
                  workerTxs.map(t => {
                    const s = store.getSiteById(t.siteId);
                    return `
                      <tr>
                        <td style="font-family: var(--font-mono);">${t.date}</td>
                        <td><strong>${escapeHtml(t.workerName || 'Worker')}</strong></td>
                        <td><span class="option-chip">${escapeHtml(s ? s.code : (t.siteId ? t.siteId.toUpperCase() : 'SITE'))}</span></td>
                        <td>${escapeHtml(t.particular || '-')}</td>
                        <td class="amount-num debit-val" style="font-weight: 700;">-${formatNumberOnly(t.amount)}</td>
                      </tr>
                    `;
                  }).join('')}
              </tbody>
              <tfoot>
                <tr style="font-weight: 800; border-top: 2px solid var(--bd);">
                  <td colspan="4" style="text-align: right; padding-right: 14px;">TOTAL WAGES PAID:</td>
                  <td class="amount-num debit-val" style="font-size: 14px;">-${formatNumberOnly(totalWage)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      `;
    } else {
      // Dashboard
      pageTitle = isUrdu ? 'ڈیش بورڈ سمری' : 'Dashboard';
      const entries = store.getEntries(this.currentSite, 'all');
      const totalCreditEntries = entries.filter(e => e.type === 'credit').reduce((s, e) => s + e.amount, 0);
      const totalDebitEntries = entries.filter(e => e.type === 'debit').reduce((s, e) => s + e.amount, 0);

      summaryText = `Summit Estate & Builders Bahawalpur\n${scopeName}\nDashboard\nDate: ${formattedDate}\n\nCash in Hand (End Balance): ${formatMoney(summary.totalBalance)}\nTotal Revenue: ${formatMoney(summary.totalRevenue)}\nTotal Expenses: ${formatMoney(summary.totalExpenses)}\nRecent Entries: ${entries.length}\n\nLink: ${finalShareUrl}`;

      previewHtml = `
        <div class="share-preview-wrapper" id="share-print-area">
          <div class="share-doc-header">
            ${brandHeaderHtml}
            <div class="share-doc-meta">
              <div><strong>Scope / Site:</strong> <span class="share-highlight-scope">${escapeHtml(scopeName)}</span></div>
              <div><strong>Document:</strong> Executive Dashboard Summary</div>
              <div><strong>Generated Date:</strong> ${formattedDate}</div>
            </div>
          </div>

          <div class="share-metrics-grid">
            <div class="share-metric-card highlight">
              <span class="share-metric-label">Cash in Hand</span>
              <span class="share-metric-val" style="color: var(--ac);">${formatMoney(summary.totalBalance)}</span>
            </div>
            <div class="share-metric-card">
              <span class="share-metric-label">Total Revenue</span>
              <span class="share-metric-val credit-val">+${formatMoney(summary.totalRevenue)}</span>
            </div>
            <div class="share-metric-card">
              <span class="share-metric-label">Total Expenses</span>
              <span class="share-metric-val debit-val">-${formatMoney(summary.totalExpenses)}</span>
            </div>
          </div>

          <div class="share-table-title">
            <span>Recent Transactions &bull; Scope: ${escapeHtml(scopeName)}</span>
            <span style="font-size: 11.5px; color: var(--t2); font-weight: 500;">${entries.length} Total</span>
          </div>

          <div class="share-doc-table-box">
            <table class="fintech-table share-doc-table">
              <thead>
                <tr>
                  <th style="width: 15%;">Date</th>
                  <th style="width: 35%;">Description</th>
                  <th style="width: 22%;">Account</th>
                  <th style="width: 12%;">Site</th>
                  <th class="amount-num" style="width: 16%;">Amount</th>
                </tr>
              </thead>
              <tbody>
                ${entries.length === 0 ? '<tr><td colspan="5" style="text-align: center; color: var(--t2); padding: 24px;">No transactions found.</td></tr>' :
                  entries.map(e => `
                    <tr>
                      <td style="font-family: var(--font-mono); font-weight: 600;">${e.date}</td>
                      <td><strong>${escapeHtml(e.description)}</strong></td>
                      <td>${escapeHtml(e.account)}</td>
                      <td><span class="option-chip">${escapeHtml(e.siteName)}</span></td>
                      <td class="amount-num ${e.type === 'credit' ? 'credit-val' : 'debit-val'}">
                        ${e.type === 'credit' ? '+' : '-'}${formatNumberOnly(e.amount)}
                      </td>
                    </tr>
                  `).join('')}
              </tbody>
              <tfoot>
                ${totalCreditEntries > 0 ? `
                  <tr style="font-weight: 800; border-top: 2px solid var(--bd);">
                    <td colspan="4" style="text-align: right; padding-right: 14px;">TOTAL INFLOW:</td>
                    <td class="amount-num credit-val">+${formatNumberOnly(totalCreditEntries)}</td>
                  </tr>
                ` : ''}
                <tr style="font-weight: 800; border-top: ${totalCreditEntries > 0 ? '1px solid var(--bd)' : '2px solid var(--bd)'};">
                  <td colspan="4" style="text-align: right; padding-right: 14px;">TOTAL EXPENSES:</td>
                  <td class="amount-num debit-val">-${formatNumberOnly(summary.totalExpenses || totalDebitEntries)}</td>
                </tr>
                <tr style="font-weight: 800; border-top: 2px solid var(--bd); background-color: var(--sf2);">
                  <td colspan="4" style="text-align: right; padding-right: 14px; color: var(--ac); font-size: 11.5px;">END BALANCE TOTAL (CASH IN HAND):</td>
                  <td class="amount-num" style="font-weight: 800; color: var(--ac); font-size: 12.5px;">${formatMoney(summary.totalBalance)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      `;
    }

    this.modalContainer.innerHTML = `
      <div class="modal-overlay share-modal-overlay" id="share-modal-overlay">
        <div class="modal-card share-modal-card">
          <div class="modal-header">
            <div style="display: flex; align-items: center; gap: 8px;">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="18" cy="5" r="3"></circle>
                <circle cx="6" cy="12" r="3"></circle>
                <circle cx="18" cy="19" r="3"></circle>
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
                <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
              </svg>
              <div>
                <h3 style="margin: 0; font-size: 16px;">${isUrdu ? 'شیئر کریں: ' + escapeHtml(pageTitle) : 'Share ' + escapeHtml(pageTitle)}</h3>
                <small style="color: var(--t2); font-size: 11px;">Summit Estate &amp; Builders Bahawalpur &bull; ${isUrdu ? 'اسکوپ / سائٹ' : 'Scope'}: <strong>${escapeHtml(scopeName)}</strong></small>
              </div>
            </div>
            <button class="modal-close-btn" id="share-modal-close">&times;</button>
          </div>

          <div class="modal-body">
            <!-- Share Options Bar -->
            <div class="share-actions-bar">
              <div class="share-actions-group">
                <button type="button" class="btn btn-orange-hero share-btn-action" id="share-btn-native">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="18" cy="5" r="3"></circle>
                    <circle cx="6" cy="12" r="3"></circle>
                    <circle cx="18" cy="19" r="3"></circle>
                    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
                    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
                  </svg>
                  <span>${isUrdu ? 'شیئر کریں' : 'Share'}</span>
                </button>

                <button type="button" class="btn btn-outline share-btn-action" id="share-btn-copylink">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                  </svg>
                  <span>${isUrdu ? 'لنک کاپی کریں' : 'Copy Link'}</span>
                </button>

                <button type="button" class="btn btn-outline share-btn-action" id="share-btn-print">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6 9 6 2 18 2 18 9"></polyline>
                    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
                    <rect x="6" y="14" width="12" height="8"></rect>
                  </svg>
                  <span>${isUrdu ? 'پرنٹ / پی ڈی ایف محفوظ کریں' : 'Print / Save as PDF'}</span>
                </button>
              </div>

              <button type="button" class="btn btn-outline share-btn-action" id="share-btn-copytext" title="${isUrdu ? 'خلاصہ متن کلپ بورڈ پر کاپی کریں' : 'Copy text summary to clipboard'}">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
                <span>${isUrdu ? 'خلاصہ متن کاپی کریں' : 'Copy Summary Text'}</span>
              </button>
            </div>

            <!-- Live Printable Document Preview -->
            ${previewHtml}
          </div>
        </div>
      </div>
    `;

    const overlay = document.getElementById('share-modal-overlay');
    const closeBtn = document.getElementById('share-modal-close');
    const btnNative = document.getElementById('share-btn-native');
    const btnCopyLink = document.getElementById('share-btn-copylink');
    const btnPrint = document.getElementById('share-btn-print');
    const btnCopyText = document.getElementById('share-btn-copytext');

    const closeModal = () => {
      this.modalContainer.innerHTML = '';
      document.body.classList.remove('has-share-modal-open');
    };

    document.body.classList.add('has-share-modal-open');
    closeBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });

    // 1. Share Option: Native Web Share API with fallback
    btnNative.addEventListener('click', () => {
      if (navigator.share) {
        navigator.share({
          title: `Summit Estate & Builders Bahawalpur - ${pageTitle} (${scopeName})`,
          text: summaryText,
          url: finalShareUrl
        }).catch((err) => {
          if (err && err.name !== 'AbortError') {
            navigator.clipboard.writeText(summaryText + '\n\n' + finalShareUrl);
            this.showToast(isUrdu ? 'شیئر تفصیلات کلپ بورڈ پر کاپی ہو گئیں!' : 'Share details copied to clipboard!');
          }
        });
      } else {
        // Fallback: Copy Link & Summary
        navigator.clipboard.writeText(summaryText + '\n\n' + finalShareUrl).then(() => {
          this.showToast(isUrdu ? 'لنک اور خلاصہ کلپ بورڈ پر کاپی ہو گئے!' : 'Web Share not supported - Copied link & details to clipboard!');
        }).catch(() => {
          this.showToast((isUrdu ? 'لنک: ' : 'Link: ') + finalShareUrl);
        });
      }
    });

    // 2. Copy Link Option
    btnCopyLink.addEventListener('click', () => {
      navigator.clipboard.writeText(finalShareUrl).then(() => {
        this.showToast(isUrdu ? 'شیئرنگ لنک کلپ بورڈ پر کاپی ہو گیا!' : 'Shareable link copied to clipboard!');
      }).catch(() => {
        this.showToast((isUrdu ? 'لنک: ' : 'Link: ') + finalShareUrl);
      });
    });

    // 3. Print / Save as PDF Option
    btnPrint.addEventListener('click', () => {
      window.print();
    });

    // 4. Copy Summary Text Option
    btnCopyText.addEventListener('click', () => {
      navigator.clipboard.writeText(summaryText).then(() => {
        this.showToast(isUrdu ? 'دستاویز کا خلاصہ متن کاپی ہو گیا!' : 'Document text summary copied to clipboard!');
      }).catch(() => {
        this.showToast(isUrdu ? 'متن کاپی کرنے میں ناکامی' : 'Failed to copy text');
      });
    });
  }

  exportDataCSV() {
    const todayStr = getPakistanDate();
    let csv = '';
    let filename = '';

    const sanitize = (val) => {
      if (val === null || val === undefined) return '""';
      const s = String(val).replace(/"/g, '""');
      return `"${s}"`;
    };

    if (this.currentTab === 'accounts') {
      const accounts = store.getAccounts(this.currentSite);
      filename = `Chart_of_Accounts_${this.currentSite}_${todayStr}.csv`;
      csv = 'Account Name,Category / Head,Site Scope,Debit (PKR),Credit (PKR),Balance (PKR)\n';
      let totalDr = 0;
      let totalCr = 0;
      let totalBal = 0;
      accounts.forEach(a => {
        const dr = Number(a.debit) || 0;
        const cr = Number(a.credit) || 0;
        const bal = Number(a.balance) || 0;
        totalDr += dr;
        totalCr += cr;
        totalBal += bal;
        csv += `${sanitize(a.name)},${sanitize(a.category)},${sanitize(a.siteId ? a.siteId.toUpperCase() : 'MAIN')},${dr},${cr},${bal}\n`;
      });
      csv += `TOTALS,,,${totalDr},${totalCr},${totalBal}\n`;
    } else if (this.currentTab === 'trialbalance') {
      const tb = store.getTrialBalance(this.currentSite);
      filename = `Trial_Balance_${this.currentSite}_${todayStr}.csv`;
      csv = 'Account Head,Category,Site Scope,Debit (PKR),Credit (PKR)\n';
      (tb.rows || []).forEach(r => {
        csv += `${sanitize(r.name)},${sanitize(r.category || 'General')},${sanitize(r.siteId ? r.siteId.toUpperCase() : 'MAIN')},${r.debit || 0},${r.credit || 0}\n`;
      });
      csv += `TOTAL TRIAL BALANCE,,,${tb.totalDebit || 0},${tb.totalCredit || 0}\n`;
    } else if (this.currentTab === 'ledger') {
      const accounts = store.getAccounts(this.currentSite);
      const accId = this.selectedLedgerAccountId || (accounts.length > 0 ? accounts[0].id : null);
      const ledgerData = accId ? store.getLedgerData(accId, this.currentSite) : null;
      const accName = ledgerData?.account?.name || 'Ledger';
      filename = `Ledger_${accName.replace(/[^a-zA-Z0-9]/g, '_')}_${todayStr}.csv`;
      csv = 'Date,Particular / Narration,Voucher Ref,Site,Debit (PKR),Credit (PKR),Running Balance (PKR)\n';
      (ledgerData?.rows || []).forEach(r => {
        csv += `${r.date},${sanitize(r.particular || r.description)},${sanitize(r.ref || '-')},${sanitize(r.siteName || '-')},${r.debit || 0},${r.credit || 0},${r.runningBalance || 0}\n`;
      });
      if (ledgerData) {
        csv += `TOTALS,,,${ledgerData.totalDebit || 0},${ledgerData.totalCredit || 0},${ledgerData.closingBalance || 0}\n`;
      }
    } else if (this.currentTab === 'cashbook') {
      const cashBookData = store.getCashBookData(this.currentSite, this.cashbookMonth);
      filename = `CashBook_${this.currentSite}_${this.cashbookMonth || todayStr.slice(0, 7)}.csv`;
      csv = 'Date,Particular / Description,Account Head,Cash In (PKR),Cash Out (PKR),Cash in Hand (PKR)\n';
      csv += `Month Opening Cash,,,,,,${cashBookData.monthOpeningCash || 0}\n`;
      (cashBookData.days || []).forEach(day => {
        (day.entries || []).forEach(e => {
          csv += `${e.date},${sanitize(e.particular)},${sanitize(e.accountHead)},${e.amadAmount || 0},${e.kharchaAmount || 0},-\n`;
        });
        csv += `${day.date},Day Closing Cash in Hand,,${day.totalAmad || 0},${day.totalKharcha || 0},${day.closingCash || 0}\n`;
      });
      csv += `NET CLOSING LIQUIDITY,,,,,,${cashBookData.currentCashInHand || 0}\n`;
    } else if (this.currentTab === 'workers') {
      const txs = store.getTransactions({ siteId: this.currentSite }).filter(t => t.accountHead === 'Worker');
      filename = `Worker_Payments_${this.currentSite}_${todayStr}.csv`;
      csv = 'Date,Worker Name,Site,Amount (PKR),Voucher Ref,Work Details / Note\n';
      txs.forEach(t => {
        const s = store.getSiteById(t.siteId);
        csv += `${t.date},${sanitize(t.workerName || 'Worker')},${sanitize(s ? s.name : 'Main')},${t.amount || 0},${sanitize(t.ref || '')},${sanitize(t.particular || '')}\n`;
      });
    } else {
      // General / Dashboard
      const entries = store.getEntries(this.currentSite);
      filename = `Summit_Accounting_Export_${this.currentSite}_${todayStr}.csv`;
      if (entries.length > 0) {
        csv = 'Date,Description,Account,Site,Type,Amount (PKR),Voucher Ref\n';
        entries.forEach(e => {
          csv += `${e.date},${sanitize(e.description)},${sanitize(e.account)},${sanitize(e.siteName)},${e.type},${e.amount},${sanitize(e.ref || '')}\n`;
        });
      } else {
        // Fallback: export accounts so CSV is never blank!
        const accounts = store.getAccounts(this.currentSite);
        csv = 'Account Name,Category / Head,Site Scope,Debit (PKR),Credit (PKR),Balance (PKR)\n';
        accounts.forEach(a => {
          csv += `${sanitize(a.name)},${sanitize(a.category)},${sanitize(a.siteId ? a.siteId.toUpperCase() : 'MAIN')},${a.debit || 0},${a.credit || 0},${a.balance || 0}\n`;
        });
      }
    }

    // Prepend UTF-8 BOM (\uFEFF) for Microsoft Excel compatibility
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    this.showToast(`CSV downloaded: ${filename}`);
  }

  showToast(message) {
    if (!this.toastContainer) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    this.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(16px) scale(0.95)';
      toast.style.transition = 'opacity 300ms ease, transform 300ms ease';
      setTimeout(() => toast.remove(), 320);
    }, 2800);
  }
}

/**
 * Transforms a native <select> element into a searchable dropdown (combobox).
 * Retains the native <select> in DOM with full value sync and change event dispatching,
 * ensuring 100% compatibility with existing form handlers and zero regressions.
 */
function setupSearchableSelect(selectEl, options = {}) {
  if (!selectEl) return null;

  let wrapper = selectEl.closest('.searchable-select-wrap');
  if (wrapper && wrapper._searchableInstance) {
    wrapper._searchableInstance.refresh();
    return wrapper._searchableInstance;
  }

  wrapper = document.createElement('div');
  wrapper.className = 'searchable-select-wrap';
  selectEl.parentNode.insertBefore(wrapper, selectEl);
  wrapper.appendChild(selectEl);

  selectEl.style.cssText = 'position: absolute !important; opacity: 0 !important; pointer-events: none !important; width: 0 !important; height: 0 !important; margin: 0 !important; padding: 0 !important; border: none !important; overflow: hidden !important;';

  const trigger = document.createElement('div');
  trigger.className = 'form-select searchable-select-trigger';
  trigger.setAttribute('tabindex', '0');

  const triggerText = document.createElement('span');
  triggerText.className = 'searchable-trigger-text';

  const triggerCaret = document.createElement('span');
  triggerCaret.className = 'searchable-trigger-caret';
  triggerCaret.textContent = '▾';

  trigger.appendChild(triggerText);
  trigger.appendChild(triggerCaret);
  wrapper.appendChild(trigger);

  const menu = document.createElement('div');
  menu.className = 'searchable-select-menu';

  const searchWrap = document.createElement('div');
  searchWrap.className = 'searchable-select-search-wrap';

  const searchInput = document.createElement('input');
  searchInput.type = 'text';
  searchInput.className = 'form-input searchable-select-search-input';
  searchInput.placeholder = options.placeholder || '🔍 Type to search...';
  searchInput.autocomplete = 'off';
  searchWrap.appendChild(searchInput);
  menu.appendChild(searchWrap);

  const optionsList = document.createElement('div');
  optionsList.className = 'searchable-select-options';
  menu.appendChild(optionsList);

  wrapper.appendChild(menu);

  const updateTriggerDisplay = () => {
    const selOpt = selectEl.selectedOptions[0] || selectEl.options[0];
    if (selOpt) {
      triggerText.textContent = selOpt.textContent;
    } else {
      triggerText.textContent = options.defaultText || '-- Select --';
    }
  };

  const refresh = () => {
    optionsList.innerHTML = '';
    const query = (searchInput.value || '').trim().toLowerCase();
    let hasMatches = false;

    Array.from(selectEl.children).forEach(child => {
      if (child.tagName === 'OPTGROUP') {
        const groupLabel = child.label;
        const matchingOptions = Array.from(child.children).filter(opt => {
          return !query || opt.textContent.toLowerCase().includes(query) || opt.value.toLowerCase().includes(query);
        });

        if (matchingOptions.length > 0) {
          hasMatches = true;
          const groupHeader = document.createElement('div');
          groupHeader.className = 'searchable-select-group-header';
          groupHeader.textContent = groupLabel;
          optionsList.appendChild(groupHeader);

          matchingOptions.forEach(opt => {
            const isSelected = opt.value === selectEl.value;
            const item = document.createElement('div');
            item.className = `searchable-select-item ${isSelected ? 'selected' : ''}`;
            item.setAttribute('data-val', opt.value);

            item.innerHTML = `
              <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(opt.textContent)}</span>
              ${isSelected ? '<span class="searchable-check" style="font-size: 13px; font-weight: 800; margin-left: 6px;">✓</span>' : ''}
            `;

            item.addEventListener('click', (e) => {
              e.stopPropagation();
              selectEl.value = opt.value;
              updateTriggerDisplay();
              selectEl.dispatchEvent(new Event('change', { bubbles: true }));
              closeMenu();
            });

            optionsList.appendChild(item);
          });
        }
      } else if (child.tagName === 'OPTION') {
        if (!query || child.textContent.toLowerCase().includes(query) || child.value.toLowerCase().includes(query)) {
          hasMatches = true;
          const isSelected = child.value === selectEl.value;
          const item = document.createElement('div');
          item.className = `searchable-select-item ${isSelected ? 'selected' : ''}`;
          item.setAttribute('data-val', child.value);

          item.innerHTML = `
            <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(child.textContent)}</span>
            ${isSelected ? '<span class="searchable-check" style="font-size: 13px; font-weight: 800; margin-left: 6px;">✓</span>' : ''}
          `;

          item.addEventListener('click', (e) => {
            e.stopPropagation();
            selectEl.value = child.value;
            updateTriggerDisplay();
            selectEl.dispatchEvent(new Event('change', { bubbles: true }));
            closeMenu();
          });

          optionsList.appendChild(item);
        }
      }
    });

    if (!hasMatches) {
      const noRes = document.createElement('div');
      noRes.style.cssText = 'padding: 16px; text-align: center; color: var(--tx-sub); font-size: 12.5px;';
      noRes.textContent = options.noResultsText || 'No matching accounts found';
      optionsList.appendChild(noRes);
    }

    updateTriggerDisplay();
  };

  const openMenu = () => {
    menu.style.display = 'flex';
    triggerCaret.style.transform = 'rotate(180deg)';
    trigger.classList.add('active');
    searchInput.value = '';
    refresh();
    setTimeout(() => { searchInput.focus(); }, 40);
  };

  const closeMenu = () => {
    menu.style.display = 'none';
    triggerCaret.style.transform = 'rotate(0deg)';
    trigger.classList.remove('active');
  };

  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    if (menu.style.display === 'flex') {
      closeMenu();
    } else {
      openMenu();
    }
  });

  trigger.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
      e.preventDefault();
      openMenu();
    }
  });

  searchInput.addEventListener('input', () => {
    refresh();
  });

  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeMenu();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const firstItem = optionsList.querySelector('.searchable-select-item');
      if (firstItem) {
        firstItem.click();
      }
    }
  });

  const docClickHandler = (e) => {
    if (!wrapper.contains(e.target)) {
      closeMenu();
    }
  };
  document.addEventListener('click', docClickHandler);

  selectEl.addEventListener('change', () => {
    updateTriggerDisplay();
  });

  const destroy = () => {
    document.removeEventListener('click', docClickHandler);
  };

  const instance = {
    refresh,
    open: openMenu,
    close: closeMenu,
    destroy
  };
  wrapper._searchableInstance = instance;

  refresh();
  return instance;
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

window.addEventListener('DOMContentLoaded', () => {
  window.app = new App();
});
