// popup.js — TabFlow main entry (onReady + init only)

// ── DOM Ready ──
(function init() {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onReady);
  } else {
    onReady();
  }
})();

/**
 * DOM 加载完成后初始化应用
 * 加载窗口和标签页数据，渲染 UI
 * @returns {Promise<void>}
 */
async function onReady() {
  // Initialize theme (before DOM render so theme is applied immediately)
  applyTheme(getStoredTheme());

  // Theme toggle button
  const themeBtn = document.getElementById('btn-theme');
  if (themeBtn) {
    themeBtn.addEventListener('click', toggleTheme);
  }

  // 初始化多语言
  if (typeof initI18n === 'function') {
    await initI18n();
  }

  // Fire-and-forget analytics
  if (typeof trackEvent === 'function') {
    try { trackEvent('popup_opened'); } catch(e) {}
  }

  // ── Load windows and tabs ──
  try {
    const { map, windowInfos } = await loadWindowsAndTabs();
    windowTabsMap = map;
    allValidTabs = Object.values(map).flat();
  } catch (err) {
    console.error('TabFlow: window/tab load failed', err);
    document.getElementById('tab-count').textContent = 'Err';
    return;
  }

  // ── Populate window selector ──
  const selectEl = document.getElementById('window-select');
  const selectorDiv = document.querySelector('.window-selector');

  selectEl.innerHTML = '';

  // "Current Window" option (default)
  const curOpt = document.createElement('option');
  curOpt.value = 'current';
  curOpt.textContent = await t('current_window');
  selectEl.appendChild(curOpt);

  // Individual window options
  Object.keys(windowTabsMap).forEach(wid => {
    const tabs = windowTabsMap[wid];
    const winInfo = windowInfos.find(w => String(w.id) === String(wid));
    const opt = document.createElement('option');
    opt.value = wid;
    const name = winInfo ? winInfo.title : ('Window ' + wid);
    opt.textContent = name + ' (' + tabs.length + ')';
    selectEl.appendChild(opt);
  });

  // "All Windows" option
  const allOpt = document.createElement('option');
  allOpt.value = 'all';
  const totalLabel = await t('total');
  allOpt.textContent = await t('all_windows') + ' (' + allValidTabs.length + ' ' + totalLabel + ')';
  selectEl.appendChild(allOpt);

  // Hide selector if only 1 window
  const windowCount = Object.keys(windowTabsMap).length;
  if (selectorDiv && windowCount <= 1) {
    selectorDiv.classList.add('single-window');
  }

  // ── Set initial selection + render ──
  selectedWindowId = currentWindowId;
  selectEl.value = 'current';
  updateUI();

  // ── Set version display ──
  document.getElementById('version').textContent = 'v' + await getVersion();

  // ── Dropdown change handler ──
  selectEl.addEventListener('change', function() {
    const val = selectEl.value;
    if (val === 'all') {
      selectedWindowId = null;
    } else if (val === 'current') {
      selectedWindowId = currentWindowId;
    } else {
      selectedWindowId = Number(val);
    }
    updateUI();
  });

  // ── Save & Copy buttons (bind once, read state on click) ──
  const saveBtn = document.getElementById('btn-save');
  const copyBtn = document.getElementById('btn-copy');

  saveBtn.addEventListener('click', async function() {
    const tabs = getFilteredTabs();
    if (tabs.length === 0) return;
    if (typeof trackEvent === 'function') {
      try { trackEvent('save_clicked', { tab_count: tabs.length }); } catch(e) {}
    }
    try {
      const md = generateMarkdownForSelection(tabs);
      downloadMarkdown(md);
      const totalCount = selectedWindowId === null ? allValidTabs.length : tabs.length;
      // 批量分类（性能优化：避免对每个 tab 单独调用 classifyTab）
      let classifiedMap = {};
      if (useClassification && typeof classifyTabs === 'function') {
        const groups = classifyTabs(tabs);
        for (const [catId, group] of Object.entries(groups)) {
          for (const tab of group.tabs) {
            classifiedMap[tab.url] = group.name;
          }
        }
      }
      const urls = tabs.map(t => ({
        title: t.title || '',
        url: t.url || '',
        category: classifiedMap[t.url] || ''
      }));
      await saveHistoryRecord(md, totalCount, urls, {
        exportMode: selectedWindowId === null ? 'all_windows' : 'current_window',
        classification: useClassification ? 'smart' : 'classic',
        windowId: selectedWindowId || null
      });
      if (typeof recordExport === 'function') await recordExport(totalCount);
      if (typeof recordWindowSize === 'function') await recordWindowSize(totalCount);
      renderHistory();
      flashBtn(saveBtn);
      if (typeof trackEvent === 'function') {
        try { trackEvent('save_success', { tab_count: totalCount }); } catch(e) {}
      }
    } catch (err) {
      console.error('Save failed:', err);
      showToast(tSync('export_failed') + ': ' + err.message, 'error');
    }
  });

  copyBtn.addEventListener('click', async function() {
    const tabs = getFilteredTabs();
    if (tabs.length === 0) return;
    if (typeof trackEvent === 'function') {
      try { trackEvent('copy_clicked', { tab_count: tabs.length }); } catch(e) {}
    }
    try {
      const md = generateMarkdownForSelection(tabs);
      await navigator.clipboard.writeText(md);
      const totalCount = selectedWindowId === null ? allValidTabs.length : tabs.length;
      // 批量分类（复用 save 按钮的逻辑）
      let classifiedMap = {};
      if (useClassification && typeof classifyTabs === 'function') {
        const groups = classifyTabs(tabs);
        for (const [catId, group] of Object.entries(groups)) {
          for (const tab of group.tabs) {
            classifiedMap[tab.url] = group.name;
          }
        }
      }
      const urls = tabs.map(t => ({
        title: t.title || '',
        url: t.url || '',
        category: classifiedMap[t.url] || ''
      }));
      await saveHistoryRecord(md, totalCount, urls, {
        exportMode: selectedWindowId === null ? 'all_windows' : 'current_window',
        classification: useClassification ? 'smart' : 'classic',
        windowId: selectedWindowId || null
      });
      if (typeof recordExport === 'function') await recordExport(totalCount);
      if (typeof recordWindowSize === 'function') await recordWindowSize(totalCount);
      renderHistory();
      flashBtn(copyBtn);
      if (typeof trackEvent === 'function') {
        try { trackEvent('copy_success'); } catch(e) {}
      }
    } catch (err) {
      console.error('Copy failed:', err);
      showToast(tSync('export_failed') + ': ' + err.message, 'error');
    }
  });

  // ── Mode toggle (Classic vs Smart Groups) ──
  const btnClassic = document.getElementById('btn-mode-classic');
  const btnClassify = document.getElementById('btn-mode-classify');

  async function setMode(classifyMode) {
    useClassification = classifyMode;
    if (classifyMode) {
      btnClassify.classList.add('mode-btn-active');
      btnClassic.classList.remove('mode-btn-active');
    } else {
      btnClassic.classList.add('mode-btn-active');
      btnClassify.classList.remove('mode-btn-active');
    }
    await updateUI();
  }

  if (btnClassic && btnClassify) {
    btnClassic.addEventListener('click', () => {
      setMode(false);
      if (typeof trackEvent === 'function') {
        try { trackEvent('mode_change', { mode: 'classic' }); } catch(e) {}
      }
    });

    btnClassify.addEventListener('click', () => {
      setMode(true);
      if (typeof trackEvent === 'function') {
        try { trackEvent('mode_change', { mode: 'smart_groups' }); } catch(e) {}
      }
    });
  }

  // ── Load & render history ──
  renderHistory();

  // ── Keyboard shortcuts ──
  document.addEventListener('keydown', handleKeyboardShortcuts);

  // ── Import/Export buttons ──
  document.getElementById('btn-export-history').addEventListener('click', async () => {
    await exportHistoryToFile();
    if (typeof trackEvent === 'function') {
      try { trackEvent('history_export'); } catch(e) {}
    }
  });

  document.getElementById('btn-import-history').addEventListener('click', () => {
    document.getElementById('file-import').click();
  });

  document.getElementById('file-import').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const result = await importHistoryFromFile(file);
    showToast(result.message, result.success ? 'success' : 'error');
    renderHistory();

    if (typeof trackEvent === 'function') {
      try { trackEvent('history_import', { success: result.success, count: result.imported }); } catch(e) {}
    }

    // 清空文件输入，允许重复选择同一文件
    e.target.value = '';
  });

  // ── Full Session Export ──
  const sessionExportBtn = document.getElementById('btn-session-export');
  if (sessionExportBtn) {
    sessionExportBtn.addEventListener('click', async () => {
      try {
        if (typeof trackEvent === 'function') {
          try { trackEvent('session_export_clicked'); } catch(e) {}
        }
        const sessionData = await generateFullSessionExport(true);
        if (typeof downloadSessionJson === 'function') {
          downloadSessionJson(sessionData);
        }
        // 记录到统计
        if (typeof recordExport === 'function' && sessionData.totalTabs) {
          await recordExport(sessionData.totalTabs);
        }
        // 也保存到历史记录（简化为摘要）
        const sessionTitle = await t('session_export_title');
        const exportedLabel = await t('exported');
        const totalWindowsLabel = await t('total_windows');
        const totalTabsLabel = await t('total_tabs');
        const totalGroupsLabel = await t('total_groups');
        const generatedByLabel = await t('generated_by');
        const footerLabel = await t('full_session_export_footer');

        const summaryMd = '# ' + sessionTitle + '\n\n' +
          exportedLabel + ': ' + sessionData.dateReadable + '\n\n' +
          '- **' + totalWindowsLabel + ':** ' + sessionData.totalWindows + '\n' +
          '- **' + totalTabsLabel + ':** ' + sessionData.totalTabs + '\n' +
          '- **' + totalGroupsLabel + ':** ' + sessionData.totalGroups + '\n\n' +
          '*' + generatedByLabel + ' v' + (await getVersion()) + ' - ' + footerLabel + '*\n';
        await saveHistoryRecord(summaryMd, sessionData.totalTabs, []);
        renderHistory();
        flashBtn(sessionExportBtn);
        if (typeof trackEvent === 'function') {
          try { trackEvent('session_export_success', { windows: sessionData.totalWindows, tabs: sessionData.totalTabs }); } catch(e) {}
        }
      } catch (err) {
        console.error('Session export failed:', err);
        showToast(await t('session_export_failed') + ': ' + err.message, 'error');
      }
    });
  }

  // ── Full Session Import ──
  const sessionImportBtn = document.getElementById('btn-session-import');
  if (sessionImportBtn) {
    sessionImportBtn.addEventListener('click', () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json';
      input.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        try {
          if (typeof trackEvent === 'function') {
            try { trackEvent('session_import_clicked'); } catch(e) {}
          }

          const reader = new FileReader();
          reader.onload = async (event) => {
            try {
              const sessionData = JSON.parse(event.target.result);
              const confirmMsg = await t('restore_session_confirm') + ' ' +
                (sessionData.totalTabs || 'multiple') + ' ' + await t('tabs_in') + ' ' +
                (sessionData.totalWindows || 'new') + ' ' + await t('windows') + '.';

              if (!showConfirm(confirmMsg)) {
                return;
              }

              setBtnLoading(sessionImportBtn, true, '⏳ ...');

              const result = await restoreSessionFromJson(sessionData, true);
              if (result.success) {
                const msg = await t('restore_success') + ': ' + result.openedWindows + ' ' + await t('window_s') + ', ' +
                  result.openedTabs + ' ' + await t('tab_s') + ', ' + result.openedGroups + ' ' + await t('group_s') + '.';
                showToast(msg, 'success');
                setBtnLoading(sessionImportBtn, false);
                if (typeof trackEvent === 'function') {
                  try { trackEvent('session_import_success', { windows: result.openedWindows, tabs: result.openedTabs, groups: result.openedGroups }); } catch(e) {}
                }
              } else {
                showToast(await t('restore_failed'), 'error');
                setBtnLoading(sessionImportBtn, false);
              }
            } catch (parseErr) {
              showToast(await t('invalid_session_file') + ': ' + parseErr.message, 'error');
              setBtnLoading(sessionImportBtn, false);
            }
          };
          reader.readAsText(file);
        } catch (err) {
          console.error('Session import failed:', err);
          showToast(await t('restore_failed') + ': ' + err.message, 'error');
          setBtnLoading(sessionImportBtn, false);
        }
      };
      input.click();
    });
  }

  // ── Search functionality ──
  const searchInput = document.getElementById('history-search-input');
  if (searchInput) {
    // 防抖搜索
    let searchTimeout;
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        renderHistory();
      }, 300);
    });
  }

  // ── Settings Modal ──
  const settingsBtn = document.getElementById('btn-settings');
  const settingsModal = document.getElementById('settings-modal');
  const closeSettingsBtn = document.getElementById('btn-close-settings');
  const templateEditor = document.getElementById('template-editor');
  const languageSelect = document.getElementById('language-select');

  if (settingsBtn && settingsModal) {
    // 打开设置
    settingsBtn.addEventListener('click', async () => {
      settingsModal.style.display = 'flex';

      // 加载当前模板
      if (typeof getTemplate === 'function') {
        const template = await getTemplate();
        templateEditor.value = template;
      }

      // 加载当前语言
      if (typeof getCurrentLanguage === 'function') {
        const lang = await getCurrentLanguage();
        languageSelect.value = lang;
      }

      // 加载当前主题
      const themeSelect = document.getElementById('theme-select');
      if (themeSelect) {
        themeSelect.value = getStoredTheme();
      }

      // 加载使用统计
      if (typeof getStats === 'function') {
        try {
          const stats = await getStats();
          const statTotal = document.getElementById('stat-total');
          const statTabs = document.getElementById('stat-tabs');
          const statAvg = document.getElementById('stat-avg');
          const statDaily = document.getElementById('stat-daily');
          if (statTotal) statTotal.textContent = stats.totalExports || 0;
          if (statTabs) statTabs.textContent = stats.totalTabs || 0;
          const avgTabs = stats.totalExports > 0 ? (stats.totalTabs / stats.totalExports).toFixed(1) : 0;
          if (statAvg) statAvg.textContent = avgTabs;
          const avgDaily = stats.dailyStats && stats.dailyStats.length > 0
            ? (stats.dailyStats.reduce((s, d) => s + d.exports, 0) / stats.dailyStats.length).toFixed(1)
            : 0;
          if (statDaily) statDaily.textContent = avgDaily;
        } catch (e) {
          console.warn('Failed to load stats:', e);
        }
      }
    });

    // 关闭设置
    closeSettingsBtn.addEventListener('click', () => {
      settingsModal.style.display = 'none';
    });

    // 点击模态框外部关闭
    settingsModal.addEventListener('click', (e) => {
      if (e.target === settingsModal) {
        settingsModal.style.display = 'none';
      }
    });

    // 保存模板
    document.getElementById('btn-save-template').addEventListener('click', async () => {
      const template = templateEditor.value;
      if (typeof saveTemplate === 'function') {
        await saveTemplate(template);
        showToast(await t('template_saved'), 'success');
      }
    });

    // 重置模板
    document.getElementById('btn-reset-template').addEventListener('click', async () => {
      if (typeof resetTemplate === 'function') {
        await resetTemplate();
        const defaultTemplate = await getTemplate();
        templateEditor.value = defaultTemplate;
        showToast(await t('template_reset'), 'success');
      }
    });

    // 切换主题
    const themeSelect = document.getElementById('theme-select');
    if (themeSelect) {
      themeSelect.addEventListener('change', () => {
        const theme = themeSelect.value;
        setStoredTheme(theme);
        applyTheme(theme);
      });
    }

    // 切换语言
    languageSelect.addEventListener('change', async () => {
      const lang = languageSelect.value;
      if (typeof setLanguage === 'function') {
        await setLanguage(lang);
        // 重新初始化多语言
        if (typeof initI18n === 'function') {
          await initI18n();
        }
        // 重新本地化 window-select 动态选项
        const selectEl = document.getElementById('window-select');
        if (selectEl) {
          const currentVal = selectEl.value;
          const opts = selectEl.options;
          for (let i = 0; i < opts.length; i++) {
            const opt = opts[i];
            if (opt.value === 'current') {
              opt.textContent = await t('current_window');
            } else if (opt.value === 'all') {
              const totalLabel = await t('total');
              opt.textContent = await t('all_windows') + ' (' + allValidTabs.length + ' ' + totalLabel + ')';
            }
            // 窗口选项保持不变（窗口名称不翻译）
          }
          selectEl.value = currentVal;
        }
        // 重新渲染 UI 和历史记录
        await updateUI();
        renderHistory();
      }
    });
  }
}
