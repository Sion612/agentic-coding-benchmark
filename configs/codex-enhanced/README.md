# Codex enhanced configuration — as used

The experiment operator confirmed that the **same full global AGENTS.md** was used for the Codex enhanced condition in both rounds 01 and 02. The shorter Chinese-only instructions previously archived here were a proposed configuration, not the complete configuration used in those runs.

| File | Status |
|---|---|
| [AGENTS.md](AGENTS.md) | Original-language reconstruction: English general engineering and GitHub PR rules; Chinese Gemini Decision rules. |
| [AGENTS.zh-CN.md](AGENTS.zh-CN.md) | Chinese reference version of all sections, reconstructed from the supplied parallel text. |
| [AGENTS.bilingual.md](AGENTS.bilingual.md) | The supplied bilingual instruction content, preserving its tables, wording, order and references. Local download paths and the introductory machine-specific note are omitted. |
| [AGENTS.planned.zh-CN.md](AGENTS.planned.zh-CN.md) | Earlier proposed configuration, preserved verbatim for historical traceability. Not the complete instructions used for the enhanced condition. |

## Provenance

The operator supplied a Chinese–English parallel transcription of the local global instructions and confirmed that it represented the configuration used in both experiments. The transcription identifies the first seven engineering sections and the GitHub PR rules as English originals, and the Gemini Decision rules as Chinese originals. The reconstruction preserves the wording of all 86 paired body rows, 19 headings and 3 reference links (108 content units). Markdown heading and list formatting have been reconstructed from the bilingual tables.

The underlying local file was not directly acquired by this benchmark archive. Neither its original byte sequence nor its claimed local SHA-256 has been independently verified here. The reconstruction is **not** represented as a byte-identical snapshot. Runtime loading of this text was not independently verified.

## Additional experimental variable: Gemini Decision MCP

The complete configuration instructs Codex to normally invoke `triage_coding_task` once before planning a new software engineering task, when the `gemini-decision` MCP is available and the stated privacy, authorisation and cost constraints permit it. It also describes how to apply the advisory classification, skip unavailable calls and avoid repeated or paid fallback calls.

This is a potential additional intervention beyond the text of the engineering instructions. If the enhanced runs invoked Gemini Decision and the baseline runs did not, the comparison would include tool-assisted task triage as well as instruction differences. The experiment does not have complete generation transcripts, tool-call traces, or verified runtime MCP availability for either condition. **Invocation is unknown**, not confirmed absent or present. No causal effect can therefore be isolated to the prompt or to Gemini Decision.

The full configuration also contains repository-specific GitHub PR publication and approval rules. The benchmark development tasks did not require publishing pull requests. The inclusion of such rules does not establish that they were exercised.

The Gemini Decision quota and price information is preserved as historical instruction content dated **2026-11-13**; it is not independently reverified or presented as current product pricing.

For a strictly instruction-only follow-up, fix the tool environment and disable external triage consistently in both conditions, or test triage as a separate factor. Retain actual configuration snapshots and invocation logs.

## 中文说明

实验操作者已确认，前两轮 Codex 增强组都使用完整全局指令，而不是之前归档的精简拟定版。此处按提供的中英对照稿还原混合语言正文，未取得本机原始文件字节，不能声称 SHA-256 或原始排版一致。Gemini Decision 的默认分类策略属于潜在额外变量；是否实际调用、基准组是否拥有相同 MCP 能力均未知。现有测试结果不改动，也不因此补造调用记录。历史价格与配额仅保留原文，不作为当前事实重新核验。

归档用途：复现实验和解释配置差异，不表示建议所有读者直接启用外部工具或接受其中的许可声明。
