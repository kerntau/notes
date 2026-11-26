# 湖北专升本数据平台 · BI 重构审计

- 日期：2026-11-27 · 基线：`eb6fc4d` · 范围：`app/`、`components/`、`lib/`、`content/data/`、`scripts/`、`next.config.mjs`。只审计，不改业务数据。

## 0. 结论
1. 现状是「静态表格 + 手写 SVG 图元」的信息站，不是 BI 平台。数据台已有数据集切换、单指标、单维度、筛选、TopN、下钻与明细联动；缺少多指标、多级分组、跨数据集关联、自由图表、看板、URL 状态、Worker 与本地保存。
2. 数据资产完整：11 年、483 个校年、6,261 条分专业计划、3,356 条考试科目、1,169 条来源、483 条校年校验、39 条院校变迁。全部为仓库内 JSON。
3. 2021 年分专业表按计划类别拆行：1,030 行 = 698 个「院校×专业」单元，317 组重复业务键、332 条额外行；按行计数会高估专业数，`planTotal` 求和才正确。
4. 2022—2026 年年度总表、院校表、分专业表的计划合计互不相等，最大差 4,936 人（2024）。按行 join 院校×专业后求和会放大 16.34 倍。
5. 院校表 483 行 `sourceUrl` 全空，`sourceText` 仅 11 种年份级引用串；1,169 条来源未与院校行建立逐校映射。分专业/考试表 100% 有 `sourceUrl`（2020 年部分为长文本，非合法 URL）。
6. 静态导出可用，但 JSON 通过 `import` 进入 JS bundle（chunks 约 8.8 MB）；`postbuild-static.mjs` 实际复制 0 个文件，是静默失效的保障。
7. 结论：保留数据与路由语义，新建「标准化层 → BI 发布层 → 本地查询引擎 → 图表/看板」四层，不新增后端。

## 1. 技术基线
| 项 | 现状 |
| --- | --- |
| 框架 | Next.js 16.4.6 App Router，React 19.3.1，`output: 'export'` |
| 呈现 | Tailwind 4.3.3 + CSS 变量；HeroUI 仅全局引 CSS；图表为手写 SVG/CSS；表格 AG Grid 36.3 |
| 文档 | `next-mdx-remote` + `remark-gfm`；政策/趋势/质量页构建期读 Markdown |
| 路由 | `/` `/explore` `/policy` `/trends` `/quality` `/sources` `/transitions`；旧地址 `/schools` `/majors` `/exams` `/annual` 跳转；`/docs` 别名 |
| 数据管线 | `build-data.mjs` 读仓库外 `C:/Users/chenv/Desktop/zsb` 的 CSV/raw，生成 `content/data/**` 与 `lib/data-tables.ts` |
| 已知问题 | `metrics.json` 覆盖率把「未公布」算作有值；`num` 定义未使用；`transitions.year` 为字符串 |

## 2. 现有功能保留清单
| # | 能力 | 处理 |
| --- | --- | --- |
| 1 | 四数据集切换、年份切换 | 扩展为 6 数据集 |
| 2 | 指标、分组、筛选、TopN、聚合 | 升级为多指标/多级分组/聚合方式 |
| 3 | 点击排行下钻，明细表同步 | 保留，增加图表点击联动与撤销 |
| 4 | 明细搜索、筛选、排序、分页、CSV | 保留 AG Grid，新增按查询结果导出 |
| 5 | 缺失不参与求和、不按 0 计；覆盖率随指标 | 写入新引擎硬约束 |
| 6 | 专科专业按报考范围原文反查 | 保留，加来源与免责声明，不推断资格 |
| 7 | 政策、趋势、质量、来源、变迁页 | 保留内容，迁移到新壳与查询组件 |
| 8 | 考试倒计时、483 校年校验、旧地址跳转、来源筛选 | 保留 |

