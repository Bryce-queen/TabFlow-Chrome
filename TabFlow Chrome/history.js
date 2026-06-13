// history.js — Export history persistence
// Uses ext.storage.local, key: 'export_history'

const HISTORY_KEY = 'export_history';
const MAX_ENTRIES = 50;

/**
 * 从结构化 URL 数据生成 Markdown
 * @param {Array<{title: string, url: string, category?: string}>} urls
 * @param {Object} [options]
 * @returns {string}
 */
function generateMarkdownFromUrls(urls, options) {
  if (!urls || urls.length === 0) return '';

  const hasCategories = urls.some(u => u.category);
  const version = typeof getVersionSync === 'function' ? getVersionSync() : '';
  const timestamp = new Date().toISOString().replace(/T/, ' ').replace(/\..+/, '');

  let md = '# ' + tSync('md_archive_title') + ' — ' + timestamp + '\n\n';

  if (hasCategories) {
    // 按分类分组
    const groups = new Map();
    for (const u of urls) {
      const cat = u.category || tSync('cat_other');
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat).push(u);
    }
    for (const [category, tabs] of groups) {
      md += '## ' + category + ' (' + tabs.length + ')\n\n';
      md += '| # | ' + tSync('md_title_header') + ' | ' + tSync('md_url_header') + ' |\n';
      md += '|---|-------|-----|\n';
      tabs.forEach((tab, i) => {
        const title = (tab.title || 'Untitled').replace(/\|/g, '\\|').replace(/\n/g, ' ').slice(0, 100);
        md += '| ' + (i + 1) + ' | ' + title + ' | ' + (tab.url || '') + ' |\n';
      });
      md += '\n';
    }
  } else {
    md += '| # | ' + tSync('md_title_header') + ' | ' + tSync('md_url_header') + ' |\n';
    md += '|---|-------|-----|\n';
    urls.forEach((tab, i) => {
      const title = (tab.title || 'Untitled').replace(/\|/g, '\\|').replace(/\n/g, ' ').slice(0, 100);
      md += '| ' + (i + 1) + ' | ' + title + ' | ' + (tab.url || '') + ' |\n';
    });
    md += '\n';
  }

  md += '---\n*' + tSync('md_generated_by') + ' ' + version + '*\n';
  return md;
}

/**
 * 保存导出记录到本地存储（结构化存储）
 * @param {string} markdown - Markdown 内容（仅作为缓存，优先从 urls 生成）
 * @param {number} tabCount - 标签页数量
 * @param {Array<{title: string, url: string, category?: string}>} [urls] - 结构化标签数据
 * @param {Object} [options] - 额外选项
 * @returns {Promise<boolean>}
 */
async function saveHistoryRecord(markdown, tabCount, urls, options) {
  if (typeof markdown !== 'string' || markdown.length === 0) {
    console.warn('saveHistoryRecord: invalid markdown');
    return false;
  }

  const now = new Date();
  const id = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
    '-',
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0'),
    '-',
    Math.random().toString(36).slice(2, 8)
  ].join('');

  const timestamp = now.toISOString().replace('T', ' ').slice(0, 16);

  const pad = (n) => String(n).padStart(2, '0');
  const filename = 'tabflow-' +
    now.getFullYear() +
    pad(now.getMonth() + 1) +
    pad(now.getDate()) + '-' +
    pad(now.getHours()) + pad(now.getMinutes()) + pad(now.getSeconds()) +
    '.md';

  const safeTabCount = typeof tabCount === 'number' && tabCount >= 0 ? tabCount : 0;

  // 结构化记录：优先存 urls，markdown 作为缓存
  const record = {
    schemaVersion: 2,
    id: id,
    timestamp: timestamp,
    tabCount: safeTabCount,
    filename: filename,
    urls: Array.isArray(urls) ? urls : [],
    hasStructuredData: Array.isArray(urls) && urls.length > 0,
    markdown: Array.isArray(urls) && urls.length > 0 ? '' : markdown,
    options: options || {}
  };

  try {
    const result = await ext.storage.local.get(HISTORY_KEY);
    let history = Array.isArray(result[HISTORY_KEY]) ? result[HISTORY_KEY] : [];
    history.unshift(record);
    if (history.length > MAX_ENTRIES) {
      history.length = MAX_ENTRIES;
    }
    await ext.storage.local.set({ [HISTORY_KEY]: history });
    return true;
  } catch (err) {
    console.warn('TabFlow: history save failed', err.message);
    if (typeof showToast === 'function') showToast(tSync('export_failed') + ': ' + err.message, 'error');
    return false;
  }
}

/**
 * 从本地存储加载所有历史记录
 * @returns {Promise<Array>} 历史记录数组
 */
