// ai-classifier.js - Intelligent tab classification using rule-based AI
// Automatically organizes tabs into categories based on URL and title patterns

const CATEGORIES = {
  'work': {
    nameKey: 'cat_work',
    icon: '💼',
    keywords: ['work', 'office', 'company', 'corp', 'enterprise', 'business', 'slack', 'notion', 'confluence', 'jira', 'trello', 'asana', 'zoom', 'teams', 'meet', 'outlook', 'mail', 'linkedin', 'hr', 'payroll']
  },
  'development': {
    nameKey: 'cat_development',
    icon: '💻',
    keywords: ['github', 'gitlab', 'stackoverflow', 'stackexchange', 'dev', 'code', 'api', 'npm', 'yarn', 'docker', 'kubernetes', 'aws', 'azure', 'gcp', 'python', 'javascript', 'java', 'react', 'vue', 'angular', 'node', 'typescript', 'mdn', 'caniuse', 'debug', 'terminal', 'shell', 'bash', 'vim', 'vscode']
  },
  'learning': {
    nameKey: 'cat_learning',
    icon: '📚',
    keywords: ['wikipedia', 'coursera', 'udemy', 'khan', 'edx', 'education', 'learn', 'course', 'tutorial', 'school', 'university', 'college', 'book', 'reading', 'medium', 'blog', 'article', 'docs', 'documentation', 'guide', 'wiki']
  },
  'news': {
    nameKey: 'cat_news',
    icon: '📰',
    keywords: ['news', 'bbc', 'cnn', 'reuters', 'nytimes', 'huffington', 'guardian', 'foxnews', 'yahoo', 'google news', 'reddit', 'hackernews', 'hn.', 'bloomberg', 'forbes', 'wsj', 'economist']
  },
  'shopping': {
    nameKey: 'cat_shopping',
    icon: '🛒',
    keywords: ['amazon', 'ebay', 'shop', 'store', 'buy', 'cart', 'checkout', 'payment', 'aliexpress', 'shopify', 'etsy', 'walmart', 'target', 'flipkart', 'jd.com', 'tmall', 'taobao']
  },
  'social': {
    nameKey: 'cat_social',
    icon: '👥',
    keywords: ['facebook', 'twitter', 'tiktok', 'instagram', 'youtube', 'whatsapp', 'telegram', 'discord', 'wechat', 'qq', 'snapchat', 'pinterest', 'tumblr', 'reddit', 'quora', 'forum', 'community']
  },
  'entertainment': {
    nameKey: 'cat_entertainment',
    icon: '🎬',
    keywords: ['youtube', 'netflix', 'hulu', 'disney', 'spotify', 'apple music', 'soundcloud', 'movie', 'film', 'game', 'gaming', 'steam', 'epicgames', 'playstation', 'xbox', 'nintendo', 'twitch', 'video', 'music', 'podcast']
  },
  'search': {
    nameKey: 'cat_search',
    icon: '🔍',
    keywords: ['google', 'bing', 'duckduckgo', 'search', 'query', 'find', 'baidu', 'yandex', 'brave search']
  },
  'finance': {
    nameKey: 'cat_finance',
    icon: '💰',
    keywords: ['bank', 'finance', 'money', 'investment', 'stock', 'crypto', 'bitcoin', 'ethereum', 'paypal', 'visa', 'mastercard', 'transfer', 'loan', 'credit', 'debit', 'accounting', 'tax', 'budget', 'portfolio']
  },
  'personal': {
    nameKey: 'cat_personal',
    icon: '🏠',
    keywords: ['family', 'personal', 'home', 'blog', 'diary', 'notes', 'photos', 'pictures', 'memory', 'facebook.com/profile', 'myaccount']
  },
  'health': {
    nameKey: 'cat_health',
    icon: '💪',
    keywords: ['health', 'medical', 'fitness', 'gym', 'exercise', 'diet', 'nutrition', 'doctor', 'hospital', 'medicine', 'drug', 'pharmacy', 'workout', 'running', 'yoga', 'meditation']
  },
  'travel': {
    nameKey: 'cat_travel',
    icon: '✈️',
    keywords: ['travel', 'trip', 'flight', 'hotel', 'booking', 'airbnb', 'expedia', 'tripadvisor', 'booking.com', 'airline', 'airport', 'vacation', 'tour', 'destination', 'map', 'maps']
  },
  'food': {
    nameKey: 'cat_food',
    icon: '🍕',
    keywords: ['restaurant', 'food', 'cafe', 'menu', 'delivery', 'uber eats', 'doordash', 'grubhub', 'recipe', 'cooking', 'kitchen', 'grocery', 'supermarket', 'pizza', 'coffee']
  },
  'tech': {
    nameKey: 'cat_tech',
    icon: '🔬',
    keywords: ['techcrunch', 'theverge', 'engadget', 'arstechnica', 'wired', 'technology', 'tech', 'gadget', 'review', 'specs', 'smartphone', 'laptop']
  },
  'design': {
    nameKey: 'cat_design',
    icon: '🎨',
    keywords: ['figma', 'sketch', 'adobe', 'photoshop', 'illustrator', 'design', 'creative', 'dribbble', 'behance', 'ui', 'ux', 'interface', 'graphics', 'canva']
  },
  'other': {
    nameKey: 'cat_other',
    icon: '📦',
    keywords: [] // Fallback category
  }
};

