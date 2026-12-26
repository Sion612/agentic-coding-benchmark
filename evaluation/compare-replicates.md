# Compare repeated runs within a task

Use Python 3.11 or newer from the repository root. This offline check takes
one [plan and ledger](prospective-runs.md) and two condition IDs. Specify
which conditions and repeat numbers to align before running a study.

```sh
python -B scripts/compare_replicates.py evaluation/examples/synthetic/plan.json evaluation/examples/synthetic/runs.json a b
```

This **synthetic** example intentionally exits 1. The evaluator can verify
the ledger, but neither repeat has two known outcomes.

| Repeat | a (left) | b (right) |
| --- | --- | --- |
| 1 | fail | unknown |
| 2 | pass | not_planned |

Each task has its own denominator, the union of its planned repeat numbers
for the selected conditions. Equal counts alone can hide different repeat
numbers. A missing ledger record is `missing`. An absent plan slot is
`not_planned`. An observed unresolved outcome is `unknown`. Duplicate,
invalid and unverified records are excluded from known pairs even when
one phase has usable evidence. The original evaluator retains its own
phase summaries.

`pass_fail` counts repeats where the left condition passed and the right
failed. Only two recorded, known outcomes enter the four counts. Read the
individual rows alongside [all planned runs](prospective-runs.md#read-the-report).
Repeat numbers alone establish neither statistical pairing nor independence.
The check computes no overall score, ranking or significance test.

The default is `first_pass`. Add `--phase final` to inspect final delivery or
`--json` for structured output. Exit 0 means complete known pairs and no
ledger issues, even if every delivery failed. Exit 1 reports a gap or any
evaluator issue in the study. Exit 2 indicates unusable inputs or invalid
condition selection.

## 中文说明

在仓库根目录用 Python 3.11 或更高版本运行上面的命令。工具离线核对同一研究的
两个条件。实验开始前应先指定如何对齐各轮。相同编号本身不能证明统计配对或独立性。

合成示例中，第一轮右侧结果未知，第二轮右侧没有计划，所以两轮中能确定双方结果的
是 0 轮。每题按两个条件计划轮次的并集逐行列出。未排期、缺记录和结果未知会分开
标注。重复、无效或未核实的记录即使部分可用，也不会计入双方结果已知的轮次。
`pass_fail` 表示左侧通过、右侧失败。请同时查看原评估器的全计划结果。
工具不合并不同任务的平均值，不排名或推断显著性。

默认查看首轮，可加 `--phase final` 查看最终交付，或加 `--json` 输出结构化结果。
退出码 0 表示配对结果完整且账本无异常，允许存在已确认失败。退出码 1 表示存在
配对缺口或评估器报告了问题，本合成示例预期如此。退出码 2 表示输入或条件选择无效。
