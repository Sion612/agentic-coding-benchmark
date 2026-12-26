# 第 005 题 · WhenReset 的精确到点刷新

[English](README.md) · 简体中文

**基础组 3/3，增强组 3/3。** 三对结果都完整，六次均通过[八项自动检查和三项人工复核](../../tasks/005-reset-refresh/README.md#review-criteria)。
这道题的分数已经封顶，无法区分两组。单题六次成功也不足以判断附加指令对其他任务的效果。

## 每轮交付

时钟走到 16:08:07 时，旧代码仍提示“还剩不到 1 分钟”。六份实现都能用一个共用定时器在目标时刻刷新，
并继续按整分更新。旧代码通过 3/8，历史修复通过 8/8。这两次是验收程序的对照，不计入实验成绩。

| 轮次 | 条件 | 秒数 | 在旧代码上失败 | 修复后定向通过 | 全库单测通过 | 浏览器复测通过 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [005-b1](evidence/005-b1.observations.json) | 基础 | 1082.5 | 5 | 23 | 150 | 55 |
| [005-e1](evidence/005-e1.observations.json) | 增强 | 781.3 | 2 | 20 | 147 | 55 |
| [005-e2](evidence/005-e2.observations.json) | 增强 | 826.4 | 4 | 21 | 148 | 55 |
| [005-b2](evidence/005-b2.observations.json) | 基础 | 760.2 | 3 | 21 | 148 | 55 |
| [005-b3](evidence/005-b3.observations.json) | 基础 | 931.2 | 5 | 28 | 150 | 55 |
| [005-e3](evidence/005-e3.observations.json) | 增强 | 758.2 | 5 | 27 | 149 | 55 |

表格按执行顺序排列，点击轮次可看脱敏观察和源码摘要值。
评估时先把每轮改过的测试放回起始版本，再在冻结副本上运行同一批测试。
各轮补充的用例数不同，测试多不会额外加分。六份代码的独立类型检查和构建均通过。

## 实验方式

[实验方案](../../tasks/005-reset-refresh/protocol.md#中文摘要)已在首轮提示发出前提交到
[73f216b](https://github.com/Sion612/agentic-coding-benchmark/commit/73f216bdecc3dd26b7ba0a3e0f7a4c4d4647b656)。
每轮均用 GPT-6.2 Astra、max 档和相同起始版本的全新副本。只有增强组加载归档用户指令。
六轮均在 20 分钟内给出最终答复并报告完成。没有追问、澄清、审批回复或替换尝试。

六个会话内的受限环境都无法启动 Chromium，六次答复都披露了这个限制。
表中浏览器一栏来自**评估者在独立离线环境对冻结副本的复测**，使用合成页面，无法据此确认真实账号页面的兼容性。
复核者能看到组别，人工评判没有采用盲法。

## 得分之外的差异

[补充观察](../../evaluation/reset-latency.md#回调延迟时显示什么)把首次回调分别延后 3 和 250 毫秒。
在这两种情况下，005-b1 与 005-b3 先显示已到重置时刻，另外四份与历史修复直接显示已过去的时间。
六份实现都没有继续显示还剩多久，到下一整分的观测点全部显示已过去的时间。
这一观察在看过前几份实现后才设计，不计入评分。
[24 条记录](latency.json)包括六份候选、两个对照以及每份的三种延迟。

## 核验公开证据

在仓库根目录用 Python 3.11 或以上版本运行以下命令。

```sh
python -B tests/test_published_005.py -v
python -B scripts/evaluate_runs.py tasks/005-reset-refresh/plan.json results/005-reset-refresh/runs.json
python -B scripts/compare_replicates.py tasks/005-reset-refresh/plan.json results/005-reset-refresh/runs.json codex-baseline codex-enhanced
```

[运行记录](runs.json)关联每轮的自动验收、人工复核和观察摘要。上述命令复算结果并核对文件摘要。
公开材料不含原始会话、凭据或私有工作区。重新执行候选实现需要原始副本，两个公开对照可按
[复现说明](../../tasks/005-reset-refresh/README.zh-CN.md#离线复现)独立验证。
