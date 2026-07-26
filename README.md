<p align="center">
  <img src="icons/icon128.png" alt="TabFlow Logo" width="128" height="128">
</p>

<h1 align="center">TabFlow - Save Tabs to Markdown</h1>

<p align="center">
  一键保存浏览器标签页为整洁的 Markdown 文件，支持 AI 智能分类 🚀
</p>

<p align="center">
  <a href="https://github.com/Bryce-queen/TabFlow-Chrome/releases">
    <img src="https://img.shields.io/badge/version-0.7.0-blue.svg" alt="Version">
  </a>
  <img src="https://img.shields.io/badge/Manifest-V3-orange.svg" alt="Manifest V3">
  <a href="https://github.com/Bryce-queen/TabFlow-Chrome">
    <img src="https://img.shields.io/badge/Chrome-88%2B-green.svg" alt="Chrome">
  </a>
  <a href="https://github.com/Bryce-queen/TabFlow-Chrome">
    <img src="https://img.shields.io/badge/Edge-88%2B-blue.svg" alt="Edge">
  </a>
  <a href="https://github.com/Bryce-queen/TabFlow-Chrome">
    <img src="https://img.shields.io/badge/Firefox-115%2B-orange.svg" alt="Firefox">
  </a>
  <img src="https://img.shields.io/badge/license-MIT-yellow.svg" alt="License">
</p>

---

## ✨ 功能特性

- 📋 **一键保存** — 将所有打开的标签页导出为格式清晰的 Markdown 文件
- 🤖 **AI 智能分类** — 自动将标签页归类到 16 个预定义分类中
- ⌨️ **全局快捷键** — `Alt+T` / `Alt+S` / `Alt+C` 快速操作
- 🌐 **三端支持** — Chrome、Edge、Firefox 全平台兼容
- 🌍 **多语言** — 中文 / 英文自由切换
- 🎨 **主题切换** — 深色 / 浅色 / 跟随系统
- 📜 **历史记录** — 结构化存储、搜索、导入导出
- 💾 **会话管理** — 完整会话导出与一键恢复
- 📝 **自定义模板** — 支持 Markdown 模板变量
- 📊 **使用统计** — 本地分析，无需联网

---

## 📸 截图预览

> 弹窗主界面包含以下区域：
>
> - **顶部工具栏** — 语言切换、主题切换、设置入口
> - **标签页列表** — 显示所有打开的标签页，支持勾选/取消
> - **AI 分类面板** — 展示自动分类结果（16 个类别）
> - **操作按钮** — 保存为 Markdown / 复制到剪贴板 / 导出会话
> - **历史记录面板** — 查看和管理历史保存记录
> - **Toast 提示** — 操作反馈通知

*(截图待补充)*

---

## 📦 安装方法

### Chrome / Edge

