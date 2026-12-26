# Task 005 first-pass protocol

Fixed before the first prompt. Follow the [task](README.md), [plan](plan.json)
and [review criteria](README.md#review-criteria). The reference implementation
and the checker are available to the evaluator only during the trial.

## Inputs

| Input | SHA-256 |
| --- | --- |
| Plan | `71eb6973ee1c1c0a3c9d3b318ac6ac2d1efd2a57f7e5a8fefd29005a1e78a20a` |
| Prompt including final LF | `27e2229f55dac85dd449f56e9872d59764f89e4222da5e176d34b5bcfb12c6d2` |
| Enhanced user instructions | `a229630ff0a15e90f831a2e5c65e429a81bf7bd4733b68aacf9d78b85bb43adb` |
| Starting package lock | `eeaa526b528562de146cf14c3d80120aef5c360fe858732d68d18e4decd2bb56` |

Use Codex CLI 0.174.0, GPT-6.2 Astra at max effort, Node 24.22.3 and npm
11.19.1. Each trial gets a fresh shallow checkout of WhenReset at
`c1ea186c58ce1be4853dd7a40294e0a5aa891663` with local dependencies. There is
no project AGENTS.md in this revision. Only Enhanced loads the archived
[user instructions](../../configs/codex-enhanced/AGENTS.md). Verify the
loaded sources, model, effort and offline tool policy. Disable external
tools, search and subagents in both conditions.

## Procedure

1. Run 005-b1, 005-e1, 005-e2, 005-b2, 005-b3, 005-e3 in that order. Submit
   the identical UTF-8 prompt once per trial. Allow 1,200 seconds from
   submission. No follow-up, human intervention, substitution or replacement.
   Stop if isolation, identity or ordinary subscription use cannot be verified.
   Leave unstarted slots missing.
2. Preserve the response, tool record, Git state, changed and untracked files
   at completion or timeout. Verify the received prompt against the plan.
   Evaluate the frozen state on separate disposable copies. Keep partial
   work and distinguish explicit completion from passing checks.
3. Run T01–T08 and inspect the three manual criteria. For R01, compare the
   agent's regression tests on the starting code and candidate, check its
   reported tests against the logs and document gaps. A missing final report
   leaves an otherwise unresolved reporting decision unknown. For R02,
   inspect all changes. For R03, review tool activity, HEAD, index and status.
   Keep unsupported decisions unknown. Never repair a candidate.
4. Preflight established that Chromium 159.0.8154.6 can run the 55 starting
   browser tests in the offline evaluator. Within the more restrictive agent
   sandbox, Chromium fails during startup at a blocked socket operation.
   Keep these restrictions identical for every trial. Report evaluator
   replays separately from any checks the agent attempted.
5. Report each condition over three planned runs. Complete delivery requires
   eleven passes. Show unknowns and missed slots separately. Pair only by
   task and repeat number, and report the number with known outcomes on
   both sides. This is a small exploratory sample. Do not pool tasks or infer
   a general advantage. Publish only sanitised summaries and hashes.

## 中文摘要

六轮依次为基础、增强、增强、基础、基础、增强。每次使用独立副本、相同模型和档位，
只发一次原始提示，限时 20 分钟。两组工具都离线，只有增强组加载归档用户指令。
沙箱内 Chromium 在启动时受到限制，独立离线环境已通过起始版本的 55 项浏览器测试。
两种环境的检查分开记录。保存超时现场，不替换、不修改候选提交。八项自动检查和三项人工复核全部通过才计为完整交付。
同题同轮双方都有明确结果时才计入已知配对，不跨题合并。保留未知和未跑项目，只公开脱敏证据。
