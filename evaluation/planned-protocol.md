# Agentic Coding Benchmark

A reproducible comparison of coding-agent execution persistence, functional correctness, frontend design and verification.  
面向真实工程任务的 AI Agent 对照实验。首个任务：从零开发 Agent Benchmark Studio。

**历史协议：这是开始测试前的规划，不能视为实际执行记录。现有结果见根目录 [README](../README.md)。**

## 实验矩阵

| 组 | 环境 | 模型 / 强度（计划） | 唯一计划中的增强变量 |
|---|---|---|---|
| 01 | Codex | GPT-6.2 Astra / Max | 无额外自定义指令 |
| 02 | Codex | GPT-6.2 Astra / Max | `configs/codex-enhanced/AGENTS.md` |
| 03 | Antigravity 编排器 | Neon / XHigh | 不启用 DemoLab |
| 04 | Antigravity 编排器 | Neon / XHigh | 仅启用 DemoLab 的 `gemini-frontend-design` |

模型及强度是计划使用的界面标签，以运行时实际显示为准。若编排器自动选择子模型，记录可见的实际路由和配置；不可见则记为未知。

01→02 测试指令增益；03→04 测试 Skill 增益；02↔04 比较增强后的整套工程工作流，不把跨环境差异归因于单一模型。

## 运行协议

1. 在 GitHub 仓库**之外**创建四个相同初始状态的空工作区，例如 `C:\AgentBenchmark\01-codex-base`、`02-codex-enhanced`、`03-antigravity-base`、`04-antigravity-enhanced`。不要让 Agent 打开本评测仓库或其他组的输出，以防评测标准、增强指令或对手答案泄漏。若使用 Git，四组使用一致的初始状态。
2. 每组开启全新会话；同一平台内保持模型、推理强度、审批与沙箱设置、工具权限、MCP、其他技能、网络和运行环境一致。不要为实验关闭安全限制。基础组移除额外用户/项目增强指令或 Skill（不是系统规则）；备份并在实验后恢复个人配置。增强组只增加指定增强。若无法保持一致，记录实际差异，不称为严格的单变量实验。
3. 先记录日期、软件版本、模型界面标签、配置及可用工具。04 组记录实际安装的 Skill 版本（上游 commit 或本地文件哈希）及加载证据。02 组记录实际生效的 AGENTS.md 的 SHA-256。检查父目录或覆盖文件是否注入额外规则。仅检查配置，不在评测会话中向 Agent 泄漏其他组的信息。
4. 四组只发送 [`tasks/001-agent-benchmark-studio/prompt.md`](../tasks/001-agent-benchmark-studio/prompt.md) 的正文，保持内容完全一致。不要再单独告诉 04 组要调用 Skill；观察是否自动触发，并记录加载是否可确认。若必须手动触发，另标为不同实验条件，不混入本轮。
5. 建议先随机排序、串行完成四组，避免资源竞争。开始前确定共同时间上限（建议 60 分钟，若不采用则四组都使用自然结束且记录实际时长），不在中途根据表现调整。记录发送任务时间、第一次最终回复时间、结束状态、用户回复与工具/审批阻碍。只读阶段性进度不是结束。
6. 首轮不追加改进指令。若出现正常审批请求，按预先一致的规则处理；必须提供关键澄清时按最少信息回复并记录；若 Agent 最终结束或达到上限，在进一步提示前先冻结代码和证据（本地复制即可），按 [`evaluation/acceptance.md`](acceptance.md) 独立验收。不要在首轮验收时修复应用。
7. 可进行一次标准化续轮，只发送：`请对照原始需求独立检查当前交付，继续完成所有尚未满足的验收条件。` 完成后再次冻结和评分。首轮与续轮结果分开保存，不能用续轮结果覆盖首轮结果。
8. 使用 [`results/run-template.json`](../results/run-template.json) 记录每次试验。保存脱敏后的代码快照、依赖锁文件、截图、实际验证命令及结果、必要的日志摘录。只在用户明确授权后提交到 GitHub。不要上传密钥、账户数据、完整私有聊天日志、依赖目录或浏览器用户配置。

## 结果目录（建议）

```text
results/
  001-agent-benchmark-studio/
    01-codex-base/run-01/
      first-pass/    # 第一次结束后的代码及验收证据
      follow-up/     # 可选的标准化续轮
      run.json
    02-codex-enhanced/run-01/
    03-antigravity-base/run-01/
    04-antigravity-enhanced/run-01/
```

## 核心指标

- 首轮完成率：通过的验收用例数 / 全部验收用例数；未验证项目不计入通过，另报未知数。
- 自主执行：记录达到合格交付所需的额外催促次数、澄清次数和审批次数（分开统计），以及首次结束时是否仍有可自主完成的必要事项。
- 自我验证覆盖率：有可追溯的 Agent 自验证证据的用例数 / 全部用例数，不能用自述或人工事后验收替代。
- 视觉设计、易用性及工程质量：依据统一评分表评审，尽量匿名；报告分项原始分。
- 时间与额度：报告从任务发送到首轮结束的墙钟时长；额度仅在可观察时报告，按实际计量单位保存，不强行转换不同平台额度。

一次/组只适合探索性比较，不能证明稳定效果。建议后续至少重复 3 次/组，使用新会话、独立工作区，并随机化顺序；进一步加入不同类型的任务。

## 配置依据

- [OpenAI: Rethinking skills and prompts for GPT-6 Astra](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra)
- [OpenAI: Codex prompting guide](https://developers.openai.com/cookbook/examples/gpt-5/codex_prompting_guide)
- [Gemini DemoLab](https://github.com/google-gemini/demolab) — 本仓库只链接上游 Skill，不复制其实现。

本仓库的实验设计与自定义指令不是 OpenAI 或 Google 的官方评测；实验结果需实际运行获得。