## 3. 数据资产与粒度
| 数据集 | 文件 | 粒度（一行=） | 行数 | 唯一键 | 关键问题 |
| --- | --- | --- | ---: | --- | --- |
| 年度总表 | `annual.json` | 年份 | 11 | `year` | 2022—2026 计划总数为第三方统计 |
| 院校年度 | `schools.json` | 年份×院校 | 483 | `year+school` | `sourceUrl` 全空；计划口径逐年不同 |
| 分专业计划 | `majors/<year>.json` | 年份×院校×专业×计划类别 | 6,261 | 见 §5 | 2021 年拆行；学费/报名/录取大面积为空 |
| 考试科目 | `exams/<year>.json` | 年份×院校×专业 | 3,356 | `year+school+major` | `course2` 空 87.3%；2023 缺武汉城市学院 13 行、2026 缺湖北科技学院 14 行 |
| 专业实体 | `entities.json.majors` | 专业名称 | 203 | `name` | 189 个唯一代码；方向班名称未归一 |
| 院校实体 | `entities.json.schools` | 院校名称 | 59 | `name` | 6 组转设/更名别名，归并后 53 所实体 |
| 院校变迁 | `transitions.json` | 事件 | 39 | — | 含明确「（原…）」别名 |
| 来源清单 | `sources.json` | 来源 | 1,169 | `id` | 官方 839、第三方 309、未标注 21 |
| 校年校验 | `checks.json` | 年份×院校 | 483 | `year+school` | 一致 323、小额差额 155、不一致 5；`type` 全空 |
| 考试日历 | `exam-dates.json` | 考试节点 | 14 | — | 2027—2029 为预计值，已标注 |

缺失率（分专业表）：`planTotal` 0%、学费 73.1%、报名 87.5%、录取 88.7%、报考范围 52.2%、考试科目 46.4%、教材 56.9%；`englishLine`、`subjectLine` 100% 为空。院校表：报名 31.7% 空、录取 83.4% 空。考试表：教材 19.6% 空、单科线 33.3% 空。`null` 与「未公布」混用，新层统一识别，不转 0。

## 4. 数据字典（摘要）
完整字典在第二阶段生成 `public/data/v1/dictionary.json`，并由 `/sources` 渲染。
| 字段 | 类型 | 含义 | 缺失语义 | 来源 |
| --- | --- | --- | --- | --- |
| `year` | 年 | 招生年份 | 无 | 各表 |
| `school` / `type` / `location` / `authority` | 文本/枚举 | 院校、性质、所在地、主管部门 | 空 | C/D 表 |
| `major` / `code` | 文本 | 专业名称/代码 | 代码缺 1.8% | D 表 |
| `planRegular/Special/Veteran/Skill` | 人 | 四类计划 | 未公布 | D 表 |
| `planTotal` | 人 | 计划合计 | 无 | D 表 |
| `applicants` / `admitted` | 人 | 报名/录取 | 未公布 | C/D 表 |
| `tuition` | 元/年 | 学费 | 未公布；多专业金额串不可数值化 | C/D 表 |
| `scope` | 文本 | 报考范围原文 | 未公布 | D 表 |
| `courses` / `books` / `line` | 文本 | 科目/教材/单科线 | 未公布 | C/D/E 表 |
| `sourceType` / `confidence` | 枚举 | 官方/官方转载/第三方；高/中 | 无 | C/D/E 表 |

## 5. 关联关系
```text
entities.schools (canonical schoolId)
   │ 1:n（别名归并：transitions 的「（原…）」）
   ▼
schools (year × schoolId) ──1:1── checks (year × school)
   │ 1:n
   ▼
plans (year × schoolId × major × planCategory)
   │ 1:0..n（2021 同一专业有 1—3 行）
   ▼
exams (year × schoolId × major)
annual (year)          ← 仅年度级，不与行级事实表 join
transitions (alias)    → entities.schools
sources (scope 文本)   → 无稳定外键，不能程序化逐行回链
```
`plans` 与 `exams` 按 `year+schoolId+major` 关联；`exams` 一行对 `plans` 可能多行，禁止 join 后求和。`schools` 与 `plans` 粒度不同，禁止互相加总替代；2021 年业务键必须包含 `planCategory`。

