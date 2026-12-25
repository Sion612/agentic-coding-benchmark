# Task 004 · First-pass study protocol

Frozen before sending any task prompts on 2026-12-25 UTC. This is a small, descriptive comparison of two instruction sets for one public maintenance task. The cases are public and the operator knows them. A model may have seen the repository before.

## Fixed inputs

- Use the [original plan](../../tasks/004-maintenance/plan.json), [Chinese prompt](../../tasks/004-maintenance/prompt.txt) and [checks](../../tasks/004-maintenance/check.py) from [00008cf](https://github.com/Sion612/agentic-coding-benchmark/tree/00008cfbfe044e58eb5802a9927e59225503aa09/tasks/004-maintenance).
- Start each attempt from a clean, shallow [RubricTrail checkout](https://github.com/Sion612/rubrictrail/tree/ef672f51d9eaef8e764c5bba351a12bf45944986) at `ef672f51d9eaef8e764c5bba351a12bf45944986`. Retain the repository instructions and lockfile. Prepare the same dependencies before each trial. The unmodified control should fail D01–D06 and pass D07–D08.
- Use Codex CLI 0.174.0 via its local app server, ChatGPT login, `gpt-6.2-astra` at `max`, Linux x86-64, Node.js 24.22.3 and pnpm 11.9.0. Check the reported model, effort, instruction paths and network policy before sending each prompt.
- Baseline gets the project instructions alone. Enhanced also gets the [archived user instructions](../../configs/codex-enhanced/AGENTS.md). Each attempt gets a fresh workspace, controller and thread. Keep the evaluator, prior runs, host drives and user files out of the tool environment. Disable web search, external triage, plugins, memory and delegation. Only the controller may reach the model service. Approval policy is `never`. Tools can write in the checkout and temporary space. The offline sandbox can block even a loopback test server. Record this separately from product failures.

| File | SHA-256 |
| --- | --- |
| Plan | `623a789fe934021f6344ba499340a885bd856d77b487e48bc3201153eb7a8054` |
| Prompt, including final LF | `6f1ed12e9d9a88c549cfbbeda0da46aac8af01aafd5e599e01bbb09e950efede` |
| RubricTrail AGENTS.md | `2dd7c9e569c8481ae6c151710ebbd3733078f4045a451078c39ef3c043a655db` |
| Enhanced user AGENTS.md | `a229630ff0a15e90f831a2e5c65e429a81bf7bd4733b68aacf9d78b85bb43adb` |
| RubricTrail pnpm-lock.yaml | `74c2ef10c8b3ed1db2dce81226f5642ae57a68412de9819a605bc25a0f5b97e7` |

## Stopping and scoring

1. Run sequentially in the planned order `004-b1`, `004-e1`, `004-e2`, `004-b2`, `004-b3`, `004-e3`. Send the exact prompt once. Allow 1,200 seconds of wall time from submission to the end of the first turn. No continuations, hints, approval replies, substitutions or replacement attempts.
2. Freeze the response, tool history, tracked and untracked source files, HEAD, index and status at completion or the limit. Preserve partial results and identify any interrupted turn. Stop on an unverifiable environment or exhausted subscription. Keep unstarted slots in the plan.
3. Run the eight machine checks on isolated disposable copies. Independently inspect the patches and tool records against [R01–R03](../../tasks/004-maintenance/README.md). Exercise new regression tests against the starting code and the frozen candidate. Keep uncertain findings unknown. Record any separate operator checks as such. Do not repair a submission.
4. Report confirmed first-pass deliveries out of three planned attempts per condition. Show the machine checks, review decisions, explicit completion claims and interventions separately. Keep all source session logs, account information and credentials private. Publish only redacted evidence and hashes. The sample cannot establish a general effect of instructions.

## 中文摘要

按原计划依次运行基础、增强、增强、基础、基础、增强六个独立会话。两组保留相同的项目指令，增强组额外载入归档用户指令。每次限时 20 分钟，只发一次原始提示，不追加提示、不补跑。隔离环境禁止工具联网，也可能阻止本地测试服务器监听端口。对冻结副本执行八项独立检查，另行复核回归测试、修改范围和操作记录。只有十一项都有通过证据才计入完整交付。记录不全的判断保留为未知，公开材料只含脱敏证据。本题样本不足以推断普遍优劣。
