# Boost-Website

Boost 官网首页：产品下载与定价。

## 目录结构

```
index.html              页面（导航 / 标题 / 卡片 / 弹窗模板）
assets/css/style.css    样式
assets/js/              nav.js 导航指示器 · modal.js 弹窗 · background.js 背景网格与立方体
assets/img/             logo 与产品图标（SVG）
assets/fonts/           鸿蒙雅黑 Bold 子集（woff2，含许可原文）
tools/                  本地预览、截图与字体子集化脚本
```

## 本地预览

```bash
node tools/serve.mjs   # http://127.0.0.1:4173/index.html
```

## 字体

正文使用 CDN 版鸿蒙雅黑 Regular，大标题使用 `assets/fonts/HarmonyOS_Sans_SC_Bold.subset.woff2`
（由 `@ayahub/webfont-harmony-sans-sc` 真 Bold 子集化生成）。
修改文案后若出现缺字，重新生成子集：

```bash
py -3 tools/subset-font.py <源 woff2> assets/fonts/HarmonyOS_Sans_SC_Bold.subset.woff2 tools/fonts/subset-text.txt
```

## 部署

纯静态站点，GitHub Pages 选择「Deploy from a branch」，分支 `main`、目录 `/(root)` 即可。
