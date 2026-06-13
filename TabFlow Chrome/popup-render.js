// popup-render.js — TabFlow UI Rendering

// ── Toast Notification System ──
const _toastTimers = {};
function showToast(message, type, duration) {
  type = type || 'info';
  duration = duration || 2500;
  const container = document.getElementById('toast-container');
  if (!container) {
    alert(message);
    return;
  }

  // 去重：相同消息先移除旧的
  const key = message + '|' + type;
  if (_toastTimers[key]) {
    const old = _toastTimers[key].el;
    if (old && old.parentNode) old.parentNode.removeChild(old);
    clearTimeout(_toastTimers[key].timer);
    delete _toastTimers[key];
  }

  // 类型图标
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = 'toast toast-' + type;
  toast.textContent = (icons[type] || '') + ' ' + message;
  container.appendChild(toast);

  const timer = setTimeout(() => {
    toast.classList.add('toast-out');
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
      if (_toastTimers[key]) delete _toastTimers[key];
    }, 300);
  }, duration);
  _toastTimers[key] = { el: toast, timer: timer };
}

function showConfirm(message) {
  return confirm(message);
}

/**
 * HTML 转义，防止 XSS 攻击
 * @param {string} str - 原始字符串
 * @returns {string} 转义后的安全字符串
 */
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ── Button feedback ──
/**
 * 按钮点击反馈动画
 * @param {HTMLButtonElement} btn - 目标按钮元素
 */
async function flashBtn(btn) {
  const orig = btn.textContent;
  btn.textContent = await t('saved');
  btn.style.opacity = '0.8';
  setTimeout(() => {
    btn.textContent = orig;
    btn.style.opacity = '1';
  }, 2000);
}

/**
 * 按钮加载状态管理
 * @param {HTMLButtonElement} btn - 目标按钮
 * @param {boolean} loading - 是否显示加载状态
 * @param {string} [loadingText] - 加载时显示的文本
 * @returns {string} 原始文本（loading=true时返回，用于恢复）
 */
function setBtnLoading(btn, loading, loadingText) {
  if (!btn) return '';
  if (loading) {
    btn._origText = btn.textContent;
    btn._origDisabled = btn.disabled;
    btn.textContent = loadingText || '...';
    btn.disabled = true;
    btn.classList.add('btn-loading');
    return btn._origText;
  } else {
    btn.textContent = btn._origText || '';
    btn.disabled = btn._origDisabled || false;
    btn.classList.remove('btn-loading');
    return '';
  }
}

// ── Category Preview Rendering ──
/**
 * 渲染实时分类预览面板
 * @param {Array} tabs - 标签页数组
 */
async function renderCategoryPreview(tabs) {
  const previewEl = document.getElementById('category-preview');
  if (!previewEl) return;

  if (!useClassification || typeof classifyTabs !== 'function') {
    previewEl.style.display = 'none';
    return;
  }

  const groups = classifyTabs(tabs);
  const groupEntries = Object.entries(groups)
    .sort((a, b) => b[1].tabs.length - a[1].tabs.length);

  if (groupEntries.length === 0) {
    previewEl.style.display = 'none';
    return;
  }

  previewEl.innerHTML = '';

  const titleDiv = document.createElement('div');
  titleDiv.className = 'category-preview-title';
  titleDiv.textContent = await t('smart_group_preview');
  previewEl.appendChild(titleDiv);

  const listDiv = document.createElement('div');
  listDiv.className = 'category-list';

  for (const [categoryId, group] of groupEntries) {
    const percent = Math.round((group.tabs.length / tabs.length) * 100);

    const item = document.createElement('div');
    item.className = 'category-item';

    const left = document.createElement('div');
    left.className = 'category-item-left';
    const iconSpan = document.createElement('span');
    iconSpan.className = 'category-icon';
    iconSpan.textContent = group.icon;
    const nameSpan = document.createElement('span');
    nameSpan.className = 'category-name';
    nameSpan.textContent = group.name;
    left.appendChild(iconSpan);
    left.appendChild(nameSpan);

    const countSpan = document.createElement('span');
    countSpan.className = 'category-count';
    countSpan.textContent = group.tabs.length;

    item.appendChild(left);
    item.appendChild(countSpan);
    listDiv.appendChild(item);

    const bar = document.createElement('div');
    bar.className = 'category-bar';
    const fill = document.createElement('div');
    fill.className = 'category-bar-fill';
    fill.style.width = percent + '%';
    bar.appendChild(fill);
    listDiv.appendChild(bar);
  }

  previewEl.appendChild(listDiv);
  previewEl.style.display = 'block';
}

