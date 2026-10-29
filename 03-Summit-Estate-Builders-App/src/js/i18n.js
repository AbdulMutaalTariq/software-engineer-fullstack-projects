/**
 * @file i18n.js
 * Internationalization module for Summit Estate & Builders Accounting Software.
 * Supports English ('en') and Urdu ('ur').
 * Default is English.
 */

const STORAGE_KEY = 'summit_lang';

export const TRANSLATIONS = {
  en: {
    // Navigation
    'nav.dashboard': 'Dashboard',
    'nav.cashbook': 'Cash Book',
    'nav.workers': 'Worker Payments',
    'nav.ledger': 'Ledger',
    'nav.accounts': 'Accounts',
    'nav.trialbalance': 'Trial Balance',
    'nav.reports': 'Reports',
    'nav.guide': 'User Guide',
    'nav.sites': 'Sites',
    'nav.all_sites': 'All Sites',
    'nav.create_site': 'Create Site',
    'nav.summary': 'Financial Summary',
    'nav.revenue': 'Revenue',
    'nav.expenses': 'Expenses',
    'nav.cashflow': 'Cash Flow',

    // Topbar
    'topbar.export': 'Export',
    'topbar.new_entry': 'New entry',
    'topbar.all_sites_title': 'All sites',
    'topbar.all_sites_desc': 'Entire consolidated business',
    'topbar.main_office_title': 'Main / Head Office',
    'topbar.main_office_desc': 'Central company accounts & project income',

    // Core Register & Cash Book Terms
    'cash.in': 'Cash In',
    'cash.out': 'Cash Out',
    'cash.in_received': 'Cash In (Received)',
    'cash.out_spent': 'Cash Out (Spent)',
    'cash.opening': 'Opening Cash',
    'cash.prev_balance_opening': 'Previous Balance / Opening Cash',
    'cash.closing': 'Cash in Hand (Day-end Balance)',
    'cash.cash_in_hand': 'Cash in Hand',
    'cash.day_total': "Day's Total (Daily Movement)",
    'cash.opening_formula': '(Opening + Cash In - Cash Out)',
    'cash.particulars': 'Particulars / Description',
    'cash.account_head': 'Account Head / Ref',
    'cash.flow_type': 'Flow Type',
    'cash.date': 'Date',
    'cash.amount': 'Amount',
    'cash.action': 'Action',
    'cash.actions': 'Actions',
    'cash.today': 'Today',
    'cash.latest_entry': 'Latest Entry',
    'cash.prev_day': 'Previous Day',
    'cash.next_day': 'Next Day',
    'cash.quick_title': '+ Quick Register Entry • Add Directly to Cash Book',
    'cash.quick_add_btn': '+ Add Entry',
    'cash.no_entries_date': 'No cash transactions recorded for this date. Use the quick entry form above to add an entry.',

    // Common Buttons & Actions
    'btn.save': 'Save',
    'btn.cancel': 'Cancel',
    'btn.edit': 'Edit',
    'btn.delete': 'Delete',
    'btn.share': 'Share',
    'btn.print': 'Print',
    'btn.all': 'All',

    // Dashboard
    'dash.overview': 'Overview',
    'dash.summary_sub': 'Here is the summary of overall data',
    'dash.recent_entries': 'Recent entries',
    'dash.add_entry': '+ Add Entry',
    'dash.total_revenue': 'Total Revenue',
    'dash.total_expenses': 'Total Expenses',
    'dash.net_movement': 'Net Cash Movement',
    'dash.active_sites': 'Active Construction Sites',
    'dash.quick_actions': 'Quick Actions',

    // Workers
    'wrk.title': 'Daily Worker Payments & Wages',
    'wrk.quick_title': '+ Record Daily Worker Payment',
    'wrk.worker_name': 'Worker Name',
    'wrk.site': 'Construction Site',
    'wrk.work_details': 'Work Details / Note (Optional)',
    'wrk.history': 'Payment History',
    'wrk.directory': 'Worker Directory',
    'wrk.add_worker': '+ Add Worker Record',
    'wrk.total_wages': 'Total Wages Paid',
    'wrk.active_workers': 'Active Workers',
    'wrk.vouchers': 'Payment Vouchers',
    'wrk.avg_wage': 'Average Payment',

    // Ledger
    'ledg.title': 'General Ledger',
    'ledg.statement': 'Account Statement',
    'ledg.net_position': 'Net Ledger Position',
    'ledg.opening_balance': 'Opening Balance',
    'ledg.closing_balance': 'Closing Balance',
    'ledg.running_balance': 'Running Balance',
    'ledg.voucher_ref': 'Voucher Ref',

    // Accounts
    'acc.title': 'Chart of Accounts',
    'acc.subtitle': 'Master account heads',
    'acc.registry': 'Accounts Head Registry',
    'acc.new_head': '+ New Account Head',
    'acc.name': 'Account Name',
    'acc.category': 'Category / Head',
    'acc.site_scope': 'Site Scope',
    'acc.net_balance': 'Net Balance',

    // Trial Balance
    'tb.title': 'Trial Balance',
    'tb.subtitle': 'Summary of account heads • Total Debits = Total Credits',
    'tb.statement': 'Trial Balance Statement',
    'tb.total': 'TOTAL TRIAL BALANCE:',
    'tb.end_balance': 'End Balance',

    // Sites
    'sites.title': 'Construction Sites & Projects',
    'sites.subtitle': 'Manage project budgets, expenses, and dedicated site workspaces',
    'sites.add_new': '+ Add New Site',
    'sites.budget': 'Project Budget',

    // Reports
    'rep.title': 'Financial Reports',
    'rep.site_report': '1. Site Summary Report',
    'rep.acc_report': '2. Account Balances Report',
    'rep.total_all_sites': 'TOTAL ALL SITES:',
    'rep.total_all_accs': 'TOTAL ALL ACCOUNTS:',
    'rep.print': 'Print Reports',
    'ledg.print': 'Print Statement',
    'tb.print': 'Print Trial Balance',
    'cf.title': 'Cash Flow',
    'cf.subtitle': 'Consolidated cash movement timeline and trends',
    'cf.monthly': 'Monthly',
    'cf.weekly': 'Weekly',
    'rev.title': 'Revenue',
    'rev.subtitle': 'Total receipts and client inflows overview',
    'exp.title': 'Expenses',
    'exp.subtitle': 'Total expenditures and site spending overview'
  },

  ur: {
    // Navigation
    'nav.dashboard': 'ڈیش بورڈ',
    'nav.cashbook': 'روزنامچہ کیش بک',
    'nav.workers': 'مزدور ادائیگی',
    'nav.ledger': 'کھاتہ لیجر',
    'nav.accounts': 'اکاؤنٹس',
    'nav.trialbalance': 'میزان نامہ (ٹرائل بیلنس)',
    'nav.reports': 'رپورٹس',
    'nav.guide': 'رہنمائی گائیڈ (User Guide)',
    'nav.sites': 'سائٹس',
    'nav.all_sites': 'تمام سائٹس',
    'nav.create_site': 'نئی سائٹ بنائیں',
    'nav.summary': 'مالیاتی خلاصہ',
    'nav.revenue': 'آمدن',
    'nav.expenses': 'اخراجات',
    'nav.cashflow': 'کیش فلو',

    // Topbar
    'topbar.export': 'ایکسپورٹ',
    'topbar.new_entry': 'نیا اندراج',
    'topbar.all_sites_title': 'تمام سائٹس',
    'topbar.all_sites_desc': 'تمام سائٹس کا مشترکہ ریکارڈ',
    'topbar.main_office_title': 'مین / ہیڈ آفس',
    'topbar.main_office_desc': 'مرکزی کمپنی کھاتے اور آمدن',

    // Core Register & Cash Book Terms
    'cash.in': 'آمد',
    'cash.out': 'خرچ',
    'cash.in_received': 'تفصیل آمد (وصول شدہ)',
    'cash.out_spent': 'تفصیل خرچ (ادا شدہ)',
    'cash.opening': 'سابقہ بقایا',
    'cash.prev_balance_opening': 'سابقہ بقایا / افتتاحی رقم',
    'cash.closing': 'کیش ان ہینڈ (روزانہ اختتامی بقایا)',
    'cash.cash_in_hand': 'کیش ان ہینڈ',
    'cash.day_total': 'آج کا کل میزان',
    'cash.opening_formula': '(سابقہ بقایا + آمد - خرچ)',
    'cash.particulars': 'تفصیل / اندراج',
    'cash.account_head': 'کھاتہ / حوالہ نمبر',
    'cash.flow_type': 'قسم',
    'cash.date': 'تاریخ',
    'cash.amount': 'رقم',
    'cash.action': 'کارروائی',
    'cash.actions': 'کارروائی',
    'cash.today': 'آج',
    'cash.latest_entry': 'تازہ ترین',
    'cash.prev_day': 'پچھلا دن',
    'cash.next_day': 'اگلا دن',
    'cash.quick_title': '+ فوری اندراج رجسٹر • کیش بک میں براہِ راست درج کریں',
    'cash.quick_add_btn': '+ اندراج شامل کریں',
    'cash.no_entries_date': 'اس تاریخ کا کوئی کیش اندراج موجود نہیں ہے۔ نیا اندراج شامل کرنے کے لیے اوپر دیا گیا فارم استعمال کریں۔',

    // Common Buttons & Actions
    'btn.save': 'محفوظ کریں',
    'btn.cancel': 'منسوخ',
    'btn.edit': 'ترمیم',
    'btn.delete': 'حذف',
    'btn.share': 'شیئر کریں',
    'btn.print': 'پرنٹ کریں',
    'btn.all': 'تمام',

    // Dashboard
    'dash.overview': 'جائزہ خلاصہ',
    'dash.summary_sub': 'تمام ریکارڈ کا مجموعی خلاصہ',
    'dash.recent_entries': 'حالیہ اندراجات',
    'dash.add_entry': '+ نیا اندراج',
    'dash.total_revenue': 'کل آمدن',
    'dash.total_expenses': 'کل اخراجات',
    'dash.net_movement': 'خالص کیش حرکت',
    'dash.active_sites': 'سرگرم تعمیراتی سائٹس',
    'dash.quick_actions': 'فوری اقدامات',

    // Workers
    'wrk.title': 'روزانہ مزدور ادائیگیاں و دیہاڑی',
    'wrk.quick_title': '+ روزانہ مزدور ادائیگی درج کریں',
    'wrk.worker_name': 'مزدور کا نام',
    'wrk.site': 'تعمیراتی سائٹ',
    'wrk.work_details': 'کام کی تفصیل / نوٹ (اختیاری)',
    'wrk.history': 'ادائیگی کا ریکارڈ',
    'wrk.directory': 'مزدوروں کی فہرست',
    'wrk.add_worker': '+ نیا مزدور شامل کریں',
    'wrk.total_wages': 'کل ادا شدہ دیہاڑی',
    'wrk.active_workers': 'فعال مزدور',
    'wrk.vouchers': 'ادائیگی واؤچرز',
    'wrk.avg_wage': 'اوسط دیہاڑی',

    // Ledger
    'ledg.title': 'جنرل لیجر کھاتہ',
    'ledg.statement': 'کھاتہ اسٹیٹمنٹ',
    'ledg.net_position': 'خالص لیجر بیلنس',
    'ledg.opening_balance': 'افتتاحی رقم',
    'ledg.closing_balance': 'اختتامی بقایا',
    'ledg.running_balance': 'جاری بقایا',
    'ledg.voucher_ref': 'واؤچر حوالہ',

    // Accounts
    'acc.title': 'چارٹ آف اکاؤنٹس',
    'acc.subtitle': 'مرکزی کھاتہ جات • لیبر، مٹیریل، ٹرانسپورٹ، ٹھیکیدار و ایڈمن',
    'acc.registry': 'رجسٹری کھاتہ جات',
    'acc.new_head': '+ نیا کھاتہ ہیڈ',
    'acc.name': 'کھاتے کا نام',
    'acc.category': 'کیٹیگری / ہیڈ',
    'acc.site_scope': 'سائٹ کا دائرہ',
    'acc.net_balance': 'خالص بیلنس',

    // Trial Balance
    'tb.title': 'میزان نامہ (ٹرائل بیلنس)',
    'tb.subtitle': 'کھاتہ جات کا مجموعی میزان • آمد و خرچ کا توازن',
    'tb.statement': 'ٹرائل بیلنس اسٹیٹمنٹ',
    'tb.total': 'کل ٹرائل بیلنس میزان:',
    'tb.end_balance': 'اختتامی بقایا (End Balance)',

    // Sites
    'sites.title': 'تعمیراتی سائٹس و پروجیکٹس',
    'sites.subtitle': 'سائٹ بجٹ، اخراجات اور کیش ان ہینڈ کا نظم',
    'sites.add_new': '+ نئی سائٹ بنائیں',
    'sites.budget': 'پروجیکٹ بجٹ',

    // Reports
    'rep.title': 'مالیاتی رپورٹس',
    'rep.site_report': '1. سائٹ وار رپورٹ',
    'rep.acc_report': '2. کھاتہ وار بیلنس رپورٹ',
    'rep.total_all_sites': 'تمام سائٹس کا کل میزان:',
    'rep.total_all_accs': 'تمام کھاتوں کا کل میزان:',
    'rep.print': 'رپورٹس پرنٹ کریں',
    'ledg.print': 'اسٹیٹمنٹ پرنٹ کریں',
    'tb.print': 'ٹرائل بیلنس پرنٹ کریں',
    'cf.title': 'کیش فلو',
    'cf.subtitle': 'مجموعی کیش حرکت اور رجحانات',
    'cf.monthly': 'ماہانہ',
    'cf.weekly': 'ہفتہ وار',
    'rev.title': 'آمدن',
    'rev.subtitle': 'کل وصولیاں اور آمدن کا خلاصہ',
    'exp.title': 'اخراجات',
    'exp.subtitle': 'تمام اخراجات اور سائٹس پر خرچ کی تفصیل'
  }
};

