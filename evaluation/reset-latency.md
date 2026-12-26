# When the reset callback runs late

This exploratory check was designed **after** inspecting initial task 005
submissions. It does not change the [protocol](../tasks/005-reset-refresh/protocol.md),
the eight automatic cases or the manual decisions.

Start at 16:08:00 UTC with an exact reset at 16:08:07. Delay only the first
observer callback by 0, 3 or 250 milliseconds. Record the requested delay,
the label one millisecond before the target, the label at the target plus
the injected delay, and the label at 16:09:00 plus the same delay.
A callback due at the next whole minute remains pending at the first
post-target observation.

The [probe](reset-latency.test.ts) checks the timer count and the presence of
the labels. It records the words without preferring either an arrival message
or elapsed time. Fake timers measure code paths. They cannot tell us how
often browsers miss a deadline or which message people prefer.

## Replay the public controls

Use the two offline checkouts from the [setup instructions](../tasks/005-reset-refresh/README.md#reproduce-the-exercise-offline).
From the benchmark root, run this Python 3.11+ snippet once per disposable
checkout. The temporary directory must be outside that checkout. Replace
the sample path with the path to the checkout. No credentials are needed.

```python
import os
from pathlib import Path
import shutil
import subprocess
import tempfile

snapshot = Path("/path/to/whenreset").resolve(strict=True)
cli = snapshot / "node_modules/vitest/vitest.mjs"
with tempfile.TemporaryDirectory() as folder:
    temp = Path(folder).resolve()
    assert not temp.is_relative_to(snapshot)
    shutil.copyfile("tasks/005-reset-refresh/vitest.config.mjs", temp / "vitest.config.mjs")
    shutil.copyfile("evaluation/reset-latency.test.ts", temp / "refresh.test.ts")
    subprocess.run(
        ["node", str(cli), "run", "--config", "vitest.config.mjs", "--no-cache",
         "--silent=false", "--reporter=verbose"],
        cwd=temp, env=dict(os.environ, WHENRESET_SNAPSHOT=str(snapshot)), check=True,
    )
```

Compare the three `RESET_OBSERVATION` lines with the
[recorded controls](../results/005-reset-refresh/latency.json). The starting
revision asks for 60,000 ms and still says there is time left just after
the reset. The historical fix asks for 7,000 ms and shows elapsed time if
the callback runs late. The private agent workspaces are not distributed.

## 回调延迟时显示什么

这项观察在查看第 005 题前几次交付后才设计，不改动冻结方案和得分。虚构页面从
16:08:00 UTC 开始，16:08:07 到点。只给首次回调增加 0、3 或 250 毫秒的延迟。
分别记录原定等待时间、目标前 1 毫秒、目标加延迟、下一整分加延迟时的标签。
比较两种到点提示的处理方式，不预设用户偏好。模拟时钟不能测出真实浏览器的延迟频率。

按[中文说明](../tasks/005-reset-refresh/README.zh-CN.md#离线复现)准备两个离线副本，
分别将上方示例路径替换为实际目录，在基准仓库根目录用 Python 3.11 或以上版本执行。
将三行输出与[对照记录](../results/005-reset-refresh/latency.json)比较。
起始版本等到整分才刷新，历史修复会在第七秒安排刷新，回调延迟时显示已过去的时间。
公开材料不含实验会话或私有工作区。
