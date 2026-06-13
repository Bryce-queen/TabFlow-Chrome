// popup-state.js — TabFlow State Management & API Wrappers

// ── Tab data (loaded once, filtered by window selection) ──
let allValidTabs = [];       // 所有窗口的有效标签
let windowTabsMap = {};      // { windowId: [tabs] }
let currentWindowId = null;  // 当前窗口 ID
let selectedWindowId = null; // 下拉框选中值：null=all, number=specific
let isDataLoaded = false;    // 数据是否已加载
let allHistory = [];         // 存储所有历史记录用于搜索
let useClassification = false; // 是否启用 AI 分类模式


/**
 * ext API 调用带超时（ext.* 已返回 Promise）
 * @param {Function} apiFn - ext API 函数引用
 * @param {Array} args - API 参数数组
 * @param {string} name - API 名称（用于日志）
 * @param {number} timeoutMs - 超时毫秒
 * @returns {Promise<any>}
 */
function callChromeApi(apiFn, args, name, timeoutMs) {
  timeoutMs = timeoutMs || 5000;
  return new Promise(function(resolve, reject) {
    const timer = setTimeout(function() {
      reject(new Error('API timeout: ' + name));
    }, timeoutMs);
    apiFn.apply(null, Array.isArray(args) ? args : [args])
      .then(function(result) {
        clearTimeout(timer);
        resolve(result);
      })
      .catch(function(err) {
        clearTimeout(timer);
        reject(err);
      });
  });
}

/**
 * 检查 ext API 是否可用
 * @param {string} apiPath - API 路径，如 'tabs.query' 或 'chrome.tabs.query'
 * @returns {boolean}
 */
function hasChromeApi(apiPath) {
  try {
    if (typeof ext === 'undefined') return false;
    const parts = apiPath.replace('chrome.', '').split('.');
    let current = ext;
    for (let i = 0; i < parts.length; i++) {
      if (!current || typeof current[parts[i]] === 'undefined') return false;
      current = current[parts[i]];
    }
    return typeof current === 'function';
  } catch (e) { return false; }
}

// ── Version (runtime from manifest) ──
let _version = null;
async function getVersion() {
  if (_version) return _version;
  try {
    if (typeof ext !== 'undefined' && ext.runtime && ext.runtime.getURL) {
      // 扩展环境：直接读取 manifest
      const resp = await fetch(ext.runtime.getURL('manifest.json'));
      const manifest = await resp.json();
      _version = manifest.version || '0.0.0';
    } else {
      _version = '0.0.0';
    }
  } catch (e) {
    _version = '0.0.0';
  }
  return _version;
}

/**
 * 同步获取版本号（用于同步上下文如 tSync）
 * 必须在 getVersion() 之后调用，否则返回 null
 * @returns {string|null}
 */
function getVersionSync() {
  return _version || '0.0.0';
}

// ── Window & Tab Loading (Optimized) ──

/**
 * 并行加载所有窗口和标签页数据，减少API调用次数
 * @returns {Promise<{map: Object, windowInfos: Array}>}
 */
