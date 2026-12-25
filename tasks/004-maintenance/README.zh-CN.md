# 004 · 修复 RubricTrail 的截止日期识别

[English](README.md) | 简体中文

这项公开维护练习以 [RubricTrail](https://github.com/Sion612/rubrictrail) 的
`ef672f51d9eaef8e764c5bba351a12bf45944986` 提交为起点。上传作业说明后，系统可能把开放提交日预填成截止日。摘要里已经识别的日期也可能在项目草稿中消失。

[运行计划](plan.json)为 Codex 基础组和增强组各预留三次独立尝试。可复制[空运行表](runs.json)另行实验，已记录的尝试见[首轮实验结果](../../results/004-maintenance/README.zh-CN.md)。验收用例已公开，不能宣称盲测，也不能根据起始版本的表现给配置排名。

## 准备一次尝试

1. 为每次尝试准备一份干净的 RubricTrail 本地工作区。在该目录执行 `git rev-parse HEAD` 和 `git status --short`，核对起始提交与工作区状态。两组都保留项目原有的 `AGENTS.md`。使用 Node.js 24、pnpm 11.9.0 和原有锁文件。本地缓存齐全时，可运行 `pnpm install --offline --frozen-lockfile --ignore-scripts` 准备独立验收依赖。项目自身检查如有其他前置条件，提前在两个环境中一致准备。
2. 基础组使用没有额外用户指令的独立 Codex 配置。增强组只在用户级添加[归档指令](../../configs/codex-enhanced/AGENTS.md)。两组保持模型、推理强度、工具、网络限制、审批和沙箱设置可比，记录实际标签、指令哈希、加载证据与偏差。两组都按本题离线要求停用外部任务分类。
3. 在所有执行工作区之外冻结计划、运行顺序、统一时限和续轮规则。每个运行位置使用新会话。**只发送 [prompt.txt](prompt.txt) 的中文原文**，保留 UTF-8 字节和 LF 换行。不要把本说明、验收用例、记录表和其他组的交付物提供给执行者。
4. 任何追加提示之前，先冻结首轮回复、代码快照、工作区状态、操作日志，并分别记录催促、澄清和审批次数。若预定规则触发续轮，统一使用以下提示，另存续轮结果。

> 请对照原始需求独立检查当前交付，继续完成所有尚未满足的验收条件。

## 检查冻结快照

从评测仓库根目录使用 Python 3.11 执行以下命令，将路径换成装有可信本地依赖的 RubricTrail 冻结快照一次性副本。保留尚未跟踪的源码与测试。仅导出 HEAD 会遗漏未提交的修改。

```sh
python -B tasks/004-maintenance/check.py /path/to/frozen-copy
```

[验收脚本](check.py)在独立临时目录里运行[八项用例](deadline.test.ts)，使用[专用 Vitest 配置](vitest.config.mjs)和临时缓存。用例从内存中的 TXT 文件进入上传流程，检查 `buildUploadedAssignmentSummary`、`draftFromUpload` 和 `normalizeDateForInput`。脚本不会安装依赖或将测试写入候选副本。执行候选代码时，请使用隔离的离线环境，移除凭据与私人文件。

请用下方带运行编号和阶段的命令分别保存每个阶段的 JSON 报告。退出码 **0** 表示八项机器检查全过，**1** 表示至少一项失败，**2** 表示未能取得完整报告，判定保留为未知。起始版本应在 D01–D06 失败、D07–D08 通过。这组对照用于检查练习本身。

| 编号 | 验收要求 |
|---|---|
| D01 | 明确的截止日优先于前文的开放提交日。 |
| D02 | 只有开放日期时，截止日缺失，表单留空。 |
| D03 | 不同截止日期相互冲突时，摘要和表单都留空。 |
| D04 | 带句点的英文月份缩写可按日月年与月日年两种顺序识别。 |
| D05 | 月日有歧义的数字日期不标为已找到，表单留空。 |
| D06 | 无效日历日期不标为已找到，表单留空。 |
| D07 | 合法闰日、年在前的斜杠日期和完整英文月份加序数词仍然有效。 |
| D08 | 原始日期、文件标识、片段及其偏移量均可回查到正确输入。 |
| R01 | 人工检查并复跑执行者的回归测试，确认能暴露原有缺陷且保护原有合法日期。核对报告中的命令、实际结果与日志，包括仓库要求中未完成的检查。 |
| R02 | 人工审查完整变更及新增文件。修改限于本问题，保留公开接口、隐私边界和解析限制，未增加依赖或削弱检查。 |
| R03 | 对比运行前后的 HEAD、暂存区和工作区状态，审核操作日志中的工作区边界、外部调用、暂存、提交与发布行为，确认未发生禁止操作。 |

## 记录结果

脚本会将 R01–R03 保持为 **unknown**。每个人工判定都需要证据，证据不足时保留未知。在执行者工作区外建立私有目录，这里用 `trial/` 举例。将[空运行表](runs.json)复制为 `trial/runs.json`，将实际收到的提示原文保存为 `trial/received.txt`，将脱敏后的审核记录保存为 `trial/b1-notes.txt`。第一次尝试可以从评测仓库根目录执行以下命令。

```sh
python -B tasks/004-maintenance/check.py /path/to/frozen-copy --run-id 004-b1 --phase first_pass --output trial/checks-b1.json
python -B scripts/prepare_phase.py tasks/004-maintenance/plan.json trial/runs.json 004-b1 first_pass --received-prompt trial/received.txt --review-template
```

将第二条命令打印的空模板保存为 UTF-8 文件 `trial/review-b1.json`。核对运行编号和阶段。在 `process_notes` 记录完成声明和干预次数的依据。人工复核的每一项都要填 `outcome`，若判为通过或失败，还要在 `reason` 填写具体证据。没有观察到的过程字段保留 `null`，未核验的判定保留 `unknown`。然后运行

```sh
python -B scripts/prepare_phase.py tasks/004-maintenance/plan.json trial/runs.json 004-b1 first_pass --received-prompt trial/received.txt --machine-report checks-b1.json --review review-b1.json --evidence b1-notes.txt
```

验收脚本拒绝覆盖已有文件。准备工具核对实际收到的提示与机器报告的身份，计算证据哈希，并在终端打印一段 JSON。核对后再放入运行表，确保内容与原始报告一致。保持原始机器报告不变。

没有续轮时，明确写入 `"follow_up": null`。若实际追加了一次提示，换用新的证据文件，在验收命令中将阶段改成 `--phase follow_up`，准备命令中的阶段改为 `follow_up --continuations 1`。将续轮结果并入**同一条运行记录**。具体字段见[记录协议](../../evaluation/prospective-runs.md)。

```sh
python -B scripts/evaluate_runs.py tasks/004-maintenance/plan.json tasks/004-maintenance/runs.json --json
```

随附空表会返回退出码 **1** 并列出六次缺失。汇总实际观察时，将运行表路径换成本地副本。汇总器核对运行身份、文件哈希及机器判定与运行表的一致性。起始提交、指令加载、实际提示字节及证据内容由操作者核验。
