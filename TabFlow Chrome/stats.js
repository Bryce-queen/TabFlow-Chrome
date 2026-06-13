// stats.js — Usage statistics and analytics

const STATS_KEY = 'usage_stats';
const MAX_STATS_DAYS = 30; // 保留30天的统计数据

/**
 * 初始化统计数据
 * @returns {Promise<Object>}
 */
async function initStats() {
  try {
    const result = await ext.storage.local.get(STATS_KEY);
    let stats = result[STATS_KEY] || {
      totalExports: 0,
      totalTabs: 0,
      lastExport: null,
      dailyStats: [],
      windowSizes: []
    };

    // 清理过旧的数据
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - MAX_STATS_DAYS);
    stats.dailyStats = stats.dailyStats.filter(day => new Date(day.date) > thirtyDaysAgo);

    return stats;
  } catch (err) {
    console.warn('Failed to init stats:', err);
    return {
      totalExports: 0,
      totalTabs: 0,
      lastExport: null,
      dailyStats: [],
      windowSizes: []
    };
  }
}

/**
 * 记录一次导出操作
 * @param {number} tabCount - 导出的标签页数量
 * @returns {Promise<void>}
 */
async function recordExport(tabCount) {
  try {
    const stats = await initStats();
    const today = new Date().toISOString().slice(0, 10);

    // 更新总体统计
    stats.totalExports++;
    stats.totalTabs += tabCount;
    stats.lastExport = new Date().toISOString();

    // 更新每日统计
    let todayStat = stats.dailyStats.find(day => day.date === today);
    if (!todayStat) {
      todayStat = { date: today, exports: 0, tabs: 0 };
      stats.dailyStats.push(todayStat);
    }
    todayStat.exports++;
    todayStat.tabs += tabCount;

    await ext.storage.local.set({ [STATS_KEY]: stats });
  } catch (err) {
    console.warn('Failed to record export:', err);
  }
}

/**
 * 记录窗口大小
 * @param {number} tabCount - 标签页数量
 * @returns {Promise<void>}
 */
async function recordWindowSize(tabCount) {
  try {
    const stats = await initStats();

    // 记录不同的窗口大小分布
    let sizeCategory;
    if (tabCount < 10) sizeCategory = 'small';
    else if (tabCount < 30) sizeCategory = 'medium';
    else if (tabCount < 50) sizeCategory = 'large';
    else sizeCategory = 'huge';

    const sizeIndex = stats.windowSizes.findIndex(w => w.category === sizeCategory);
    if (sizeIndex >= 0) {
      stats.windowSizes[sizeIndex].count++;
    } else {
      stats.windowSizes.push({ category: sizeCategory, count: 1 });
    }

    await ext.storage.local.set({ [STATS_KEY]: stats });
  } catch (err) {
    console.warn('Failed to record window size:', err);
  }
}

/**
 * 获取统计数据
 * @returns {Promise<Object>}
 */
async function getStats() {
  return await initStats();
}