/**
 * Helper: get the localized name for a category
 * @param {Object} category - Category object with nameKey
 * @returns {string} Localized category name
 */
function getCategoryName(category) {
  if (typeof tSync === 'function') {
    return tSync(category.nameKey);
  }
  return category.nameKey;
}

/**
 * Classify a single tab into a category
 * @param {Object} tab - Tab object with url and title
 * @returns {Object} Classification result { category, score, matchedKeywords }
 */
function classifyTab(tab) {
  if (!tab) return { category: 'other', score: 0, matchedKeywords: [] };

  const url = (tab.url || '').toLowerCase();
  const title = (tab.title || '').toLowerCase();
  const combined = url + ' ' + title;

  let bestCategory = 'other';
  let bestScore = 0;
  let bestMatched = [];

  // Check each category
  for (const [categoryId, category] of Object.entries(CATEGORIES)) {
    if (category.keywords.length === 0) continue;

    let score = 0;
    let matchedKeywords = [];

    for (const keyword of category.keywords) {
      if (combined.includes(keyword)) {
        // URL matches weigh more than title matches
        if (url.includes(keyword)) score += 3;
        if (title.includes(keyword)) score += 1;

        matchedKeywords.push(keyword);
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestCategory = categoryId;
      bestMatched = matchedKeywords;
    }
  }

  return {
    category: bestCategory,
    score: bestScore,
    matchedKeywords: bestMatched,
    categoryName: getCategoryName(CATEGORIES[bestCategory]),
    categoryIcon: CATEGORIES[bestCategory].icon
  };
}

/**
 * Classify an array of tabs into groups
 * @param {Array} tabs - Array of tab objects
 * @returns {Object} Groups of tabs by category { categoryId: { name, icon, tabs: [...] } }
 */
function classifyTabs(tabs) {
  const groups = {};

  // Initialize groups
  for (const [categoryId, category] of Object.entries(CATEGORIES)) {
    groups[categoryId] = {
      name: getCategoryName(category),
      icon: category.icon,
      tabs: []
    };
  }

  // Classify each tab
  for (const tab of tabs) {
    const classification = classifyTab(tab);
    const category = classification.category;

    if (groups[category]) {
      groups[category].tabs.push({
        ...tab,
        classification: classification
      });
    }
  }

  // Remove empty groups
  for (const categoryId of Object.keys(groups)) {
    if (groups[categoryId].tabs.length === 0) {
      delete groups[categoryId];
    }
  }

  return groups;
}

/**
 * Generate Markdown for classified tabs
 * @param {Array} tabs - Array of tab objects
 * @param {Object} options - Options: { showScores, groupByCategory }
 * @returns {string} Markdown content
 */
function generateClassifiedMarkdown(tabs, options = {}) {
  const now = new Date();
  const timestamp = now.toISOString().replace(/T/, ' ').replace(/\..+/, '');
  const showScores = options.showScores !== false;
  const groupByCategory = options.groupByCategory !== false;

  let md = '# ' + tSync('md_archive_title') + ' (' + tSync('md_smart_classification') + ') — ' + timestamp + '\n\n';
  md += '**' + tSync('md_total_tabs') + ':** ' + tabs.length + ' — ' + tSync('md_generated_by') + ' v' + (getVersionSync() || '') + '\n\n';

  if (groupByCategory) {
    const groups = classifyTabs(tabs);

    // Sort groups by number of tabs (descending)
    const sortedGroups = Object.entries(groups).sort((a, b) => b[1].tabs.length - a[1].tabs.length);

    for (const [categoryId, group] of sortedGroups) {
      md += '## ' + group.icon + ' ' + group.name + ' (' + group.tabs.length + ' ' + tSync('tabs') + ')\n\n';
      md += '| # | ' + tSync('md_title_header') + ' | ' + tSync('md_url_header') + '|' + (showScores ? ' ' + tSync('md_score') + ' |' : '') + '\n';
      md += '|---|-------|-----|' + (showScores ? '-------|' : '') + '\n';

      group.tabs.forEach((tab, index) => {
        const title = (tab.title || 'Untitled')
          .replace(/\|/g, '\\|')
          .replace(/\n/g, ' ')
          .slice(0, 100);
        const url = tab.url || '';
        const score = tab.classification.score;

        md += '| ' + (index + 1) + ' | ' + title + ' | ' + url + ' |';
        if (showScores) md += ' ' + score + ' |';
        md += '\n';
      });

      md += '\n';
    }
  } else {
    // Flat list with classification
    md += '| # | ' + tSync('md_category_header') + ' | ' + tSync('md_title_header') + ' | ' + tSync('md_url_header') + ' |\n';
    md += '|---|----------|-------|-----|\n';

    tabs.forEach((tab, index) => {
      const classification = classifyTab(tab);
      const title = (tab.title || 'Untitled')
        .replace(/\|/g, '\\|')
        .replace(/\n/g, ' ')
        .slice(0, 100);
      const url = tab.url || '';

      md += '| ' + (index + 1) + ' | ' + classification.categoryIcon + ' ' + classification.categoryName + ' | ' + title + ' | ' + url + ' |\n';
    });
  }

  md += '\n---\n';
  md += '*' + tSync('md_generated_by') + ' v' + (getVersionSync() || '') + ' ' + tSync('md_with_ai_classification') + '*\n';

  return md;
}

/**
 * Get classification statistics for a set of tabs
 * @param {Array} tabs - Array of tab objects
 * @returns {Object} Statistics
 */
function getClassificationStats(tabs) {
  const groups = classifyTabs(tabs);
  const totalTabs = tabs.length;
  const totalCategories = Object.keys(groups).length;

  const categoryBreakdown = [];
  for (const [categoryId, group] of Object.entries(groups)) {
    categoryBreakdown.push({
      id: categoryId,
      name: group.name,
      icon: group.icon,
      count: group.tabs.length,
      percentage: totalTabs > 0 ? ((group.tabs.length / totalTabs) * 100).toFixed(1) : '0.0'
    });
  }

  // Sort by count descending
  categoryBreakdown.sort((a, b) => b.count - a.count);

  return {
    totalTabs,
    totalCategories,
    categoryBreakdown,
    mostCommonCategory: categoryBreakdown.length > 0 ? categoryBreakdown[0] : null
  };
}

console.log('TabFlow: AI classifier loaded -', Object.keys(CATEGORIES).length, 'categories available');