// Load all records
async function loadHistory() {
  try {
    const result = await ext.storage.local.get(HISTORY_KEY);
    const data = result[HISTORY_KEY];
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.warn('TabFlow: history load failed', err.message);
    return [];
  }
}

/**
 * 删除单条历史记录
 * @param {string} id - 记录 ID
 * @returns {Promise<Array>} 更新后的历史记录数组
 */
// Delete a single record by id
async function deleteHistoryRecord(id) {
  if (!id || typeof id !== 'string') {
    console.warn('deleteHistoryRecord: invalid id');
    return [];
  }

  try {
    const result = await ext.storage.local.get(HISTORY_KEY);
    let history = Array.isArray(result[HISTORY_KEY]) ? result[HISTORY_KEY] : [];
    history = history.filter(function(r) { return r && r.id !== id; });
    await ext.storage.local.set({ [HISTORY_KEY]: history });
    return history;
  } catch (err) {
    console.warn('TabFlow: history delete failed', err.message);
    if (typeof showToast === 'function') showToast(tSync('import_failed'), 'error');
    return [];
  }
}

/**
 * 清空所有历史记录
 * @returns {Promise<boolean>}
 */
// Clear all history
async function clearAllHistory() {
  try {
    await ext.storage.local.set({ [HISTORY_KEY]: [] });
    return true;
  } catch (err) {
    console.warn('TabFlow: history clear failed', err.message);
    if (typeof showToast === 'function') showToast(tSync('import_failed'), 'error');
    return false;
  }
}

/**
 * 下载历史记录中的 Markdown 文件
 * @param {Object} record - 历史记录对象
 * @returns {boolean} 是否成功
 */
function downloadHistoryRecord(record) {
  if (!record || typeof record !== 'object') {
    console.warn('downloadHistoryRecord: invalid record');
    return false;
  }
  try {
    let mdContent;
    if (record.hasStructuredData && record.urls.length > 0) {
      // 从结构化数据动态生成 Markdown
      mdContent = generateMarkdownFromUrls(record.urls, record.options);
    } else {
      mdContent = record.markdown || '';
    }
    const fn = record.filename || 'tabflow-export.md';
    downloadFile(mdContent, fn, 'text/markdown');
    return true;
  } catch (err) {
    console.warn('TabFlow: download failed', err.message);
    return false;
  }
}

/**
 * 导出所有历史记录为 JSON 文件
 * @returns {Promise<void>}
 */
async function exportHistoryToFile() {
  try {
    const history = await loadHistory();
    if (history.length === 0) {
      showToast(tSync('no_history'), 'warning');
      return;
    }

    // 在导出前，为没有 markdown 缓存的结构化记录生成 markdown
    for (const record of history) {
      if (record.hasStructuredData && !record.markdown && record.urls.length > 0) {
        record.markdown = generateMarkdownFromUrls(record.urls, record.options);
      }
    }

    const exportData = {
      schemaVersion: 2,
      version: getVersionSync() || '0.0.0',
      exportDate: new Date().toISOString(),
      count: history.length,
      records: history
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const now = new Date();
    const filename = 'tabflow-history-' + now.toISOString().slice(0, 10) + '.json';
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch (err) {
    console.error('Export history failed:', err);
    showToast(tSync('export_failed') + ': ' + err.message, 'error');
  }
}

/**
 * 从历史记录的 Markdown 中解析出 URL 列表
 * 支持多种 Markdown 格式：表格行、链接行、纯 URL
 * @param {Object} record - 历史记录对象
 * @returns {Array<string>} 解析出的 URL 数组
 */
function parseUrlsFromRecord(record) {
  if (!record || !record.markdown) return [];

  const urls = [];
  const seen = new Set();
  const markdown = record.markdown;

  // 方法1: 解析 Markdown 表格中的 URL
  // 匹配表格行格式: | 数字 | 标题 | URL |
  const tableLineRegex = /^\|\s*\d+\s*\|.*?\|\s*(https?:\/\/\S+)\s*\|/gm;
  let match;
  while ((match = tableLineRegex.exec(markdown)) !== null) {
    const url = match[1].trim();
    if (!seen.has(url)) {
      seen.add(url);
      urls.push(url);
    }
  }

  // 方法2: 解析 Markdown 链接格式 [title](url)
  const mdLinkRegex = /\[[^\]]+\]\((https?:\/\/[^\s)]+)\)/g;
  while ((match = mdLinkRegex.exec(markdown)) !== null) {
    const url = match[1].trim();
    if (!seen.has(url)) {
      seen.add(url);
      urls.push(url);
    }
  }

  // 方法3: 查找纯文本 URL
  if (urls.length === 0) {
    const plainUrlRegex = /(https?:\/\/[^\s<>"'\u4e00-\u9fa5]+)/g;
    while ((match = plainUrlRegex.exec(markdown)) !== null) {
      let url = match[1].trim();
      // 去掉末尾可能附着的标点符号
      url = url.replace(/[)|>\].,;!?]+$/, '');
      if (!seen.has(url) && url.length > 10 && !url.includes('tabflow')) {
        seen.add(url);
        urls.push(url);
      }
    }
  }

  return urls;
}

