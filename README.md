# Agentic Coding Benchmark

**Personal exploratory evaluation of coding-agent enhancements** — Codex AGENTS.md vs. baseline; Antigravity Gemini DemoLab vs. baseline.

三轮真实工程交付的个人探索性横评，共十份成品。此版本先发布评测结果与任务、配置说明；完整项目源码、素材和原始评测证据待归档。并非官方跑分或统计显著性研究。

## 当前结果

| 任务 | 提示词 | Codex AGENTS.md | Antigravity DemoLab |
|---|---|---|---|
| [01 · Agent Benchmark Studio](results/001-agent-benchmark-studio/README.md) | 详细需求 | 两组均 15/15 功能项；未观察到明显增益 | 两组均 14/15；增强组视觉略有改善，未显示明确功能增益 |
| [02 · 个人投资组合](results/002-portfolio/README.md) | 一句话 | 两份基础账本表现接近 | 扩展分析各有错误；增强组拦截超卖但收益指标仍有缺陷 |
| [03 · 高端腕表官网](results/003-watch-brand/README.md) | 一句话 | 未测 | 未调用的 Maison 在整体品牌视觉上更受审查者偏好；调用组有可读性和移动端局部优势 |

**结论：三个探索性案例没有观察到稳定、明显的增强收益。** 这不证明两种增强手段普遍无效，更不能证明 DemoLab 导致退步。一次/组、未独立核实生成配置、缺少完整过程日志及不同的实现范围，均限制因果判断。提前结束倾向和人工接力次数未测得。

Gemini 团队在 [DemoLab README](https://github.com/google-gemini/demolab) 报告使用前端 Skill 的设计偏好胜率为 67%（对无 Skill）和 75%（对流行第三方 Skill）。这些是偏好比例，不是质量提升幅度，也不是综合工程能力。本项目的方法不等价于团队内部评测。

## 内容

- [统一任务文本](tasks/)：三轮任务。
- [Codex 增强规则](configs/codex-enhanced/AGENTS.md)。
- [Antigravity 增强配置](configs/antigravity-enhanced/README.md)。
- [提交映射](results/submissions.json)：十份成品的原始 ZIP 名称、SHA-256、组别及证据 ID。第二轮以用户最终更正为准。
- [结果目录](results/)：各轮报告。原始源码、二进制素材和前两轮证据包尚未随本次文档提交上传；第三轮原始浏览器日志当前不可访问。

所有测试数据均为演示或审查用数据。不要将作品直接作为金融决策工具或真实品牌服务部署。已确认的缺陷作为实验结果保留。本项目不代表 OpenAI、Google 或其他厂商。没有新增统一许可证，也没有发布 GitHub Pages。