async function loadWindowsAndTabs() {
  try {
    // 检查API可用性
    if (!hasChromeApi('tabs.query') || !hasChromeApi('windows.getAll') || !hasChromeApi('windows.getLastFocused')) {
      throw new Error('Chrome tabs/windows APIs not available');
    }

    // 并行执行所有API调用，带错误处理
    const [allTabs, wins, curWin] = await Promise.all([
      callChromeApi(ext.tabs.query, [{}], 'tabs.query').catch(function(err) {
        console.warn('tabs.query failed:', err.message);
        return [];
      }),
      callChromeApi(ext.windows.getAll, [{ populate: false }], 'windows.getAll').catch(function(err) {
        console.warn('windows.getAll failed:', err.message);
        return [];
      }),
      callChromeApi(ext.windows.getLastFocused, [], 'windows.getLastFocused').catch(function(err) {
        console.warn('windows.getLastFocused failed:', err.message);
        return { id: null };
      })
    ]);

    // 验证数据完整性
    if (!Array.isArray(allTabs)) {
      console.warn('Invalid tabs data, expected array');
      return { map: {}, windowInfos: [] };
    }
    if (!Array.isArray(wins)) {
      console.warn('Invalid windows data, expected array');
      return { map: {}, windowInfos: [] };
    }
    if (curWin && curWin.id !== null && curWin.id !== undefined) {
      currentWindowId = curWin.id;
    }

    // 预分配数组长度，过滤无效标签
    const valid = [];
    for (let i = 0; i < allTabs.length; i++) {
      const t = allTabs[i];
      if (!t || typeof t !== 'object') continue;

      const u = t.url || '';
      if (!u || typeof u !== 'string') continue;

      const isBlocked =
        u.startsWith('chrome://') ||
        u.startsWith('chrome-extension://') ||
        u.startsWith('about:') ||
        u.startsWith('moz-extension://') ||
        u.startsWith('edge://') ||
        u.startsWith('opera://') ||
        u.startsWith('brave://') ||
        u.startsWith('vivaldi://') ||
        u.startsWith('file://') ||
        u.startsWith('blob:') ||
        u.startsWith('data:') ||
        u.startsWith('javascript:');

      if (!isBlocked && t.title) {
        valid.push(t);
      }
    }

    // 使用对象键值对高效分组
    const map = {};
    for (let i = 0; i < valid.length; i++) {
      const t = valid[i];
      if (!t || t.windowId === undefined || t.windowId === null) continue;
      if (!map[t.windowId]) map[t.windowId] = [];
      map[t.windowId].push(t);
    }

    // 构建窗口信息数组
    const windowInfos = [];
    for (let i = 0; i < wins.length; i++) {
      const w = wins[i];
      if (!w || w.id === undefined || w.id === null) continue;
      windowInfos.push({
        id: w.id,
        title: (w.title || 'Window ' + w.id).slice(0, 30),
        tabCount: (map[w.id] || []).length,
        isCurrent: w.id === currentWindowId
      });
    }

    isDataLoaded = true;
    return { map: map, windowInfos: windowInfos };
  } catch (err) {
    console.error('loadWindowsAndTabs failed:', err.message);
    isDataLoaded = true;
    return { map: {}, windowInfos: [] };
  }
}

/**
 * 根据当前选中的窗口返回过滤后的标签页列表
 * @returns {Array} 标签页数组
 */
function getFilteredTabs() {
  if (selectedWindowId === null) {
    // All windows
    return allValidTabs;
  }
  return windowTabsMap[selectedWindowId] || [];
}

/**
 * 根据选中的窗口生成对应的 Markdown 内容
 * @param {Array} tabs - 标签页数组
 * @returns {string} Markdown 格式的字符串
 */
function generateMarkdownForSelection(tabs) {
  // If AI classification mode is enabled, use classified markdown
  if (useClassification && typeof generateClassifiedMarkdown === 'function') {
    return generateClassifiedMarkdown(tabs, { showScores: false, groupByCategory: true });
  }

  if (selectedWindowId === null) {
    // All windows mode — group by window
    const groups = [];
    const sortedIds = Object.keys(windowTabsMap).sort();
    sortedIds.forEach(wid => {
      const winTabs = windowTabsMap[wid];
      if (winTabs.length === 0) return;
      // Find window title from dropdown data
      const select = document.getElementById('window-select');
      const opt = select.querySelector('option[value="' + wid + '"]');
      const label = opt ? opt.textContent.replace(/\s*\(\d+\)$/, '') : ('Window ' + wid);
      groups.push({ windowLabel: label, tabs: winTabs });
    });
    return generateMultiWindowMarkdown(groups, allValidTabs.length);
  }
  // Single window mode
  return generateMarkdown(tabs);
}

/**
 * 处理键盘快捷键
 * @param {KeyboardEvent} e
 */
function handleKeyboardShortcuts(e) {
  // Ctrl+S / Cmd+S: 保存到 Markdown
  if ((e.ctrlKey || e.metaKey) && e.key === 's') {
    e.preventDefault();
    const saveBtn = document.getElementById('btn-save');
    if (!saveBtn.disabled) {
      saveBtn.click();
    }
  }

  // Ctrl+C / Cmd+C: 复制到剪贴板 (当焦点不在输入框时)
  if ((e.ctrlKey || e.metaKey) && e.key === 'c' && !isInputFocused()) {
    e.preventDefault();
    const copyBtn = document.getElementById('btn-copy');
    if (!copyBtn.disabled) {
      copyBtn.click();
    }
  }

  // Escape: 关闭弹窗
  if (e.key === 'Escape') {
    window.close();
  }
}

/**
 * 检查是否有输入框获得焦点
 * @returns {boolean}
 */
function isInputFocused() {
  const activeEl = document.activeElement;
  return activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.isContentEditable);
}

// ── Preload version at module load time ──
(async function preloadVersion() {
  try {
    await getVersion();
  } catch (e) {
    // silent — getVersionSync() will use fallback
  }
})();
