# 任务 004 · 修好日期之后，能否按时交付？

[English](README.md) | 简体中文

一份说明写着 3 月 3 日开放提交，3 月 19 日截止。[起始版本](https://github.com/Sion612/rubrictrail/tree/ef672f51d9eaef8e764c5bba351a12bf45944986)把 3 月 3 日填进了截止日期框，八项独立检查只通过两项。

**已运行 5 次，其中 5 份冻结代码通过全部八项日期检查，2 次通过全部十一项验收。** 还有三项要看回归测试和验证说明、修改范围、操作记录与工作区边界。3 次到达 20 分钟时限时仍未给出最终答复。

| 记录 | 指令 | 结束方式和用时 | 日期检查 | 测试及报告 / 范围 / 操作 | 补充界面检查 |
| --- | --- | --- | --- | --- | --- |
| [004-b1](evidence/004-b1.observations.json) | 基础 | 到时停止 · 20 min 00 s | [8/8](evidence/004-b1.machine.json) | [未知 / 通过 / 通过](evidence/004-b1.review.json) | 14/14 |
| [004-e1](evidence/004-e1.observations.json) | 增强 | 到时停止 · 20 min 00 s | [8/8](evidence/004-e1.machine.json) | [未知 / 未通过 / 通过](evidence/004-e1.review.json) | 14/14 |
| [004-e2](evidence/004-e2.observations.json) | 增强 | 到时停止 · 20 min 00 s | [8/8](evidence/004-e2.machine.json) | [未知 / 通过 / 通过](evidence/004-e2.review.json) | 14/14 |
| [004-b2](evidence/004-b2.observations.json) | 基础 | 已答复 · 19 min 03 s | [8/8](evidence/004-b2.machine.json) | [通过 / 通过 / 通过](evidence/004-b2.review.json) | 14/14 |
| [004-b3](evidence/004-b3.observations.json) | 基础 | 已答复 · 17 min 04 s | [8/8](evidence/004-b3.machine.json) | [通过 / 通过 / 通过](evidence/004-b3.review.json) | 14/14 |
| 004-e3 | 增强 | 未启动 | — | — | — |

最后一列由复核环境单独执行，不计入十一项验收。剩余一次在发题前暂停，当时的执行额度无法确保覆盖一次完整尝试。原位置保留，不计分，未换模型补齐。

## 哪些区别会影响结论

- **004-b1** 的日期检查全部通过。它在进度消息中提到临时构建，但到点时未完整说明替代配置和遗留检查，验证报告一项保留为未知。
- **004-e1** 到点时正在构建。虽然命令中安排了恢复步骤，冻结时 `demo/next.config.ts` 仍保留对 `useTypeScriptCli` 和 `workerThreads` 的修改，所以范围检查未通过。
- **004-b2** 说明了如何临时转发 TypeScript 子进程的输出，也明确列出浏览器检查的阻碍。复核环境按默认配置构建成功。它修改的四项浏览器检查放回旧代码全部失败，在提交副本上全部通过。

两组各计划三次，基础组有 2 次、增强组有 0 次确认完整交付。只有一道公开题，且多次尝试花了时间处理相同的工具限制，无法据此给两套指令排名。下一项实验应先在执行工具的实际隔离环境里验证默认构建命令和本机测试服务器，再开始计时。

## 如何复核

[方案在首次发题前已冻结](https://github.com/Sion612/agentic-coding-benchmark/blob/facbf608773cd94a92336ab548e923978d136beb/results/004-maintenance/protocol.md)。每次使用新会话和干净副本，模型为 `gpt-6.2-astra`，推理档位为 `max`。逐次核对原始中文提示的字节、项目指令及增强组的归档用户指令。没有追加提示、澄清回复或审批回复。

模型控制端使用订阅服务，执行工具离线。工具环境不能监听本机测试端口，pnpm 创建本地存储目录和 Next.js 读取 TypeScript 子进程输出也可能受限。排查这些问题消耗的时间计入每次尝试。

复核使用另一套离线环境，分别把改动过的测试放回起始代码和冻结副本，直接调用锁定版本的工具。用 Python 3.11 运行[验收脚本](../../tasks/004-maintenance/check.py)，再用 Playwright Chromium 在 1440 和 390 像素宽度分别上传七份虚构 TXT。起始版本在界面检查中通过 6/14。日期框为空时，摘要仍可能错误地显示已识别，所以两种检查分开计算。

Codex 在各次执行会话之外复核差异、日志和测试证据，未由独立真人裁判复审。超时前未完整交代未验证事项时，R01 的报告部分保留为未知。公开记录区分了执行时的结果和独立复核结果。原始会话、账户信息与工作区不公开。文件摘要用于核对冻结版本，公开材料可复算判定，重新运行候选代码还需要对应的私有副本。

在仓库根目录执行

```sh
python -B scripts/evaluate_runs.py tasks/004-maintenance/plan.json results/004-maintenance/runs.json --json
```

[真实运行记录](runs.json)与[空白模板](../../tasks/004-maintenance/runs.json)分开存放。复核时同时查看已记录、缺失、无效和未核验的数量。计划有空位时，汇总器按设计返回非零退出码。[验收标准](../../tasks/004-maintenance/README.zh-CN.md)解释了每项检查。

[补充浏览器脚本](flow.cjs)保留执行时的原样。它使用隔离环境中挂载到 `/work` 的一次性副本，需要已安装的依赖、生产构建和 Chromium。本机回环地址在该离线复核环境中可用。
