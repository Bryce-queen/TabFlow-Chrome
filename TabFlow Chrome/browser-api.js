// browser-api.js — Cross-browser compatibility layer
// Supports Chrome, Edge (Chromium), and Firefox (Gecko)
// Must be loaded BEFORE all other scripts in popup.html

(function() {
  'use strict';

  // ── Detect browser environment ──
  const isFirefox = typeof browser !== 'undefined' && browser.runtime && browser.runtime.getBrowserInfo;
  const hasBrowserAPI = typeof browser !== 'undefined' && browser.tabs;
  const hasChromeAPI = typeof chrome !== 'undefined' && chrome.tabs;

  // ── Unified API namespace ──
  // All code should use `ext` instead of `chrome` or `browser` directly
  const ext = {};

  // ── Storage API ──
  ext.storage = {
    local: {
      get: function(keys) {
        if (hasBrowserAPI) return browser.storage.local.get(keys);
        if (hasChromeAPI) return promisifyChrome(chrome.storage.local.get, keys);
        return Promise.resolve({});
      },
      set: function(items) {
        if (hasBrowserAPI) return browser.storage.local.set(items);
        if (hasChromeAPI) return promisifyChrome(chrome.storage.local.set, items);
        return Promise.resolve();
      }
    }
  };

  // ── Tabs API ──
  ext.tabs = {
    query: function(queryInfo) {
      if (hasBrowserAPI) return browser.tabs.query(queryInfo);
      if (hasChromeAPI) return promisifyChrome(chrome.tabs.query, queryInfo);
      return Promise.resolve([]);
    },
    create: function(createProperties) {
      if (hasBrowserAPI) return browser.tabs.create(createProperties);
      if (hasChromeAPI) return promisifyChrome(chrome.tabs.create, createProperties);
      return Promise.resolve(null);
    },
    get: function(tabId) {
      if (hasBrowserAPI) return browser.tabs.get(tabId);
      if (hasChromeAPI) return promisifyChrome(chrome.tabs.get, tabId);
      return Promise.resolve(null);
    },
    // Firefox 138+: tabs.group() to group tabs
    group: function(options) {
      if (hasBrowserAPI && browser.tabs.group) return browser.tabs.group(options);
      if (hasChromeAPI && chrome.tabs.group) return promisifyChrome(chrome.tabs.group, options);
      return Promise.resolve(-1);
    },
    // Firefox 138+: tabs.ungroup() to ungroup tabs
    ungroup: function(groupId) {
      if (hasBrowserAPI && browser.tabs.ungroup) return browser.tabs.ungroup(groupId);
      if (hasChromeAPI && chrome.tabs.ungroup) return promisifyChrome(chrome.tabs.ungroup, groupId);
      return Promise.resolve();
    }
  };

  // ── Windows API ──
  ext.windows = {
    getAll: function(getInfo) {
      if (hasBrowserAPI) return browser.windows.getAll(getInfo);
      if (hasChromeAPI) return promisifyChrome(chrome.windows.getAll, getInfo);
      return Promise.resolve([]);
    },
    getLastFocused: function(getInfo) {
      if (hasBrowserAPI) return browser.windows.getLastFocused(getInfo);
      if (hasChromeAPI) return promisifyChrome(chrome.windows.getLastFocused, getInfo);
      return Promise.resolve({ id: null });
    },
    create: function(createData) {
      if (hasBrowserAPI) return browser.windows.create(createData);
      if (hasChromeAPI) return promisifyChrome(chrome.windows.create, createData);
      return Promise.resolve(null);
    }
  };

  // ── TabGroups API ──
  // Chrome/Edge: chrome.tabGroups (create, update, query)
  // Firefox 139+: browser.tabGroups (get, move, query, update) + browser.tabs.group()
  // Firefox < 139: Not supported
  ext.tabGroups = {
    isSupported: function() {
      if (hasBrowserAPI) return typeof browser.tabGroups !== 'undefined';
      if (hasChromeAPI) return typeof chrome.tabGroups !== 'undefined';
      return false;
    },
    canCreate: function() {
      // Chrome/Edge: can create via tabGroups.create
      if (hasChromeAPI && chrome.tabGroups && chrome.tabGroups.create) return true;
      // Firefox 139+: must use tabs.group() instead
      if (hasBrowserAPI && browser.tabs.group) return 'tabs_group';
      return false;
    },
    query: function(queryInfo) {
      if (hasBrowserAPI && browser.tabGroups && browser.tabGroups.query) {
        return browser.tabGroups.query(queryInfo);
      }
      if (hasChromeAPI && chrome.tabGroups && chrome.tabGroups.query) {
        return promisifyChrome(chrome.tabGroups.query, queryInfo);
      }
      return Promise.resolve([]);
    },
    create: function(options) {
      // Chrome/Edge: use chrome.tabGroups.create
      if (hasChromeAPI && chrome.tabGroups && chrome.tabGroups.create) {
        return promisifyChrome(chrome.tabGroups.create, options);
      }
      // Firefox: use browser.tabs.group() — not supported via tabGroups.create
      return Promise.resolve(null);
    },
    update: function(groupId, updateProperties) {
      if (hasBrowserAPI && browser.tabGroups && browser.tabGroups.update) {
        return browser.tabGroups.update(groupId, updateProperties);
      }
      if (hasChromeAPI && chrome.tabGroups && chrome.tabGroups.update) {
        return promisifyChrome(chrome.tabGroups.update, [groupId, updateProperties]);
      }
      return Promise.resolve();
    }
  };

  // ── Runtime API ──
  ext.runtime = {
    getURL: function(path) {
      if (hasBrowserAPI) return browser.runtime.getURL(path);
      if (hasChromeAPI) return chrome.runtime.getURL(path);
      return path;
    },
    getBrowserInfo: function() {
      if (hasBrowserAPI && browser.runtime.getBrowserInfo) {
        return browser.runtime.getBrowserInfo();
      }
      // Chrome/Edge: detect via userAgent
      return Promise.resolve({
        name: getBrowserName(),
        vendor: 'chromium',
        version: navigator.userAgent.match(/Chrome\/([\d.]+)/)?.[1] || '0'
      });
    }
  };

  // ── Helper: Promisify Chrome callback-style API ──
  function promisifyChrome(fn, args) {
    return new Promise(function(resolve, reject) {
      try {
        const callback = function(result) {
          if (chrome.runtime && chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else {
            resolve(result);
          }
        };
        if (Array.isArray(args)) {
          fn.apply(null, args.concat([callback]));
        } else {
          fn(args, callback);
        }
      } catch (err) {
        reject(err);
      }
    });
  }

  // ── Helper: Get browser name from userAgent ──
  function getBrowserName() {
    const ua = navigator.userAgent;
    if (ua.includes('Firefox/')) return 'Firefox';
    if (ua.includes('Edg/')) return 'Edge';
    if (ua.includes('OPR/') || ua.includes('Opera/')) return 'Opera';
    if (ua.includes('Brave/')) return 'Brave';
    if (ua.includes('Vivaldi/')) return 'Vivaldi';
    if (ua.includes('Chrome/')) return 'Chrome';
    return 'Unknown';
  }

  // ── Expose to global scope ──
  window.ext = ext;

  console.log('TabFlow: Browser compatibility layer loaded — ' + getBrowserName());
})();
