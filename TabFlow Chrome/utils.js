// utils.js — Markdown generation & download helpers

/**
 * 通用文件下载函数
 * @param {string} content - 文件内容
 * @param {string} filename - 文件名
 * @param {string} mimeType - MIME 类型
 */
function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType + ';charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * 生成单个窗口的标签页 Markdown 格式
 * @param {Array} tabs - 标签页数组
 * @returns {string} Markdown 格式的字符串
 */
function generateMarkdown(tabs) {
  const now = new Date();
  const timestamp = now.toISOString().replace(/T/, ' ').replace(/\..+/, '');
  const dateStr = now.toISOString().slice(0, 10);

  let md = '# ' + tSync('md_archive_title') + ' — ' + timestamp + '\n\n';
  md += '**' + tSync('md_window') + '** (' + tabs.length + ' ' + tSync('tabs') + ') — ' + tSync('md_saved_via') + '\n\n';
  md += '| # | ' + tSync('md_title_header') + ' | ' + tSync('md_url_header') + ' |\n';
  md += '|---|-------|-----|\n';

  tabs.forEach((tab, index) => {
    const title = (tab.title || 'Untitled')
      .replace(/\|/g, '\\|')
      .replace(/\n/g, ' ')
      .slice(0, 100);
    const url = tab.url || '';
    md += '| ' + (index + 1) + ' | ' + title + ' | ' + url + ' |\n';
  });

  md += '\n---\n';
  md += '*' + tSync('md_generated_by') + ' v' + (getVersionSync() || '') + '*\n';

  return md;
}

/**
 * 生成多窗口的标签页 Markdown 格式
 * @param {Array} tabGroups - 窗口分组数组，每个元素包含 windowLabel 和 tabs
 * @param {number} totalCount - 总标签页数量
 * @returns {string} Markdown 格式的字符串
 */
function generateMultiWindowMarkdown(tabGroups, totalCount) {
  const now = new Date();
  const timestamp = now.toISOString().replace(/T/, ' ').replace(/\..+/, '');

  let md = '# ' + tSync('md_archive_title') + ' — ' + timestamp + '\n\n';
  md += '**' + tSync('md_all_windows') + '** (' + totalCount + ' ' + tSync('tabs') + ') — ' + tSync('md_saved_via') + '\n\n';

  if (tabGroups.length === 0) return md + '\n---\n*' + tSync('md_generated_by') + ' v' + (getVersionSync() || '') + '*\n';

  // If only one window, delegate to simple generator
  if (tabGroups.length === 1) {
    md += '## ' + tabGroups[0].windowLabel + ' (' + tabGroups[0].tabs.length + ' ' + tSync('tabs') + ')\n\n';
    const simpleMd = generateMarkdown(tabGroups[0].tabs);
    // Strip the header and footer, keep just the table
    const table = simpleMd.split('\n').slice(5, -3).join('\n');
    md += table + '\n';
    md += '\n---\n';
    md += '*' + tSync('md_generated_by') + ' v' + (getVersionSync() || '') + '*\n';
    return md;
  }

  // Multiple windows: one section per window
  tabGroups.forEach(function(group) {
    md += '## ' + group.windowLabel + ' (' + group.tabs.length + ' ' + tSync('tabs') + ')\n\n';
    md += '| # | ' + tSync('md_title_header') + ' | ' + tSync('md_url_header') + ' |\n';
    md += '|---|-------|-----|\n';

    group.tabs.forEach(function(tab, index) {
      const title = (tab.title || 'Untitled')
        .replace(/\|/g, '\\|')
        .replace(/\n/g, ' ')
        .slice(0, 100);
      const url = tab.url || '';
      md += '| ' + (index + 1) + ' | ' + title + ' | ' + url + ' |\n';
    });

    md += '\n';
  });

  md += '---\n';
  md += '*' + tSync('md_generated_by') + ' v' + (getVersionSync() || '') + '*\n';

  return md;
}

/**
 * 下载 Markdown 文件
 * @param {string} markdown - Markdown 内容
 */
function downloadMarkdown(markdown) {
  const now = new Date();
  const pad = function(n) { return String(n).padStart(2, '0'); };
  const filename = 'tabflow-' +
    now.getFullYear() + '-' +
    pad(now.getMonth() + 1) + '-' +
    pad(now.getDate()) + '-' +
    pad(now.getHours()) + pad(now.getMinutes()) + pad(now.getSeconds()) +
    '.md';

  downloadFile(markdown, filename, 'text/markdown');
}

/**
 * 生成完整的浏览器会话导出（窗口 + 标签页 + 标签组 + 分类信息）
 * 使用 ext.windows.getAll 和 ext.tabGroups.query API 收集所有信息
 * @param {boolean} includeClassification - 是否包含 AI 分类信息
 * @returns {Promise<Object>} 结构化的会话数据
 */
