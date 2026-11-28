# Results

当前已收录三轮提交成品审查；各轮结论见根目录 README 和相应结果目录。未来新实验复制 `run-template.json` 后填写实际值，不以 null 推断失败或成功。

`acceptance` 中每项示例（仅说明格式）：`"F01": {"status": "unknown", "evidence": [], "notes": "尚未测试"}`。
`agent_verified_case_ids` 仅记录有可追溯 Agent 验证证据的用例。若进行了标准续轮，将 `first_pass` 的结构复制到 `follow_up`，单独填入累计催促次数及续轮结果；两轮分别保留时间与证据。

将截图、脱敏的运行日志摘录和各阶段源代码放在相应 run 目录。不要将本地持久化数据库、浏览器用户数据或密钥提交至仓库。正式结果应注明真实配置及不可控差异。