## 6. 口径与质量风险
| 风险 | 证据 | 影响 | 处理 |
| --- | --- | --- | --- |
| 2021 重复键 | 317 组、332 行，均为不同计划类别 | 按行计数高估专业数 | 建 `planCategory`；计数用 `countDistinct` |
| 计划合计不一致 | 2022 年 44,109 / 39,204 / 41,902；2024 年 48,376 / 40,766 / 43,440；最大差 4,936 | 跨数据集相加制造假总数 | 指标带数据集与口径；质量页对照 |
| join 放大 | 按行 join schools×majors 后求和放大 16.34 倍 | 关联查询失真 | 发布层预计算属性；禁止行级 join 后求和 |
| 院校计划口径逐年不同 | checks：全口径 333、普通 101、普通+专项+退役 49 | 跨年趋势断口径 | 默认用年度总表；院校表计划标注口径 |
| 分项与合计不一致 | 2026 荆楚理工学院 7 行 `planTotal` 未含技能计划 98 人 | 分项求和 ≠ 合计 | 保留原值；指标分别标注 |
| 来源不可逐校回溯 | `schools.sourceUrl` 全空；`sourceText` 仅 11 种 | 无法点开每校原始来源 | 展示年份级引用串；不伪造映射 |
| 缺失与 0 混用 | `null`、「未公布」、显式 `0` 并存 | 缺失被当 0 | 严格解析；全空分组返回 null |
| 覆盖率元数据错误 | `has()` 把「未公布」算作有值 | 原覆盖率不可信 | 发布层重算 |
| 校验表异常 | 3 行置信度 `high/medium`、`medium/high`；`type` 空 | 筛选失真 | 质量页标出；不静默改写 |
| 考试记录缺口 | 2023 武汉城市学院 13 行、2026 湖北科技学院 14 行无考试；29 条计划无对应考试 | 不是未招生，只是未采集 | 详情页/质量页标注 |
| 目录外原始数据 | `build-data.mjs` 依赖仓库外路径 | 无法完整重建原始层 | 保留 `content/data`；发布层从它生成 |
| 专科→本科无官方对照 | 仅有 `scope` 原文 | 不能判定资格 | 只做原文反查，附免责声明 |

## 7. 目标架构
```text
原始层     仓库外 CSV/Markdown（不改动）
标准化层   content/data/*.json（现有，不改动）
发布层     public/data/v1/*.json（实体 ID、别名、维度、索引、字典、质量、manifest）
查询层     lib/bi：数据集/指标/维度/关联注册中心 + AnalysisQuery + Arquero/Web Worker + 缓存
呈现层     Mantine v8 + ECharts（按需注册）+ AG Grid 明细表 + 看板
存储       URL Search Params / localStorage / IndexedDB / JSON / CSV Blob
```
Arquero 评估：用它做过滤、分组与聚合；`mean/min/median` 忽略 null，但 `count` 计行数，因此引擎为每个指标派生 `have` 标记计算覆盖率，分母只算有值行；全空分组返回 null。

## 8. 统一查询接口
```ts
type AnalysisQuery = {
  dataset: 'annual' | 'schools' | 'plans' | 'exams' | 'majors' | 'policy';
  metrics: { id: string; agg?: 'sum' | 'mean' | 'median' | 'min' | 'max' | 'count' | 'countDistinct' }[];
  dimensions: string[];
  filters: { field: string; op: 'in' | 'eq' | 'contains' | 'range'; values: (string | number)[] }[];
  yearRange?: [number, number] | null;
  sort?: { by: string; dir: 'asc' | 'desc' }[];
  limit?: number | null;
  distributionFor?: string | null;
};
```
返回 `rows + columns + meta`；`meta` 必含：命中行数、分组数、每指标可计算/总行数、数据集粒度、口径、来源、缺失行数、耗时。图表与表格消费同一份 `AnalysisResult`。

## 9. 实施阶段与验收
| 阶段 | 交付 | 验收 |
| --- | --- | --- |
| 1 审计 | 本文件 | 保留清单、字典、粒度、关联、风险齐备 |
| 2 数据仓库 | `build-warehouse.mjs`、`public/data/v1/**` | 行数/唯一键/引用完整性通过；ID 稳定；别名归并 |
| 3 查询引擎 | `lib/bi/**`、Worker、缓存 | 单测覆盖缺失、去重、关联、同比、TopN；图表/表格同源 |
| 4 图表 | ECharts 注册中心/适配器 | 13 类图表按查询动态生成 |
| 5 Explore | 数据集/指标/维度/多级分组/筛选/图表/明细/导出 | 下钻、URL 分享、重置/撤销可用 |
| 6 看板 | 增删/拖动/尺寸/全局与独立筛选/交叉筛选/导入导出/预设 | 刷新后保留；JSON 往返 |
| 7 业务页 | 院校/专业详情、2—5 校对比、专科反查 | 来源、口径、科目、历年计划齐全 |
| 8 其他页 | 首页/趋势/政策/质量/来源/对比/看板 | 现有能力不回退；移动端可用 |
| 9 验证 | 测试、静态构建、部署检查 | 构建成功；深层路由/数据路径/刷新/移动端/错误态通过 |

## 10. 已知限制
- 不提供专科→本科资格判定，只按 `scope` 原文关键词反查；空值不参与匹配。
- 不把计划当录取；2023—2026 无录取总数，只展示已公布口径。
- 不合并年度总表与分专业表的计划数；两者并列展示并标注差额。
- 不在仓库内复制原始 CSV；院校 `sourceText` 编号与来源清单无明确映射，不自行推断。