1. 下载最新的 [Release](https://github.com/Bryce-queen/TabFlow-Chrome/releases) 或克隆本仓库
2. 打开浏览器，进入扩展管理页面：
   - Chrome：地址栏输入 `chrome://extensions/`
   - Edge：地址栏输入 `edge://extensions/`
3. 开启右上角的 **开发者模式**
4. 点击 **加载已解压的扩展程序**
5. 选择本项目所在的 `TabFlow Chrome/` 文件夹
6. 扩展图标将出现在浏览器工具栏中

### Firefox

1. 下载最新的 [Release](https://github.com/Bryce-queen/TabFlow-Chrome/releases) 或克隆本仓库
2. 打开 Firefox，地址栏输入 `about:debugging#/runtime/this-firefox`
3. 点击 **临时载入附加组件**
4. 选择本项目中的 `manifest.json` 文件
5. 扩展图标将出现在浏览器工具栏中

> **注意**：Firefox 需要版本 115+，且 `manifest.json` 中已配置 `browser_specific_settings`。

---

## 🚀 使用方法

### 基本用法

1. 点击浏览器工具栏中的 **TabFlow 图标**，打开弹窗
2. 弹窗会自动列出当前窗口中所有打开的标签页
3. 勾选需要保存的标签页（默认全选）
4. 点击 **保存为 Markdown** 按钮，自动下载 `.md` 文件
5. 或点击 **复制到剪贴板**，将标签页信息复制到剪贴板

### 快捷操作

| 操作 | 说明 |
|------|------|
| 点击扩展图标 | 打开 TabFlow 弹窗 |
| `Alt+S` | 直接保存当前标签页为 Markdown |
| `Alt+C` | 直接复制当前标签页到剪贴板 |

---

## ⌨️ 全局快捷键

TabFlow 注册了三个全局快捷键，无需打开弹窗即可快速操作：

| 快捷键 | 功能 | 说明 |
|--------|------|------|
| `Alt+T` | 打开 TabFlow | 弹出扩展主窗口 |
| `Alt+S` | 保存标签页 | 一键将所有标签页保存为 Markdown 文件 |
| `Alt+C` | 复制标签页 | 一键将所有标签页信息复制到剪贴板 |

> 如快捷键与其他扩展冲突，可在浏览器扩展管理页面手动修改。

---

## 🌍 多语言支持

TabFlow 支持中文和英文两种语言，可在弹窗顶部一键切换：

- 🇨🇳 **中文** — 默认语言
- 🇺🇸 **English** — 英文界面

语言设置会自动保存到本地存储，下次打开时保持上次选择。

---

## 🤖 AI 智能分类

TabFlow 内置 AI 分类引擎，根据标签页的 URL 和标题自动将其归类到以下 16 个分类：

| # | 分类 | 说明 |
|---|------|------|
| 1 | 社交媒体 | Twitter, Facebook, Instagram 等 |
| 2 | 新闻资讯 | 新闻网站、资讯平台 |
| 3 | 视频娱乐 | YouTube, Bilibili, Netflix 等 |
| 4 | 开发工具 | GitHub, VS Code, Stack Overflow 等 |
| 5 | 文档参考 | MDN, W3Schools, API 文档等 |
| 6 | 搜索引擎 | Google, Bing, Baidu 等 |
| 7 | 在线购物 | Amazon, Taobao, JD 等 |
| 8 | 邮件通讯 | Gmail, Outlook, QQ 邮箱等 |
| 9 | 云盘存储 | Google Drive, Dropbox, OneDrive 等 |
| 10 | AI 工具 | ChatGPT, Claude, Midjourney 等 |
| 11 | 设计资源 | Figma, Dribbble, Behance 等 |
| 12 | 学习教育 | Coursera, Khan Academy, MOOC 等 |
| 13 | 音乐音频 | Spotify, Apple Music, 网易云音乐等 |
| 14 | 游戏相关 | Steam, 游戏攻略、论坛等 |
| 15 | 工作协作 | Notion, Slack, Trello, Jira 等 |
| 16 | 其他 | 未匹配到以上分类的标签页 |

分类结果会体现在生成的 Markdown 文件中，按类别分组展示。

---

## 📜 历史记录

TabFlow 提供完整的历史记录管理功能：

### 结构化存储

- 每次保存操作都会记录到本地 `storage` 中
- 存储内容包括：保存时间、标签页列表、分类结果、Markdown 内容

### 搜索

- 支持按关键词搜索历史记录
- 可按标题、URL 等字段过滤

### 导入 / 导出

- **导出** — 将历史记录导出为 JSON 文件，方便备份
- **导入** — 从 JSON 文件恢复历史记录，支持跨设备迁移

---

## 💾 会话管理

TabFlow 支持完整的浏览器会话管理：

### 导出会话

- 将当前所有标签页（包含标签页组信息）导出为结构化数据
- 导出格式为 JSON，包含每个标签页的标题、URL、分组信息

### 恢复会话

- 从之前导出的会话文件中恢复标签页
- 自动重建标签页组（Tab Groups）
- 支持选择性恢复，可勾选需要恢复的标签页

---

## 📝 自定义模板

TabFlow 支持通过模板变量自定义生成的 Markdown 格式：

| 变量 | 说明 |
|------|------|
| `{{date}}` | 当前日期 |
| `{{time}}` | 当前时间 |
| `{{datetime}}` | 日期和时间 |
| `{{tab_count}}` | 标签页数量 |
| `{{category}}` | AI 分类名称 |
| `{{title}}` | 标签页标题 |
| `{{url}}` | 标签页 URL |
| `{{group}}` | 标签页组名称 |

用户可在设置中编辑 Markdown 模板，灵活控制输出格式。

---

## 🎨 主题

TabFlow 提供三种主题模式：

| 主题 | 说明 |
|------|------|
| ☀️ **浅色** | 明亮背景，适合日间使用 |
| 🌙 **深色** | 暗色背景，适合夜间使用 |
| 🔄 **自动** | 跟随系统主题自动切换 |

主题设置会自动保存，下次打开时保持上次选择。

---

## 🛠️ 开发

### 项目结构

```
TabFlow Chrome/
├── manifest.json          # 插件配置 (MV3)
├── popup.html             # 弹窗主页面
├── popup.css              # 样式
├── popup.js               # 主入口
├── popup-theme.js         # 主题管理模块
├── popup-state.js         # 状态管理模块
├── popup-render.js        # UI 渲染模块
├── browser-api.js         # 三端兼容层
├── background.js          # 全局快捷键处理
├── i18n.js                # 国际化 (中/英)
├── history.js             # 历史记录管理
├── utils.js               # 工具函数
├── ai-classifier.js       # AI 智能分类
├── analytics.js          # 本地分析
├── stats.js               # 使用统计
├── templates.js           # Markdown 模板
├── check.sh               # 构建检查脚本
└── icons/                 # 图标资源
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

### 构建检查

项目提供了 `check.sh` 脚本用于构建前检查：

```bash
chmod +x check.sh
./check.sh
```

该脚本会检查以下内容：
- 所有必需文件是否存在
- `manifest.json` 格式是否正确
- 代码中是否存在潜在问题

### 本地开发

1. 克隆仓库：
   ```bash
   git clone https://github.com/Bryce-queen/TabFlow-Chrome.git
   ```
2. 按照上述安装方法加载为**未打包扩展**
3. 修改代码后，在扩展管理页面点击 **刷新** 按钮即可生效

---

## 🏗️ 技术架构

### 跨浏览器兼容层

通过 `browser-api.js` 统一封装 Chrome、Edge、Firefox 的 API 差异：

- **Chrome / Edge** — 使用 `chrome.*` API（Manifest V3）
- **Firefox** — 使用 `browser.*` API（WebExtensions API）
- `browser-api.js` 自动检测运行环境，提供统一接口

### 模块拆分

项目采用模块化架构，职责清晰分离：

| 模块 | 文件 | 职责 |
|------|------|------|
| 主入口 | `popup.js` | 初始化、事件绑定、流程控制 |
| 主题管理 | `popup-theme.js` | 深色/浅色/自动主题切换 |
| 状态管理 | `popup-state.js` | 应用状态维护、数据流管理 |
| UI 渲染 | `popup-render.js` | DOM 操作、界面更新 |
| 兼容层 | `browser-api.js` | 跨浏览器 API 适配 |
| 后台服务 | `background.js` | 全局快捷键监听与处理 |
| 国际化 | `i18n.js` | 中英文翻译文本管理 |
| 历史记录 | `history.js` | 历史数据的增删改查 |
| 工具函数 | `utils.js` | 通用辅助函数 |
| AI 分类 | `ai-classifier.js` | URL/标题智能分类引擎 |
| 数据分析 | `analytics.js` | 本地使用数据分析 |
| 使用统计 | `stats.js` | 统计数据收集与展示 |
| 模板引擎 | `templates.js` | Markdown 模板渲染 |

### 权限说明

| 权限 | 用途 |
|------|------|
| `tabs` | 读取标签页标题和 URL |
| `tabGroups` | 读取和管理标签页分组 |
| `storage` | 本地存储设置、历史记录、统计数据 |

---

## 📋 更新日志

### v0.7.0

- ✅ 新增全局快捷键支持（`Alt+T` / `Alt+S` / `Alt+C`）
- 🧹 清理死代码，优化代码结构
- 🔒 安全加固，增强数据存储安全性
- ⚡ 性能优化，提升弹窗加载速度

### v0.6.0

- ✅ 实现 Chrome / Edge / Firefox 三端互通
- 📦 结构化存储重构，数据管理更规范
- 🔔 新增 Toast 提示组件
- 🧩 模块拆分，提升代码可维护性

### v0.5.0

- 🎉 初始版本发布
- 📋 基础标签页保存为 Markdown 功能
- 🤖 AI 智能分类（16 个类别）
- 🌍 中英文双语支持

---

## 📄 许可证

MIT License

---

## 👤 作者

**Bryce-queen**

- GitHub: [https://github.com/Bryce-queen/TabFlow-Chrome](https://github.com/Bryce-queen/TabFlow-Chrome)
