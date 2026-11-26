# 湖北专升本数据站

基于 Next.js 16 的纯静态 BI 数据平台：收录湖北省普通专升本（统招）2016—2026 年政策、招生、院校、专业与考试数据。支持自由查询、动态聚合、跨数据集筛选、图表下钻、本地看板与 CSV 导出；所有计算在浏览器本地完成，无后端、数据库或账号系统。

## 页面

| 路由 | 内容 |
| --- | --- |
| `/` | 总览：院校/专业搜索、关键指标、规模与结构趋势、快捷入口 |
| `/explore` | 数据探索：6 个数据集、指标/维度/多级分组、筛选、13 类图表、明细、CSV、URL 分享 |
| `/dashboard` | 自定义看板：预设模板、增删图表、拖动排序、调整宽度、全局/交叉筛选、导入导出 |
| `/schools` `/schools/[id]` | 院校查询与详情：历年计划、专业、学费、考试科目、来源 |
| `/majors` `/majors/[id]` | 专业查询与详情：开设院校、历年计划、考试科目；专科专业原文反查 |
| `/compare` | 院校 / 专业 2—5 项对比 |
| `/trends` | 历史趋势：自由筛选的图表 + 文字分析 |
| `/policy` | 年度政策：时间轴、年度要点对照、完整主题表 |
| `/quality` | 数据质量：覆盖率、口径差额、来源依赖、483 校年校验 |
| `/sources` | 来源清单与字段追溯 |
| `/transitions` | 院校变迁 |
| `/annual` `/exams` | 旧地址，跳转到数据探索对应数据集 |

## 架构

```text
原始层     仓库外 CSV/Markdown（不复制进仓库）
标准化层   content/data/*.json（build-data.mjs 生成，页面不直接改写）
发布层     public/data/v1/*.json（build-warehouse.mjs 生成：实体 ID、别名、维度值、索引、字典、质量、manifest）
查询层     lib/bi（数据集/指标/维度/关联注册中心 + AnalysisQuery + Arquero + Web Worker + 缓存）
呈现层     Mantine v8 + ECharts（按需注册）+ AG Grid 明细表
存储       URL Search Params / localStorage / IndexedDB / JSON / CSV Blob
```

- 实体 ID 稳定：院校按规范校名哈希；转设/更名只采用 `transitions.json` 中明确的「（原…）」记录归并。
- 2021 年分专业表按计划类别拆行；发布层增加 `planCategory`，计数用去重指标，求和用 `planTotal`。
- 缺失值统一为 `null` 或「未公布」；全空分组返回 null，不按 0 计；覆盖率随指标显示。
- 院校表、年度总表、分专业表的计划口径不同，不做跨表相加；质量页逐项对照差额。
- 专科专业反查只按 `scope` 报考范围原文做关键词匹配，不构成报考资格判定。

## 数据管线

标准化层由仓库外数据生成（路径可用环境变量覆盖）：

```bash
node scripts/build-data.mjs
```

发布层与 Worker 在 `dev`/`build` 前自动生成；也可单独执行：

```bash
npm run data:build     # public/data/v1/**
npm run worker:build   # public/workers/bi-worker.js
```

`public/data/` 与 `public/workers/` 是构建产物，不提交到 Git。原始数据不复制进仓库；`content/data/` 是标准化层，保持只读。

## 本地开发

需要 Node.js 22.12+（Vitest 5 要求；构建环境需安装 devDependencies）。

```bash
npm install
npm run dev            # http://localhost:3000（自动生成发布层与 Worker）
npm run build          # 静态导出到 out/
npm run start          # 本地预览 out/
npm test               # 查询引擎、图表、CSV、URL、看板筛选测试
npm run verify:static  # 构建后检查路由、数据、Worker、深层详情页
```

## 部署

静态站点部署必须执行完整构建命令，不能只运行 `next build`：

```bash
npm ci
npm run build
npm run verify:static
```

- 输出目录为 `out/`；已开启 `trailingSlash`，每页生成目录下的 `index.html`，静态托管需支持目录索引与 `404.html`。
- `public/.nojekyll` 已包含，避免 GitHub Pages 忽略 `_next`。
- GitHub Pages 项目页部署到 `/notes/` 等子路径时，构建时设置 `NEXT_PUBLIC_BASE_PATH=/notes`；根路径/自定义域名不要设置该变量。
- 数据、Worker 与 RSC 预取文件均在构建时生成；`out/` 与 `public/data/`、`public/workers/` 不提交到 Git。
- CI 工作流（`.github/workflows/ci.yml`）在 Node 22 上执行测试、构建与静态验收；部署平台应复用同一命令。

## 技术栈

| 模块 | 技术 |
| --- | --- |
| 框架 | Next.js 16 App Router，静态导出 |
| UI | Mantine v8 + Tailwind CSS v4 + Lucide React |
| 图表 | Apache ECharts 6（按需注册，13 类图表适配器） |
| 查询 | Arquero + 自建指标/维度/关联注册中心 + Web Worker |
| 表格 | AG Grid Community（虚拟滚动、排序、搜索） |
| 文档 | next-mdx-remote + remark-gfm |
| 存储 | URL、localStorage、IndexedDB、Blob |

## 目录

```text
app/                    # 路由（探索、看板、院校、专业、对比、趋势、政策、质量、来源）
components/bi/          # 查询控件、图表容器、明细表、口径面板
components/dashboard/   # 看板卡片与编辑器
components/home|schools|majors|compare|trends|policy|quality|sources|transitions
lib/bi/                 # 数据集/指标/维度注册中心、查询引擎、Worker 客户端、导出、URL 状态
lib/charts/             # ECharts 注册与图表适配器
lib/storage/            # 看板（IndexedDB）与偏好（localStorage）
lib/server/             # 构建期读取实体，用于静态详情页
content/data/           # 标准化层 JSON（由 build-data.mjs 生成）
public/data/v1/         # BI 发布层（构建产物）
public/workers/         # Worker（构建产物）
scripts/                # build-data、build-warehouse、build-worker、postbuild、verify-static
tests/                  # 引擎、发布层、图表、CSV、URL、看板筛选测试
```

## 口径

计划数 ≠ 录取人数；报名人数 ≠ 审核通过人数；2022—2026 年计划与报名总数多为第三方统计；缺失显示「未公布」；不收录真题、样题或回忆版试题。完整来源与字段追溯见 `/sources` 与 `/quality`。