/**
 * 解析智能分组格式的历史记录，提取带分类信息的完整标签数据
 * @param {Object} record - 历史记录对象
 * @returns {Array<{title: string, url: string, category: string}>} 带分类的标签数组
 */
function parseClassifiedRecord(record) {
  if (!record || !record.markdown) return [];

  const tabs = [];
  const markdown = record.markdown;
  const lines = markdown.split('\n');
  let currentCategory = 'Other';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // 检测分类标题行: ## Category Name (count)
    const categoryMatch = line.match(/^##\s+(.+?)\s+\((\d+)\)/);
    if (categoryMatch) {
      currentCategory = categoryMatch[1].trim();
      continue;
    }

    // 检测表格行: | # | Title | URL |
    const tableMatch = line.match(/^\|\s*\d+\s*\|\s*(.+?)\s*\|\s*(https?:\/\/\S+)\s*\|/);
    if (tableMatch) {
      const title = tableMatch[1].trim();
      const url = tableMatch[2].trim();
      tabs.push({ title: title, url: url, category: currentCategory });
      continue;
    }

    // 检测 Markdown 链接: [title](url)
    const mdLinkMatch = line.match(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g);
    if (mdLinkMatch && !tableMatch) {
      for (const match of mdLinkMatch) {
        const linkParts = match.match(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/);
        if (linkParts) {
          tabs.push({ title: linkParts[1], url: linkParts[2], category: currentCategory });
        }
      }
    }
  }

  return tabs;
}

/**
 * 从历史记录恢复标签页（在新标签页中打开），智能分组模式下使用 Chrome Tab Groups API
 * @param {Object} record - 历史记录对象
 * @returns {Promise<{success: boolean, opened: number, message: string}>}
 */
async function restoreTabsFromRecord(record) {
  try {
    let simpleUrls = [];
    let classifiedTabs = [];

    if (record.hasStructuredData && record.urls.length > 0) {
      // 从结构化数据直接获取
      simpleUrls = record.urls.map(u => u.url).filter(u => u && u.startsWith('http'));
      classifiedTabs = record.urls.filter(u => u.url && u.title);
    } else {
      // 降级：从 Markdown 解析
      classifiedTabs = parseClassifiedRecord(record);
      simpleUrls = parseUrlsFromRecord(record);
    }

    if (simpleUrls.length === 0) {
      return { success: false, opened: 0, message: tSync('md_no_urls_found') };
    }

    // 提示用户即将打开的标签数量
    const confirmMsg = tSync('md_open_tabs_confirm', {count: simpleUrls.length});
    if (typeof showConfirm === 'function' ? !showConfirm(confirmMsg) : !confirm(confirmMsg)) {
      return { success: false, opened: 0, message: tSync('md_cancelled') };
    }

    // 检查是否支持 Tab Groups API
    const hasGroupsSupport = ext.tabGroups.isSupported();
    const canCreateGroups = ext.tabGroups.canCreate();
    const useGroups = hasGroupsSupport && canCreateGroups && classifiedTabs.length > 0 && hasMultipleCategories(classifiedTabs);

    let opened = 0;
    let groupsCreated = 0;

    if (useGroups) {
      // ====== 方法 A: 使用 Tab Groups API ======
      const tabsByCategory = new Map();
      for (const tab of classifiedTabs) {
        if (!tabsByCategory.has(tab.category)) {
          tabsByCategory.set(tab.category, []);
        }
        tabsByCategory.get(tab.category).push(tab);
      }

      // 按分类创建标签和标签组
      for (const [categoryName, tabsInCategory] of tabsByCategory) {
        const tabIds = [];
        // 分批创建该分类下的所有标签
        const BATCH_SIZE = 10;
        const BATCH_DELAY = 150;
        for (let i = 0; i < tabsInCategory.length; i += BATCH_SIZE) {
          const batch = tabsInCategory.slice(i, i + BATCH_SIZE);
          await Promise.all(batch.map(async (tab) => {
            try {
              const createdTab = await ext.tabs.create({ url: tab.url, active: false });
              if (createdTab) {
                tabIds.push(createdTab.id);
                opened++;
              }
            } catch (e) {
              console.warn('Create tab failed:', tab.url);
            }
          }));
          if (i + BATCH_SIZE < tabsInCategory.length) {
            await new Promise(r => setTimeout(r, BATCH_DELAY));
          }
        }

        // 将这些标签加入一个 Tab Group
        if (tabIds.length >= 2) {
          try {
            if (canCreateGroups === true) {
              // Chrome/Edge: 使用 ext.tabGroups.create
              await ext.tabGroups.create({ tabIds: tabIds });
            } else if (canCreateGroups === 'tabs_group') {
              // Firefox 138+: 使用 ext.tabs.group
              await ext.tabs.group({ tabIds: tabIds });
            }
            // 为标签组设置标题和颜色
            const firstId = tabIds[0];
            const tempGroup = await ext.tabs.get(firstId);
            if (tempGroup && tempGroup.groupId && tempGroup.groupId > 0) {
              try {
                await ext.tabGroups.update(tempGroup.groupId, { title: categoryName, color: 'blue', collapsed: true });
                groupsCreated++;
              } catch (e) {
                console.warn('Group update failed:', e);
              }
            }
          } catch (e) {
            console.warn('Tab group create failed:', e);
          }
        }
      }
    } else {
      // ====== 方法 B: 分批创建标签 ======
      const BATCH_SIZE = 10;
      const BATCH_DELAY = 200;
      for (let i = 0; i < simpleUrls.length; i += BATCH_SIZE) {
        const batch = simpleUrls.slice(i, i + BATCH_SIZE);
        await Promise.all(batch.map(async (url, idx) => {
          try {
            const created = await ext.tabs.create({ url: url, active: i === 0 && idx === 0 });
            if (created) opened++;
          } catch (e) {
            console.warn('Tab create failed:', url);
          }
        }));
        // 批次间停顿
        if (i + BATCH_SIZE < simpleUrls.length) {
          await new Promise(r => setTimeout(r, BATCH_DELAY));
        }
      }
    }

    // 构造返回消息
    let message = tSync('md_opened_tabs', {count: opened});
    if (groupsCreated > 0) {
      message += ' ' + tSync('md_in_groups', {count: groupsCreated});
    }

    return {
      success: true,
      opened: opened,
      message: message
    };
  } catch (err) {
    console.error('Restore tabs failed:', err);
    return { success: false, opened: 0, message: 'Failed: ' + err.message };
  }
}

