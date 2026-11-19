# 政治理论考前 200 题 · 刷题 PWA

一个粉笔（Fenbi）风格的政治理论刷题应用，可安装为 PWA，离线使用，数据保存在本地。

## ✨ 功能特性

- **题量自选**：本次练习可选 10 / 20 / 30 / 50 / 100 题
- **粉笔式答题**：ABCD 选项，选中即自动跳转下一题（键盘 A/B/C/D 也可作答）
- **计时功能**：每次练习自动计时，结果页展示用时
- **答题卡**：随时查看已答/未答，点击任意题号跳转
- **提交判分**：提交后显示正确率、答对/答错数量
- **错题回顾**：点击错题回到题目页——你的错误选项标红、正确选项标绿，下方显示解析卡片
- **答题记录**：每次练习自动保存（正确率、用时、错题），可回看历史
- **清空记录**：一键清空所有练习记录，重新开始
- **顺序 / 随机出题**：
  - 顺序：按题号顺序，续做未完成的题目
  - 随机：从错题/未做题中随机抽取
  - 除非清空记录，每次都在上次做完的题目之外继续
- **进度续做**：中途退出自动保存，下次进入可选择继续
- **离线可用**：PWA + Service Worker，首次加载后可完全离线刷题

## 📱 部署到 GitHub Pages（手机使用）

### 方式一：网页端操作（最简单）

1. 新建一个 GitHub 仓库（如 `zhengzhi-200`）
2. 把 `pwa` 目录下的文件全部上传到仓库根目录：
   - `index.html`、`styles.css`、`app.js`、`questions.js`
   - `manifest.json`、`service-worker.js`
   - `icons/` 文件夹
3. 仓库 **Settings → Pages**：
   - Source 选 `Deploy from a branch`
   - Branch 选 `main`，目录选 `/ (root)`，保存
4. 等待 1~2 分钟，访问 `https://<你的用户名>.github.io/zhengzhi-200/`
5. 手机浏览器打开该链接 → 菜单里选「添加到主屏幕」，即可像 App 一样使用

> ⚠️ 注意：Service Worker 只在 HTTPS 下生效。GitHub Pages 自带 HTTPS，无需额外配置。

### 方式二：命令行上传

```bash
cd pwa
git init
git add .
git commit -m "政治理论考前200题 PWA"
git branch -M main
git remote add origin https://github.com/<你的用户名>/zhengzhi-200.git
git push -u origin main
```

### 本地预览

```bash
cd pwa
python -m http.server 8000
# 浏览器打开 http://localhost:8000
```

## 📁 文件说明

| 文件 | 说明 |
|------|------|
| `index.html` | 页面结构 |
| `styles.css` | 粉笔风格样式 |
| `app.js` | 全部业务逻辑 |
| `questions.js` | 200 道题数据（题干、选项、答案、解析） |
| `manifest.json` | PWA 清单 |
| `service-worker.js` | 离线缓存 |
| `icons/` | 应用图标 |

## 🔄 题目数据来源

- 题干与选项：`200题.docx`（200 题，已按空行分割）
- 答案与解析：`答案解析/` 目录下 10 个 docx（1-20 题、21-40 题 …… 181-200 题）
- 提取脚本：`extract_data.py`（生成 `questions.json` → `questions.js`）

如需更新题目，修改数据源后重新运行：

```bash
python extract_data.py   # 生成 questions.json
python -c "import json;open('questions.js','w',encoding='utf-8').write('const QUESTIONS = '+json.dumps(json.load(open('questions.json',encoding='utf-8')),ensure_ascii=False)+';')"
```

## 📝 数据说明

- 所有答题记录保存在浏览器 `localStorage`，不会上传到任何服务器
- 清空记录后将从第 1 题重新开始
