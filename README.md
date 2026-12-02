# 政治理论刷题 PWA（双题库）

一个粉笔（Fenbi）风格的政治理论刷题应用，内置两套题库，可安装为 PWA，离线使用，数据保存在本地。

## 📚 两套题库

| 题库 | 题量 | 数据来源 |
|------|------|----------|
| 政治理论 200 题 | 200 题 | `200题.docx` + `答案解析/` |
| 喵喵公考 99 题 | 99 题 | 两份 PDF（题本 + 答案与解析） |

两套题库**完全独立**，各自的答题进度、错题、收藏、记录互不干扰。启动时先选择题库，首页顶部可随时「切换」。

## ✨ 功能特性

- **题量自选**：本次练习可选 10 / 20 / 30 / 50 / 100 题
- **粉笔式答题**：ABCD 选项，选中即自动跳转下一题（键盘 A/B/C/D 也可作答）
- **滑动切题**：左右滑动切换上一题/下一题
- **计时功能**：每次练习自动计时
- **答题卡**：随时查看已答/未答，点击任意题号跳转
- **提交判分**：提交后显示正确率、答对/答错数量
- **错题回顾**：点击错题回到题目页——错误选项标红、正确选项标绿，下方显示解析卡片
- **背题模式**：选中选项立即判对错 + 显示解析
- **收藏功能**：答题页右上角星标收藏，首页「收藏」统一查看
- **答题记录**：每次练习自动保存，可回看历史
- **顺序 / 随机出题**，续做未完成题
- **进度续做**：中途退出自动保存，下次可继续
- **离线可用**：PWA + Service Worker

## 📱 部署到 GitHub Pages（手机使用）

### 方式一：网页端操作（最简单）

1. 新建一个 GitHub 仓库（如 `zhengzhi-200`）
2. 把 `pwa` 目录下的文件全部上传到仓库根目录：
   - `index.html`、`styles.css`、`app.js`、`questions.js`、`questions2.js`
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
| `app.js` | 全部业务逻辑（双题库） |
| `questions.js` | 政治理论 200 题数据 |
| `questions2.js` | 喵喵公考 99 题数据 |
| `manifest.json` | PWA 清单 |
| `service-worker.js` | 离线缓存 |
| `icons/` | 应用图标 |

## 🔄 题目数据来源

- 题库一（200 题）：`200题.docx` + `答案解析/` 目录 10 个 docx，提取脚本 `extract_data.py`
- 题库二（99 题）：两份 PDF（题本 + 答案与解析），提取脚本 `extract_miaomiao.py`

如需更新题目，修改数据源后重新运行对应脚本生成 `questions.js` / `questions2.js`。

## 📝 数据说明

- 所有答题记录保存在浏览器 `localStorage`，不会上传到任何服务器
- 清空记录后将从第 1 题重新开始