// ── UI update ──
/**
 * 更新 UI 界面
 * 显示标签页数量
 */
async function updateUI() {
  const tabs = getFilteredTabs();
  const countEl = document.getElementById('tab-count');
  const labelEl = document.getElementById('tab-label');
  const saveBtn = document.getElementById('btn-save');
  const copyBtn = document.getElementById('btn-copy');

  countEl.textContent = tabs.length;

  if (useClassification && typeof getClassificationStats === 'function') {
    const stats = getClassificationStats(tabs);
    const topCat = stats.mostCommonCategory;
    if (topCat && stats.totalCategories > 0) {
      const intoGroupsLabel = await t('into_groups');
      const groupsLabel = await t('groups');
      const topLabel = await t('top');
      labelEl.textContent = intoGroupsLabel + ' ' + stats.totalCategories + ' ' + groupsLabel + ' • ' + topLabel + ': ' + topCat.icon + ' ' + topCat.name;
    } else {
      labelEl.textContent = tabs.length + ' ' + await t('tabs_ready_to_classify');
    }
    renderCategoryPreview(tabs);
  } else {
    // 非分类模式：隐藏预览面板
    const previewEl = document.getElementById('category-preview');
    if (previewEl) previewEl.style.display = 'none';
    if (selectedWindowId === null) {
      labelEl.textContent = tabs.length + ' ' + await t('open_tabs_all_windows');
    } else if (selectedWindowId === currentWindowId) {
      labelEl.textContent = tabs.length + ' ' + await t('open_tabs_this_window');
    } else {
      const select = document.getElementById('window-select');
      const opt = select.selectedOptions[0];
      const name = opt ? opt.textContent.replace(/\s*\(\d+\)$/, '') : 'selected window';
      labelEl.textContent = tabs.length + ' ' + await t('open_tabs') + ' ' + name;
    }
  }

  if (tabs.length === 0) {
    saveBtn.disabled = true;
    saveBtn.textContent = await t('no_tabs');
    copyBtn.disabled = true;
    return;
  }

  saveBtn.disabled = false;
  if (useClassification) {
    saveBtn.textContent = await t('save_by_category');
  } else {
    saveBtn.textContent = await t('save_to_markdown');
  }
  copyBtn.disabled = false;
}

// ── History rendering ──

/**
 * 渲染历史记录列表
 * 显示最近5条导出记录，支持复制、下载和删除操作
 * @returns {Promise<void>}
 */
