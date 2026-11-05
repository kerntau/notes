# 序记 NOTES

Docusaurus → Fumadocs 迁移后的备考知识库，站点标题「序记」。

## 技术栈

| 模块 | 技术 |
| --- | --- |
| 框架 | Next.js 16 + Fumadocs 16 |
| UI | Fumadocs UI（neutral 配色）、Spacious 布局 |
| 样式 | Tailwind CSS v4 |
| 搜索 | Orama 本地索引（构建时生成，浏览器端检索） |
| 构建 | 静态导出（`output: 'export'`），产物在 `out/` |

## 目录结构

~~~text
content/docs/          # 笔记正文（MDX）
  meta.json            # 侧边栏顺序与标题
  index.mdx            # /docs 总览
  c-lang/              # C 语言笔记（intro/core/advanced/practice/appendix）
  exam/                # 历年真题
app/                   # Next.js App Router
  (home)/              # 首页
  docs/                # 文档路由与 Spacious 布局
lib/                   # 内容源适配与布局配置
public/                # 静态资源（favicon、logo）
studio/                # 旧的本地 CMS，已停用（不参与构建）
~~~

## 本地开发

需要 Node.js 20+。

~~~bash
npm install
npm run dev      # http://localhost:3000
npm run build    # 生成静态站点到 out/
npm run start    # 本地预览 out/
~~~

## 写作约定

- 文章放在 `content/docs/<栏目>/<slug>.mdx`，frontmatter 只用 `title` 和 `description`；
- 侧边栏顺序由同级 `meta.json` 的 `pages` 数组控制，不写进 frontmatter；
- 文件名即 URL，不要用数字前缀。

## 迁移说明

原 Docusaurus 版本保留在 Git 分支 `backup-docusaurus`，需要回退时：

~~~bash
git checkout backup-docusaurus
~~~
