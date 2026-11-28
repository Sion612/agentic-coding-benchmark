# Antigravity enhanced condition (04)

唯一增强：Google Gemini DemoLab 的 `gemini-frontend-design`。不同时增加额外全局提示词，不启用 `deep-research` 或其他新增技能。

上游：https://github.com/google-gemini/demolab/tree/main/skills/gemini-frontend-design

上游 README 给出的单技能安装方式：

```powershell
npx skills add google-gemini/demolab --skill gemini-frontend-design
```

按安装工具实际界面选择 Antigravity。若已通过整套插件安装，实验时检查是否能仅启用前端设计 Skill；不能隔离则记录为整套插件条件，不冒充单 Skill 条件。

03 组确保该 Skill 在全局、工作区或插件中都未启用；04 组确认它可用。其它配置保持一致。建议用同一上游版本进行全部重复实验，记录已安装文件的哈希或 commit 以及实际加载证据。不要在 04 组的任务正文另外添加调用 Skill 的指令。若手动调用，则标记为另一个条件。

技能安装文档已核实，尚未在本地实验机器安装或确认自动加载。`npx` 可能下载并执行第三方 CLI，请审查来源，按自己的授权与环境设置运行。
