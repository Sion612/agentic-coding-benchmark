# Agentic Coding Benchmark

[English](README.md) | 简体中文

**Personal exploratory evaluation of coding-agent enhancements** — Codex AGENTS.md vs. baseline; Antigravity Gemini DemoLab vs. baseline.

面向真实工程交付的个人探索性横评：三项任务、十份成品。对比的是具体交付，不是厂商官方跑分或统计显著性研究。

## 实验配置补充

实验操作者确认，前两轮 Codex 增强组实际均使用同一份完整全局 `AGENTS.md`。原先仓库归档的是拟定精简版，现已按提供的中英对照稿还原完整混合语言版本，并保留历史拟定版和译本。详见[配置归档](configs/codex-enhanced/README.md)。实际指令包含在条件允许时调用 Gemini Decision MCP 进行任务分类的策略；调用是否发生、基准组工具是否一致均未知，不能将结果视为严格的单一提示词变量对照。

## 当前结果

| 任务 | 提示词 | Codex AGENTS.md | Antigravity DemoLab |
|---|---|---|---|
| [01 · Agent Benchmark Studio](results/001-agent-benchmark-studio/README.md) | 详细需求 | 基线与增强均 15/15 功能项；未观察到明显增益 | 两组均 14/15；增强组视觉略有改善，未显示明确功能增益 |
| [02 · 个人投资组合](results/002-portfolio/README.md) | 一句话 | 两份基础账本表现接近 | 扩展分析各有错误；增强组拦截超卖但收益指标仍有缺陷 |
| [03 · 高端腕表官网](results/003-watch-brand/README.md) | 一句话 | 未测 | 未调用的 Maison 在整体品牌视觉上更受审查者偏好；调用组有可读性和移动端局部优势 |

**结论：本次三个探索性案例没有观察到稳定、明显的增强收益。** 这不证明两种增强手段普遍无效，更不能证明 DemoLab 导致退步。一次/组、未独立核实生成配置、缺少完整过程日志以及不同的产品实现范围，均限制因果判断。提前结束倾向和人工接力次数未测得。

Gemini 团队在 [DemoLab README](https://github.com/google-gemini/demolab) 报告使用前端 Skill 的设计偏好胜率为 67%（对无 Skill）和 75%（对流行第三方 Skill）。这些是偏好比例，不是质量提升幅度，不是整体工程能力；本项目的任务与评测方法不等价于团队内部评测。

## 评测一次真实的维护任务

[任务 004](tasks/004-maintenance/README.zh-CN.md) 以 RubricTrail 中把开放提交日误当成截止日的问题为起点。[首轮实验结果](results/004-maintenance/README.zh-CN.md)分别列出八项日期检查、回归测试复核、修改范围和操作记录。[冻结方案](results/004-maintenance/protocol.md)规定每次只发一次提示，限时 20 分钟。

[任务 005](tasks/005-reset-refresh/README.zh-CN.md)要求修复 WhenReset 的整分之间到点刷新问题。
[冻结方案](tasks/005-reset-refresh/protocol.md#中文摘要)为两组各安排三次尝试。旧代码通过 3/8、历史修复通过 8/8，
这两个数字只用于校准验收程序。

[第 005 题六次首轮结果](results/005-reset-refresh/README.zh-CN.md)均通过十一项验收，基础组与增强组各 3/3。
[补充观察](evaluation/reset-latency.md#回调延迟时显示什么)发现两种处理回调延迟的方式，未纳入评分。

[配对检查](evaluation/compare-replicates.md)按题目和重复编号显示两组的证据是否齐全。第 004 题三组配对里，
只有一组的双方交付结果都已确定。原始统计保持不变。

在仓库根目录使用 Python 3.11 或更高版本，离线复核第 004 题的公开结果。

```sh
python -B tests/test_published_004.py -v
```

这条命令将冻结的计划、增强指令和已发布账本与归档摘要比对，依次核对六轮观察记录，再根据公开报告复算日期检查和首轮交付统计。它不会运行模型或执行私有提交。

还可以在本地运行[合成示例与回归测试](evaluation/prospective-runs.md)。

```sh
python -B scripts/evaluate_runs.py evaluation/examples/synthetic/plan.json evaluation/examples/synthetic/runs.json
python -B -m unittest discover -s tests -v
```

示例只演示计分和证据不足时的处理，不计入历史结果或新任务。

## 查阅与复现

在仓库根目录运行以下命令。只需 Python 3.11 或更高版本的标准库。

```sh
python -B scripts/verify_archive.py
```

命令会离线核对三轮十份提交的 348 个收录文件和两份证据 ZIP，从第一轮逐项记录复算 F01–F15，单列 F16。它不会启动应用或复跑浏览器测试，也无法确认首次交付状态或补回第三轮缺失的浏览器证据。预期输出、第二轮更正后的映射和 Windows 换行处理见[档案校验说明](evaluation/archive-verification.md)。

- [`tasks/`](tasks/) 收录原始任务文本和[维护练习](tasks/004-maintenance/README.zh-CN.md)的运行计划与独立验收用例。
- `configs/`：增强规则与 Skill 配置说明，含操作者确认实际使用的完整 Codex 配置（依据对照稿还原）及历史拟定版；不意味着每次生成时均已独立核实生效。
- `evaluation/`：原计划协议、验收标准；实际完成的检查以各轮结果为准。
- [`results/submissions.json`](results/submissions.json)：所有十份成品的文件、正确组别、证据 ID 与原 ZIP SHA-256；第二轮以用户最终更正为准。
- `results/*/submissions/`：保留原始项目源码、依赖锁文件和适用的产品素材；未修改产品代码。为便于归档排除了依赖、构建产物和部分运行时文件。个别原包内的字体二进制未再分发，需从原始 ZIP 恢复（见 `results/omitted-assets.json`）。运行方法以项目自身 README、package.json 为准；并非统一的一键运行器。
- `results/*/evidence/`：前两轮保留的原始测试证据包。第二轮历史报告的错误分组由该轮 README 明确更正；第三轮原始浏览器证据当前不可用。
- `results/source-manifest.json`：每个收录项目文件的原始 ZIP 路径和 SHA-256。

所有测试数据均为演示或审查用数据。不要将作品直接作为金融决策工具或真实品牌服务部署；已确认的缺陷保留作为实验结果。

## 发布与范围

本项目是个人评测，不代表 OpenAI、Google 或其他厂商。没有宣称这些生成物及所有第三方素材可无条件公开再授权；发布前需确认素材、依赖及代码许可。建议先使用私有仓库。没有新增统一许可证，也没有发布 GitHub Pages。
