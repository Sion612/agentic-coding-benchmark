# Round 2 — Local portfolio management

一句话任务。用户随后明确纠正了应用名与实验组之间的对应关系。本页和 `../submissions.json` 是权威映射。原证据包为审查时的历史快照，其旧报告中的配置归属错误，不应按其旧组别进行推断。实验操作者已确认本轮和第一轮的 Codex 增强组均使用同一份[完整 AGENTS.md 配置](../../configs/codex-enhanced/README.md)。

| 用户最终组号 | 应用 | 正确配置 | 原始证据 ID | 自带测试复跑 |
|---|---|---|---|---:|
| 1 | 衡策 Meridian | Antigravity + DemoLab | 3 | 10/10 |
| 2 | Folio 本地投资组合 | Codex 无 AGENTS.md | 4 | 9/9 |
| 3 | Folio 个人投资组合 | Codex 有 AGENTS.md | 1 | 9/9 |
| 4 | FolioDesk | Antigravity 无 DemoLab | 2 | 8/8 |

四份正常买卖、编辑删除、备份恢复与持久化检查通过。统一单币种账本：入金 10000，买入 10 股×100（费用 10），报价 120，卖出 4 股（费用 5），分红 30，最终现金 9495、6 股市值 720、净值 10215、收益 215。

## 实测差异

- **Codex 基线 / Folio 本地（证据 4）**：多个独立 USD 组合；拦截超卖及现金不足；存储失败保留输入并可重试。
- **Codex 增强 / Folio 个人（证据 1）**：固定示例及个人账本，单账本支持 USD/CNY/HKD；上述边界检查同样通过。未观察到明确全面增益。
- **Antigravity 基线 / FolioDesk（证据 2）**：6 股时卖出 10 股被接受，净值从 10215 虚增到 10695；仅出金 5000 被误算为 −50% 投资回撤。
- **Antigravity + DemoLab / 衡策（证据 3）**：拦截超卖；仅隐藏比较基准却改变组合本身的 TWR（2.15%→2.25%）、回撤、夏普、波动率；入金 1000、提款 100、费用 10 后净值 890，但总收益仍显示 0。总构建脚本使用 Windows 专属 npm.cmd，Linux 环境下分别运行前后端子构建成功。

Antigravity 两份主动扩展高级分析，缺陷与选定范围有关，不能简单等价为智力差距。DemoLab 不是金融计算 Skill，不能把超卖校验改善归因于它。

证据：[历史原始评测包](evidence/portfolio-benchmark-evidence.zip)。在其中按**原证据 ID**定位脚本、日志和 JSON；旧 `portfolio-benchmark-review.md` 中的增强标签已经被本页更正。未重新执行测试。本次无过程日志，无法判断早停、人工干预或真实配置加载。完整指令还包含 Gemini Decision MCP 的条件性默认调用策略；实际调用及基准组工具可用性未知，故不能将增强条件解释为纯指令文本的独立效应。