/**
 * 判断记录中的标签是否属于多个不同分类
 * @param {Array} tabs - 带分类的标签数组
 * @returns {boolean} 是否有多个分类
 */
function hasMultipleCategories(tabs) {
  const categories = new Set(tabs.map(t => t.category));
  return categories.size >= 2;
}

/**
 * 从 JSON 文件导入历史记录
 * @param {File} file - 用户选择的文件
 * @returns {Promise<{success: boolean, imported: number, message: string}>}
 */
async function importHistoryFromFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = JSON.parse(e.target.result);

        // 验证数据格式
        if (!data.records || !Array.isArray(data.records)) {
          resolve({ success: false, imported: 0, message: tSync('invalid_file_format') });
          return;
        }

        // 严格校验单条记录字段
        const validRecords = data.records.filter(r => {
          if (!r || typeof r !== 'object') return false;
          if (!r.id || typeof r.id !== 'string') return false;
          if (!r.timestamp || typeof r.timestamp !== 'string') return false;
          // 必须有 markdown 或 urls
          if (!r.markdown && (!r.urls || !Array.isArray(r.urls) || r.urls.length === 0)) return false;
          // urls 中的每项必须有 url
          if (r.urls && Array.isArray(r.urls)) {
            r.urls = r.urls.filter(u => u && typeof u.url === 'string' && u.url.startsWith('http'));
          }
          return true;
        });

        // 获取现有历史
        const result = await ext.storage.local.get(HISTORY_KEY);
        const existingHistory = result[HISTORY_KEY] || [];

        // 合并记录，避免重复
        const existingIds = new Set(existingHistory.map(r => r.id));
        const newRecords = validRecords.filter(r => !existingIds.has(r.id));

        // 合并并排序
        const mergedHistory = [...newRecords, ...existingHistory].slice(0, MAX_ENTRIES);

        // 保存
        await ext.storage.local.set({ [HISTORY_KEY]: mergedHistory });

        resolve({
          success: true,
          imported: newRecords.length,
          message: tSync('successfully_imported_records', {count: newRecords.length})
        });
      } catch (err) {
        console.error('Import failed:', err);
        resolve({ success: false, imported: 0, message: tSync('failed_to_parse_file') + ': ' + err.message });
      }
    };
    reader.onerror = () => {
      resolve({ success: false, imported: 0, message: tSync('failed_to_read_file') });
    };
    reader.readAsText(file);
  });
}