async function generateFullSessionExport(includeClassification = true) {
  const now = new Date();
  const timestamp = now.toISOString();

  // 获取所有窗口
  let windows = [];
  try {
    windows = await ext.windows.getAll({ populate: true, windowTypes: ['normal'] });
  } catch (e) {
    windows = [];
  }

  // 获取所有标签组（如果 API 可用）
  let allGroups = [];
  try {
    if (ext.tabGroups.isSupported()) {
      allGroups = await ext.tabGroups.query({});
    }
  } catch (e) {
    allGroups = [];
  }

  // 构建 windowId -> tabIds 映射和 tabId -> groupId 映射
  const tabIdToGroupId = new Map();
  const groupIdToGroup = new Map();
  for (const group of allGroups) {
    groupIdToGroup.set(group.id, group);
  }

  // 构建窗口和标签结构
  const windowData = [];
  let totalTabs = 0;

  for (const win of windows) {
    const winTabs = win.tabs || [];
    const tabsInWindow = [];
    const groupTabsMap = new Map(); // groupId -> [tabs]
    const ungroupedTabs = [];

    for (const tab of winTabs) {
      const tabInfo = {
        id: tab.id,
        title: tab.title || 'Untitled',
        url: tab.url || '',
        active: tab.active,
        pinned: tab.pinned,
        index: tab.index,
        groupId: typeof tab.groupId !== 'undefined' ? tab.groupId : -1
      };

      // 添加 AI 分类信息
      if (includeClassification && typeof classifyTab === 'function' && tab.url) {
        const classification = classifyTab(tab);
        tabInfo.category = classification.category;
        tabInfo.categoryName = classification.categoryName;
        tabInfo.categoryIcon = classification.categoryIcon;
      }

      if (tab.groupId !== undefined && tab.groupId !== -1 && groupIdToGroup.has(tab.groupId)) {
        if (!groupTabsMap.has(tab.groupId)) {
          const group = groupIdToGroup.get(tab.groupId);
          groupTabsMap.set(tab.groupId, {
            id: tab.groupId,
            title: group.title || '',
            color: group.color || 'blue',
            collapsed: group.collapsed || false,
            tabs: []
          });
        }
        groupTabsMap.get(tab.groupId).tabs.push(tabInfo);
      } else {
        ungroupedTabs.push(tabInfo);
      }

      tabsInWindow.push(tabInfo);
    }

    // 按 index 排序标签
    const sortedTabs = tabsInWindow.slice().sort((a, b) => a.index - b.index);

    // 对标签组内的标签也进行排序
    for (const group of groupTabsMap.values()) {
      group.tabs.sort((a, b) => a.index - b.index);
    }

    windowData.push({
      windowId: win.id,
      focused: win.focused,
      incognito: win.incognito,
      state: win.state,
      tabCount: winTabs.length,
      tabs: sortedTabs,
      groups: Array.from(groupTabsMap.values()),
      ungroupedTabs: ungroupedTabs
    });

    totalTabs += winTabs.length;
  }

  return {
    version: getVersionSync() || '0.0.0',
    exportType: 'full-session',
    timestamp: timestamp,
    dateReadable: now.toLocaleString(),
    totalTabs: totalTabs,
    totalWindows: windows.length,
    totalGroups: allGroups.length,
    includeClassification: includeClassification,
    windows: windowData
  };
}

/**
 * 下载完整会话为 JSON 文件
 * @param {Object} sessionData - generateFullSessionExport 返回的会话数据
 */
function downloadSessionJson(sessionData) {
  const now = new Date();
  const pad = function(n) { return String(n).padStart(2, '0'); };
  const filename = 'tabflow-session-' +
    now.getFullYear() + '-' +
    pad(now.getMonth() + 1) + '-' +
    pad(now.getDate()) + '-' +
    pad(now.getHours()) + pad(now.getMinutes()) + pad(now.getSeconds()) +
    '.json';

  const jsonStr = JSON.stringify(sessionData, null, 2);
  downloadFile(jsonStr, filename, 'application/json');
}

/**
 * 从 JSON 会话文件恢复完整浏览器会话
 * @param {Object} sessionData - 解析后的会话 JSON 对象
 * @param {boolean} useClassification - 是否按 AI 分类创建标签组（如果原始没有组）
 * @returns {Promise<{success: boolean, openedWindows: number, openedTabs: number, openedGroups: number}>}
 */