/**
 * Returns currently selected language code ('en' or 'ur')
 */
export function getLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'ur' ? 'ur' : 'en';
  } catch (e) {
    return 'en';
  }
}

/**
 * Saves and sets current language ('en' or 'ur')
 */
export function setLanguage(lang) {
  const chosen = lang === 'ur' ? 'ur' : 'en';
  try {
    localStorage.setItem(STORAGE_KEY, chosen);
  } catch (e) {
    console.warn('Could not save language to localStorage:', e);
  }
  return chosen;
}

/**
 * Translates key for given or active language with fallback
 */
export function t(key, fallback = '') {
  const lang = getLanguage();
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
  if (dict && dict[key]) {
    return dict[key];
  }
  if (TRANSLATIONS.en && TRANSLATIONS.en[key]) {
    return TRANSLATIONS.en[key];
  }
  return fallback || key;
}

/**
 * Updates all static elements in index.html with data-i18n attributes
 */
export function updateStaticUITranslations() {
  const lang = getLanguage();
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;

  // Text content
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (key && dict[key]) {
      el.textContent = dict[key];
    }
  });

  // Placeholders
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (key && dict[key]) {
      el.setAttribute('placeholder', dict[key]);
    }
  });

  // Document language attribute
  document.documentElement.lang = lang;
  if (lang === 'ur') {
    document.body.classList.add('lang-ur');
  } else {
    document.body.classList.remove('lang-ur');
  }

  // Update navbar language toggle label
  const toggleLabel = document.getElementById('lang-toggle-label');
  if (toggleLabel) {
    toggleLabel.textContent = lang === 'ur' ? 'English' : 'اردو';
  }
  const badgeEn = document.querySelector('.lang-badge.lang-en');
  const badgeUr = document.querySelector('.lang-badge.lang-ur');
  if (badgeEn && badgeUr) {
    if (lang === 'ur') {
      badgeEn.classList.remove('active');
      badgeUr.classList.add('active');
    } else {
      badgeEn.classList.add('active');
      badgeUr.classList.remove('active');
    }
  }
}