async function renderHistory() {
  const container = document.getElementById('history-section');
  const list = document.getElementById('history-list');
  if (!container || !list) return;

  const history = await loadHistory();
  allHistory = history; // 保存用于搜索

  if (history.length === 0) {
    container.style.display = 'none';
    return;
  }

  container.style.display = 'block';
  list.innerHTML = '';

  // 获取搜索关键词
  const searchQuery = document.getElementById('history-search-input')?.value.toLowerCase() || '';

  // 过滤历史记录
  const filteredHistory = searchQuery
    ? history.filter(rec => {
        // 搜索 timestamp
        if (rec.timestamp && rec.timestamp.toLowerCase().includes(searchQuery)) return true;
        // 搜索 markdown 缓存
        if (rec.markdown && rec.markdown.toLowerCase().includes(searchQuery)) return true;
        // 搜索结构化数据
        if (rec.urls && rec.urls.length > 0) {
          return rec.urls.some(u => {
            if (u.title && u.title.toLowerCase().includes(searchQuery)) return true;
            if (u.url && u.url.toLowerCase().includes(searchQuery)) return true;
            // 域名搜索：从 URL 提取域名进行匹配
            try {
              const hostname = new URL(u.url).hostname;
              if (hostname.toLowerCase().includes(searchQuery)) return true;
            } catch (e) {}
            // 分类搜索
            if (u.category && u.category.toLowerCase().includes(searchQuery)) return true;
            return false;
          });
        }
        return false;
      })
    : history;

  if (filteredHistory.length === 0 && searchQuery) {
    const noResultsLabel = await t('no_results');
    list.innerHTML = '<div class="no-results">' + noResultsLabel + ' "' + escapeHtml(searchQuery) + '"</div>';
    return;
  }

  // Show last 5
  const recent = filteredHistory.slice(0, 5);
  const tabsLabel = await t('tabs');
  const copyTitle = await t('copy_history');
  const downloadTitle = await t('download_history');
  const restoreTitle = await t('restore_tabs');
  const deleteTitle = await t('delete_history');

  recent.forEach(rec => {
    const item = document.createElement('div');
    item.className = 'history-item';

    // meta
    const meta = document.createElement('div');
    meta.className = 'history-meta';
    const timeSpan = document.createElement('span');
    timeSpan.className = 'history-time';
    timeSpan.textContent = rec.timestamp || '';
    meta.appendChild(timeSpan);
    const countSpan = document.createElement('span');
    countSpan.className = 'history-count';
    countSpan.textContent = rec.tabCount + ' ' + tabsLabel;
    meta.appendChild(countSpan);
    item.appendChild(meta);

    // actions
    const actions = document.createElement('div');
    actions.className = 'history-actions';
    const btns = [
      { action: 'copy', icon: '📋', title: copyTitle },
      { action: 'download', icon: '📥', title: downloadTitle },
      { action: 'restore', icon: '🔄', title: restoreTitle },
      { action: 'delete', icon: '🗑', title: deleteTitle }
    ];
    btns.forEach(b => {
      const btn = document.createElement('button');
      btn.className = 'history-btn' + (b.action === 'delete' ? ' history-btn-del' : '');
      btn.dataset.action = b.action;
      btn.dataset.id = rec.id || '';
      btn.title = b.title;
      btn.textContent = b.icon;
      actions.appendChild(btn);
    });
    item.appendChild(actions);

    list.appendChild(item);
  });

  // If more than 5, show count
  if (history.length > 5) {
    const more = document.createElement('div');
    more.className = 'history-more';
    more.textContent = '+ ' + (history.length - 5) + ' ' + await t('more_exports');
    list.appendChild(more);
  }

  // Bind click events
  list.querySelectorAll('.history-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const action = btn.dataset.action;
      const id = btn.dataset.id;
      const record = history.find(r => r.id === id);
      if (!record) return;

      if (action === 'copy') {
        try {
          let copyContent;
          if (record.hasStructuredData && record.urls && record.urls.length > 0) {
            copyContent = typeof generateMarkdownFromUrls === 'function'
              ? generateMarkdownFromUrls(record.urls, record.options)
              : record.markdown || '';
          } else {
            copyContent = record.markdown || '';
          }
          await navigator.clipboard.writeText(copyContent);
          btn.textContent = '✅';
          setTimeout(() => { btn.textContent = '📋'; }, 1500);
          if (typeof trackEvent === 'function') {
            try { trackEvent('history_copy'); } catch(e) {}
          }
        } catch (err) {
          console.warn('History copy failed:', err);
        }
      } else if (action === 'download') {
        downloadHistoryRecord(record);
        if (typeof trackEvent === 'function') {
          try { trackEvent('history_download'); } catch(e) {}
        }
      } else if (action === 'restore') {
        if (typeof restoreTabsFromRecord === 'function') {
          btn.textContent = '⏳';
          const result = await restoreTabsFromRecord(record);
          if (result.success) {
            btn.textContent = '✅';
            if (typeof trackEvent === 'function') {
              try { trackEvent('history_restore', { tab_count: result.opened }); } catch(e) {}
            }
          } else {
            btn.textContent = '❌';
          }
          setTimeout(() => { btn.textContent = '🔄'; }, 2000);
        }
      } else if (action === 'delete') {
        await deleteHistoryRecord(id);
        if (typeof trackEvent === 'function') {
          try { trackEvent('history_delete'); } catch(e) {}
        }
        renderHistory();
      }
    });
  });

  // Clear All button (bind once via event delegation — handled by initial onReady binding)
  // If clearBtn hasn't been bound yet, bind it here
  const clearBtn = document.getElementById('btn-clear-history');
  if (clearBtn && !clearBtn._bound) {
    clearBtn._bound = true;
    clearBtn.addEventListener('click', async () => {
      await clearAllHistory();
      if (typeof trackEvent === 'function') {
        try { trackEvent('history_clear_all'); } catch(e) {}
      }
      renderHistory();
    });
  }
}