async function restoreSessionFromJson(sessionData, useClassification = true) {
  const result = { success: false, openedWindows: 0, openedTabs: 0, openedGroups: 0 };

  if (!sessionData || !sessionData.windows || sessionData.windows.length === 0) {
    return result;
  }

  try {
    for (const winData of sessionData.windows) {
      // 为这个窗口收集所有 URL
      const urls = (winData.tabs || []).map(t => t.url).filter(u => u && u.startsWith('http'));

      if (urls.length === 0) continue;

      // 创建新窗口
      let newWindow = null;
      try {
        newWindow = await ext.windows.create({ url: urls, state: 'maximized' });
      } catch (e) {
        console.warn('Failed to create window:', e);
        continue;
      }

      if (!newWindow || !newWindow.tabs) continue;

      result.openedWindows++;
      result.openedTabs += newWindow.tabs.length;

      // 处理标签组
      const canCreateResult = ext.tabGroups.canCreate();

      if (canCreateResult) {
        // 按分类创建标签组（如果原始数据包含分类信息）
        if (useClassification && winData.tabs && winData.tabs[0].category) {
          const tabsByCategory = new Map();
          for (const tab of winData.tabs) {
            if (!tab.category) continue;
            if (!tabsByCategory.has(tab.category)) {
              tabsByCategory.set(tab.category, { name: tab.categoryName || tab.category, icon: tab.categoryIcon || '📁', tabIndexes: [] });
            }
          }
          // 匹配新创建窗口中的标签索引和分类
          for (let i = 0; i < newWindow.tabs.length && i < winData.tabs.length; i++) {
            const originalTab = winData.tabs[i];
            const newTab = newWindow.tabs[i];
            if (originalTab.category && tabsByCategory.has(originalTab.category)) {
              tabsByCategory.get(originalTab.category).tabIndexes.push(newTab.id);
            }
          }
          // 创建标签组
          for (const [catKey, catInfo] of tabsByCategory) {
            if (catInfo.tabIndexes.length >= 2) {
              try {
                let group = null;
                if (canCreateResult === true) {
                  // Chrome/Edge: 使用 ext.tabGroups.create
                  group = await ext.tabGroups.create({ tabIds: catInfo.tabIndexes });
                } else if (canCreateResult === 'tabs_group') {
                  // Firefox 138+: 使用 ext.tabs.group
                  await ext.tabs.group({ tabIds: catInfo.tabIndexes });
                  // tabs.group 返回 groupId，需要获取 tab 信息来确定 groupId
                  const firstTab = await ext.tabs.get(catInfo.tabIndexes[0]);
                  if (firstTab && typeof firstTab.groupId !== 'undefined' && firstTab.groupId !== -1) {
                    group = { id: firstTab.groupId };
                  }
                }
                if (group) {
                  try {
                    await ext.tabGroups.update(group.id, {
                      title: catInfo.icon + ' ' + catInfo.name,
                      color: 'blue',
                      collapsed: true
                    });
                    result.openedGroups++;
                  } catch (e) {
                    console.warn('Failed to update tab group:', e);
                  }
                }
              } catch (e) {
                console.warn('Failed to create tab group:', e);
              }
            }
          }
        } else if (winData.groups && winData.groups.length > 0) {
          // 使用原始标签组数据
          // 这里简化处理：新窗口的 tab id 与原始不同，需要根据 index 匹配
          const tabIndexToNewId = new Map();
          for (const tab of newWindow.tabs) {
            tabIndexToNewId.set(tab.index, tab.id);
          }

          for (const group of winData.groups) {
            if (!group.tabs || group.tabs.length < 2) continue;

            // 按原始 tab 的 index 找到新 tab 的 id
            const newTabIds = [];
            for (const origTab of group.tabs) {
              if (typeof origTab.index !== 'undefined') {
                const newId = tabIndexToNewId.get(origTab.index);
                if (newId) newTabIds.push(newId);
              }
            }

            if (newTabIds.length >= 2) {
              try {
                let createdGroup = null;
                if (canCreateResult === true) {
                  // Chrome/Edge: 使用 ext.tabGroups.create
                  createdGroup = await ext.tabGroups.create({ tabIds: newTabIds });
                } else if (canCreateResult === 'tabs_group') {
                  // Firefox 138+: 使用 ext.tabs.group
                  await ext.tabs.group({ tabIds: newTabIds });
                  const firstTab = await ext.tabs.get(newTabIds[0]);
                  if (firstTab && typeof firstTab.groupId !== 'undefined' && firstTab.groupId !== -1) {
                    createdGroup = { id: firstTab.groupId };
                  }
                }
                if (createdGroup && group.title) {
                  try {
                    await ext.tabGroups.update(createdGroup.id, {
                      title: group.title,
                      color: group.color || 'blue',
                      collapsed: group.collapsed || false
                    });
                    result.openedGroups++;
                  } catch (e) {
                    console.warn('Failed to update tab group:', e);
                  }
                }
              } catch (e) {
                console.warn('Failed to restore group:', e);
              }
            }
          }
        }
      }

      // 小延迟避免浏览器限制
      await new Promise(r => setTimeout(r, 200));
    }

    result.success = true;
  } catch (err) {
    console.error('Session restore failed:', err);
    result.success = false;
  }

  return result;
}
