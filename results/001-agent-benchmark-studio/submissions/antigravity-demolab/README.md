# Agent Benchmark Studio

AI Agent 工程能力评测工作台，面向个人开发者记录、比较与分析 **Codex**、**Antigravity**、**Claude Code**（及自定义 Agent）在真实工程任务中的表现，全部数据与计算均在浏览器本地完成，无需后端服务器或外部 API。

## 核心功能

- **总览工作台（Overview）**：动态计算任务总数、验收通过率、平均交付耗时、平均人工干预次数与零干预一次通过率；提供 5 类工程场景 × Agent 能力适配矩阵、耗时-质量散点分布图、综合指标排行与动态场景选型建议。
- **任务记录管理（Records）**：完整支持搜索（标题 / 模型 / 技术栈 / 评审说明）、多维筛选（Agent / 任务类型 / 验收状态 / 模拟或自建来源）、多字段排序、侧滑详情抽屉（含同类型均值对比）、新增 / 编辑 / 删除评测记录。
- **双 Agent 对比分析（Compare）**：选择任意两个 Agent 与任务范围（全部或单项），生成动态对比结论、五维能力雷达图（验收通过率 / 质量评分 / 交付速度 / 自主程度 / 表现稳定性）、分任务类型柱状对比图与双侧任务明细。
- **本地持久化与示例管理**：内置 21 条明确标注为「模拟数据」的初始评测样本（覆盖 3 个默认 Agent 及 Bug 修复、前端开发、后端开发、安全审查、架构设计 5 类任务）；所有增删改自动保存至 `localStorage`，支持 JSON 导出与一键重置示例数据。

## 本地运行方法

在项目目录 `D:\AntigravityWorkspaces\agent-benchmark-studio` 下执行：

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 类型检查与单元测试
npm run typecheck
npm test

# 生产构建与本地预览
npm run build
npm run preview
```

> 注：在启用 PowerShell 脚本执行限制的 Windows 环境下，请使用 `npm.cmd` 和 `npx.cmd` 替代 `npm` / `npx`。

## 技术栈与目录结构

- **前端框架**：React 19 + TypeScript + Vite 7 + Tailwind CSS v4 + Lucide Icons
- **测试框架**：Vitest + jsdom
- **关键模块**：
  - `src/types/benchmark.ts`：领域模型、任务类型与状态预设
  - `src/data/seedRecords.ts`：21 条模拟数据样本
  - `src/lib/analytics.ts`：全动态指标聚合、矩阵推荐、对比雷达与选型结论计算
  - `src/lib/filters.ts`：搜索、筛选与多字段排序
  - `src/lib/storage.ts`：`localStorage` 持久化、JSON 导出与示例重置
  - `src/components/`：总览、任务记录、双 Agent 对比及表单/抽屉组件
