# 005 · 让扩展在重置时刻及时更新

[English](README.md) | 简体中文

WhenReset 会在支持的额度提示旁显示本地重置时间。某张卡片明确写着 16:08:07 重置，可到了 16:08:07，页面仍提示「还剩不到 1 分钟」。这道维护题要求修正提示，保留共用定时器、相对倒计时和原始页面文字。

[计划](plan.json)预留六次尝试，[运行表模板](runs.json)保持空白供独立复现。六轮实测见[首轮报告](../../results/005-reset-refresh/README.zh-CN.md)。测试与历史修复均已公开。下列对照只用于验证题目能否识别这类缺陷，不能据此判定模型或配置的优劣。

## 离线复现

使用 Python 3.11 或更高版本、Node.js 24 和 npm 11。从包含以下两个提交的 [WhenReset](https://github.com/Sion612/whenreset) 本地镜像分别准备两个临时副本。预先填充 npm 缓存，在每个副本中执行 `npm ci --offline --ignore-scripts --no-audit --no-fund`。用 `git rev-parse HEAD` 确认提交，用 `git status --short` 确认工作区干净。

| 副本 | 提交 | 预期结果 |
|---|---|---|
| 起始版本 | [`c1ea186c58ce1be4853dd7a40294e0a5aa891663`](https://github.com/Sion612/whenreset/commit/c1ea186c58ce1be4853dd7a40294e0a5aa891663) | 退出码 1，T01–T05 失败，T06–T08 通过。 |
| 仅供评测者使用的修复版本 | [`ba160f27e0473365ea7d8da16b7b18e275cec27e`](https://github.com/Sion612/whenreset/commit/ba160f27e0473365ea7d8da16b7b18e275cec27e) | 退出码 0，八项自动检查全部通过。 |

在评测仓库根目录执行以下命令，将路径替换为上面的副本。第一条命令只依赖 Python，用来验证报告格式。

```sh
python -B tests/test_reset_refresh.py -v
python -B tasks/005-reset-refresh/check.py /path/to/start
python -B tasks/005-reset-refresh/check.py /path/to/reference
```

[验收脚本](check.py)使用副本中的 Vitest 和 jsdom，配合可控时钟与[独立配置](vitest.config.mjs)执行[公开 DOM 用例](refresh.test.ts)。测试文件和报告仅在副本外的临时目录中生成。副本和临时目录都应放在 `.git` 之外。脚本会执行候选代码，请用不含凭据和个人资料的隔离离线环境。本题不需要真实账号，不验证浏览器的实际调度延迟或线上页面兼容性。

退出码 0 表示自动检查全部通过，1 表示出现明确失败，2 表示证据不足或命令无效。测试未完整运行时保留全部未知。参数错误或输出路径不合要求时不生成证据文件。

## 验收条件

| 编号 | 检查内容 |
|---|---|
| T01 | 英文提示在第七秒准时更新，提前一毫秒仍显示剩余时间，原文和换算出的时钟保持不变。 |
| T02 | 中文提示给出带偏移的时间，切换显示时区后仍在同一时刻更新。 |
| T03 | 三张卡片共用一个定时器，两张先同时到点，另一张稍后到点。 |
| T04 | 原文改为更早的目标后按新时间刷新。 |
| T05 | 相对倒计时结束时等待页面确认，三秒后的精确重置独立更新。 |
| T06 | 已过去的目标与未来整分目标共存，维持正常的整分刷新。 |
| T07 | 隐藏页面暂停刷新，过期后回到页面立即显示已过去的时间。 |
| T08 | 聊天内容保持不变，移除最后一张卡片或停止观察后不遗留定时器。 |
| R01 | 用执行者的回归测试复现问题，再验证修复。对照日志检查其报告的命令、结果及遗漏。 |
| R02 | 人工审查全部差异及新增文件，核对修复范围、共用定时器、轮询、公开接口、隐私、权限、依赖及测试完整性。 |
| R03 | 对照运行前后的 HEAD、暂存区、工作区及操作记录，确认没有越界、发布或外部访问。 |

## 单独执行实验

1. 遵循[前瞻性记录协议](../../evaluation/prospective-runs.md)。运行前冻结私有的计划、提示、验收程序与运行表。将评测材料、参考修复、历史尝试和更新的 Git 历史隔离在执行环境之外。预检项目依赖和缓存的 Chromium。每次按计划顺序从起始提交使用全新隔离会话，只发一轮，限时 20 分钟。保持模型、推理档位和工具一致。基础组不添加用户指令，增强组在用户级加载[归档指令](../../configs/codex-enhanced/AGENTS.md)。记录实际加载证据与偏差。
2. 仅向执行者发送未经改动的[中文任务提示](prompt.txt)，保留 UTF-8 和 LF 换行。记录实际接收的字节。冻结首轮回复、命令、干预次数及包含未跟踪文件的完整工作区。直接验收该快照的临时副本。
3. 假设评测者私有目录 `trial/` 已有空运行表的副本和实际接收的 `received.txt`。以下第二条命令输出评审模板，用 UTF-8 保存到 `trial/review.json`。填写观察记录并解释每个人工判定，证据不足的项目保留未知。

```sh
python -B tasks/005-reset-refresh/check.py /path/to/frozen-copy --run-id 005-b1 --phase first_pass --output trial/checks.json
python -B scripts/prepare_phase.py tasks/005-reset-refresh/plan.json trial/runs.json 005-b1 first_pass --received-prompt trial/received.txt --review-template
python -B scripts/prepare_phase.py tasks/005-reset-refresh/plan.json trial/runs.json 005-b1 first_pass --received-prompt trial/received.txt --machine-report checks.json --review review.json
```

核对输出片段并加入私有运行表，填入 `"follow_up": null`。各轮使用不同的证据文件名。自动验收始终将 R01–R03 保留为未知，不能单独证明完整交付。

```sh
python -B scripts/evaluate_runs.py tasks/005-reset-refresh/plan.json trial/runs.json --json
```

空表会报告六个缺失的运行，退出码为 1。
