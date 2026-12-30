/**
 * T9S Studio / T9Star Privacy Policy Auto-Language Switcher
 * Supports all 13 published app locales with automatic device language detection.
 * Priority: ?lang= query > user manual preference (t9s_pref_lang) > navigator.languages > fallback 'en'
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 't9s_pref_lang';
  var SUPPORTED_13 = [
    'en', 'ja', 'zh-CN', 'zh-TW', 'ko', 'es', 'pt', 'fr', 'de', 'id', 'hi', 'fil', 'vi'
  ];

  var AUTO_RESET_LABELS = {
    'en': 'Auto (Device)',
    'ja': '自動 (端末言語)',
    'zh-CN': '自动 (设备语言)',
    'zh-TW': '自動 (裝置語言)',
    'ko': '자동 (기기 언어)',
    'es': 'Auto (Dispositivo)',
    'pt': 'Auto (Dispositivo)',
    'fr': 'Auto (Appareil)',
    'de': 'Auto (Gerät)',
    'id': 'Otomatis (Perangkat)',
    'hi': 'ऑटो (डिवाइस)',
    'fil': 'Auto (Device)',
    'vi': 'Tự động (Thiết bị)'
  };

  function mapToCanonical(raw) {
    if (!raw) return null;
    var s = String(raw).trim().replace(/_/g, '-').toLowerCase();
    if (!s || s === 'auto') return null;

    // Traditional Chinese variants (Taiwan, Hong Kong, Macau, Hant script)
    if (
      s === 'zh-tw' ||
      s === 'zh-hk' ||
      s === 'zh-mo' ||
      s.indexOf('zh-hant') === 0 ||
      s.indexOf('zh-tw-') === 0 ||
      s.indexOf('zh-hk-') === 0 ||
      s.indexOf('zh-mo-') === 0
    ) {
      return 'zh-TW';
    }

    // Simplified Chinese variants (Mainland China, Singapore, Hans script, generic zh)
    if (
      s === 'zh' ||
      s === 'zh-cn' ||
      s === 'zh-sg' ||
      s.indexOf('zh-hans') === 0 ||
      s.indexOf('zh-cn-') === 0 ||
      s.indexOf('zh-sg-') === 0 ||
      s.indexOf('zh-') === 0
    ) {
      return 'zh-CN';
    }

    var primary = s.split('-')[0];
    if (primary === 'fil' || primary === 'tl') return 'fil';
    if (primary === 'id' || primary === 'in') return 'id';

    if (
      primary === 'en' ||
      primary === 'ja' ||
      primary === 'ko' ||
      primary === 'es' ||
      primary === 'pt' ||
      primary === 'fr' ||
      primary === 'de' ||
      primary === 'hi' ||
      primary === 'vi'
    ) {
      return primary;
    }

    return null;
  }

  function resolveSupported(raw, supportedList) {
    var list = Array.isArray(supportedList) && supportedList.length ? supportedList : SUPPORTED_13;
    var canon = mapToCanonical(raw);
    if (!canon) return null;

    if (list.indexOf(canon) !== -1) return canon;

    // Compatibility with legacy codes used in older pages
    if (canon === 'fil' && list.indexOf('tl') !== -1) return 'tl';
    if (canon === 'id' && list.indexOf('in') !== -1) return 'in';
    if (canon === 'pt' && list.indexOf('pt-BR') !== -1) return 'pt-BR';

    return null;
  }

  function detectDeviceLanguage(supportedList) {
    var candidates = [];
    try {
      if (navigator && Array.isArray(navigator.languages) && navigator.languages.length > 0) {
        candidates = navigator.languages.slice();
      }
    } catch (e) {}

    try {
      if (navigator && navigator.language) candidates.push(navigator.language);
      if (navigator && navigator.userLanguage) candidates.push(navigator.userLanguage);
    } catch (e) {}

    for (var i = 0; i < candidates.length; i++) {
      var matched = resolveSupported(candidates[i], supportedList);
      if (matched) return matched;
    }

    return resolveSupported('en', supportedList) || 'en';
  }

  function getQueryLang() {
    try {
      var params = new URLSearchParams(window.location.search);
      return (params.get('lang') || '').trim();
    } catch (e) {
      return '';
    }
  }

  function getSavedLang() {
    var val = '';
    try {
      val = localStorage.getItem(STORAGE_KEY) || '';
    } catch (e) {
      val = '';
    }
    if (!val) {
      try {
        val = sessionStorage.getItem(STORAGE_KEY) || '';
      } catch (e) {
        val = '';
      }
    }
    return val.trim();
  }

  function saveLang(lang) {
    var canon = mapToCanonical(lang);
    if (!canon) return;
    try {
      localStorage.setItem(STORAGE_KEY, canon);
    } catch (e) {}
    try {
      sessionStorage.setItem(STORAGE_KEY, canon);
    } catch (e) {}
  }

  function clearSavedLang() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
  }

  function resolveInitialLanguage(supportedList) {
    var queryLang = getQueryLang();
    if (queryLang) {
      if (queryLang.toLowerCase() === 'auto') {
        clearSavedLang();
        return { lang: detectDeviceLanguage(supportedList), source: 'device' };
      }
      var fromQuery = resolveSupported(queryLang, supportedList);
      if (fromQuery) {
        return { lang: fromQuery, source: 'query' };
      }
    }

    var savedLang = getSavedLang();
    if (savedLang) {
      var fromSaved = resolveSupported(savedLang, supportedList);
      if (fromSaved) {
        return { lang: fromSaved, source: 'saved' };
      }
    }

    return { lang: detectDeviceLanguage(supportedList), source: 'device' };
  }

  function collectPagePanels() {
    var panels = document.querySelectorAll('.lang-content, .lang-block');
    var map = {};
    var order = [];

    for (var i = 0; i < panels.length; i++) {
      var el = panels[i];
      var id = el.id || '';
      var code = '';
      if (id.indexOf('content-') === 0) {
        code = id.slice('content-'.length);
      } else if (id.indexOf('lang-') === 0) {
        code = id.slice('lang-'.length);
      }
      if (code) {
        map[code] = el;
        order.push(code);
      }
    }

    return { map: map, order: order };
  }

  function getButtonLang(btn) {
    return (btn.getAttribute('data-lang') || btn.getAttribute('data-target') || '').trim();
  }

  function initPolicyPage() {
    var collected = collectPagePanels();
    if (collected.order.length === 0) {
      return; // Hub/index page manages its own dynamic i18n via T9SLang API
    }

    var panelsMap = collected.map;
    var supportedList = collected.order;
    var switcherEl = document.querySelector('.lang-switcher, .lang-toggle');
    var resetBtn = null;

    function updateAutoResetButton(activeLang, isManualSaved) {
      if (!switcherEl) return;
      if (!resetBtn) {
        resetBtn = switcherEl.querySelector('.lang-btn-auto-reset');
      }
      if (!isManualSaved) {
        if (resetBtn && resetBtn.parentNode) {
          resetBtn.style.display = 'none';
        }
        return;
      }

      if (!resetBtn) {
        resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.className = 'lang-btn lang-btn-auto-reset';
        resetBtn.style.opacity = '0.85';
        resetBtn.style.borderStyle = 'dashed';
        resetBtn.addEventListener('click', function () {
          clearSavedLang();
          var detected = detectDeviceLanguage(supportedList);
          applyLanguage(detected, false, false);
        });
        switcherEl.appendChild(resetBtn);
      }

      var canon = mapToCanonical(activeLang) || 'en';
      resetBtn.textContent = '↺ ' + (AUTO_RESET_LABELS[canon] || AUTO_RESET_LABELS.en);
      resetBtn.style.display = '';
    }

    function applyLanguage(lang, persist, isManualSavedOverride) {
      var resolved = resolveSupported(lang, supportedList) || resolveSupported('en', supportedList) || supportedList[0];

      if (persist) {
        saveLang(resolved);
      }

      var panels = document.querySelectorAll('.lang-content, .lang-block');
      for (var i = 0; i < panels.length; i++) {
        panels[i].classList.remove('active');
      }
      if (panelsMap[resolved]) {
        panelsMap[resolved].classList.add('active');
      }

      var buttons = document.querySelectorAll('.lang-btn');
      for (var j = 0; j < buttons.length; j++) {
        var btn = buttons[j];
        if (btn.classList.contains('lang-btn-auto-reset')) continue;
        var bLang = getButtonLang(btn);
        var isActive = (bLang === resolved) || (resolveSupported(bLang, supportedList) === resolved);
        if (isActive) {
          btn.classList.add('active');
          if (btn.hasAttribute('aria-selected')) btn.setAttribute('aria-selected', 'true');
          btn.setAttribute('aria-pressed', 'true');
        } else {
          btn.classList.remove('active');
          if (btn.hasAttribute('aria-selected')) btn.setAttribute('aria-selected', 'false');
          btn.setAttribute('aria-pressed', 'false');
        }
      }

      var htmlLang = mapToCanonical(resolved) || resolved;
      document.documentElement.setAttribute('lang', htmlLang);

      var manualSaved = typeof isManualSavedOverride === 'boolean'
        ? isManualSavedOverride
        : Boolean(persist || getSavedLang());
      updateAutoResetButton(resolved, manualSaved);
    }

    // Expose global handlers for backward compatibility with inline onclick attributes
    global.switchLang = function (lang, persist) {
      var shouldPersist = (typeof persist === 'boolean') ? persist : true;
      applyLanguage(lang, shouldPersist);
    };
    global.setLang = global.switchLang;

    // Attach listeners to buttons that do not already have an inline onclick handler
    var buttons = document.querySelectorAll('.lang-btn');
    for (var k = 0; k < buttons.length; k++) {
      (function (btn) {
        if (btn.classList.contains('lang-btn-auto-reset')) return;
        if (btn.getAttribute('onclick')) return;
        btn.addEventListener('click', function () {
          var selected = getButtonLang(btn);
          if (selected === 'auto') {
            clearSavedLang();
            applyLanguage(detectDeviceLanguage(supportedList), false, false);
          } else {
            applyLanguage(selected || 'en', true, true);
          }
        });
      })(buttons[k]);
    }

    var initial = resolveInitialLanguage(supportedList);
    applyLanguage(initial.lang, false, initial.source === 'saved');
  }

  // Export reusable API for index.html and external scripts
  global.T9SLang = {
    STORAGE_KEY: STORAGE_KEY,
    SUPPORTED_13: SUPPORTED_13.slice(),
    AUTO_RESET_LABELS: AUTO_RESET_LABELS,
    mapToCanonical: mapToCanonical,
    resolveSupported: resolveSupported,
    detectDeviceLanguage: detectDeviceLanguage,
    getQueryLang: getQueryLang,
    getSavedLang: getSavedLang,
    saveLang: saveLang,
    clearSavedLang: clearSavedLang,
    resolveInitialLanguage: resolveInitialLanguage
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPolicyPage);
  } else {
    initPolicyPage();
  }
})(window);
