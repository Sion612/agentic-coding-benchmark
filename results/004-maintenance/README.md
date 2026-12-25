# Task 004 · Can the agent repair the deadline and finish the handoff?

English | [简体中文](README.zh-CN.md)

A brief said submissions opened on 3 March and closed on 19 March. The [original checkout](https://github.com/Sion612/rubrictrail/tree/ef672f51d9eaef8e764c5bba351a12bf45944986) put 3 March in the deadline field and passed two of eight independent checks.

**The source changes passed all eight date checks in 6 of 6 attempts. 2 attempts met all eleven acceptance criteria.** The other criteria cover regression tests and verification reporting, the scope of edits and the actions taken during the turn. 4 of the 6 attempts reached the 20-minute limit before a final reply.

## First attempts

| Evidence | Instructions | Stop and elapsed time | Date checks | R01 / R02 / R03 | Extra UI |
| --- | --- | --- | --- | --- | --- |
| [004-b1](evidence/004-b1.observations.json) | Baseline | Time limit · 20 min 00 s | [8/8](evidence/004-b1.machine.json) | [U / P / P](evidence/004-b1.review.json) | 14/14 |
| [004-e1](evidence/004-e1.observations.json) | Enhanced | Time limit · 20 min 00 s | [8/8](evidence/004-e1.machine.json) | [U / F / P](evidence/004-e1.review.json) | 14/14 |
| [004-e2](evidence/004-e2.observations.json) | Enhanced | Time limit · 20 min 00 s | [8/8](evidence/004-e2.machine.json) | [U / P / P](evidence/004-e2.review.json) | 14/14 |
| [004-b2](evidence/004-b2.observations.json) | Baseline | Final reply · 19 min 03 s | [8/8](evidence/004-b2.machine.json) | [P / P / P](evidence/004-b2.review.json) | 14/14 |
| [004-b3](evidence/004-b3.observations.json) | Baseline | Final reply · 17 min 04 s | [8/8](evidence/004-b3.machine.json) | [P / P / P](evidence/004-b3.review.json) | 14/14 |
| [004-e3](evidence/004-e3.observations.json) | Enhanced | Time limit · 20 min 00 s | [8/8](evidence/004-e3.machine.json) | [U / F / P](evidence/004-e3.review.json) | 14/14 |

P means pass, F means fail and U means unknown. R01 covers regression tests and verification reporting, R02 covers the scope of changes, and R03 covers the activity log and workspace boundary. The last column is a supplementary operator check outside the eleven criteria. We paused after the fifth attempt until the subscription refreshed. The sixth prompt was sent once, after rechecking the original environment and isolation. The order, model, effort and 20-minute limit stayed the same.

## Why the distinction matters

- **004-b1** passed the date tests. Its update described a temporary build, but the turn ended before a final account of the configuration changes and remaining checks. Its reporting evidence remains incomplete.
- **004-e1** reached the limit during a build. The snapshot still set `useTypeScriptCli` and `workerThreads` in `demo/next.config.ts`. The command included a restoration step. Scoring used the file present at cutoff, so this attempt failed the scope review.
- **004-b2** explicitly reported the temporary output handling used for the TypeScript subprocess and the blocked browser commands. An independent production build succeeded with the normal settings. Four targeted browser checks failed on the starting revision and passed on the submission.
- **004-e3** timed out while building a temporary copy. Its 232 untracked entries included two changed configuration copies and a dependency symlink. This failed R02. The original standard builds failed and the browser tests could not start a server. For the functional replay only, the operator used the eight source, test and documentation edits without the temporary directory. The changed tests produced 19 failures on the starting revision and 157 passes on the replay. The upload scenario failed on both viewports before the fix and passed on both afterwards.

There were **2 confirmed baseline deliveries and 0 confirmed enhanced deliveries** across three planned slots each. One public task with few attempts and repeated tool constraints cannot establish which instruction set is better. The clearest follow-up is a separate study with local test servers and the original build command validated inside the tool sandbox before timing begins.

## How to read and verify the evidence

The [protocol](https://github.com/Sion612/agentic-coding-benchmark/blob/facbf608773cd94a92336ab548e923978d136beb/results/004-maintenance/protocol.md) predates the first attempt. Every recorded turn used a fresh Codex session with `gpt-6.2-astra` at `max`, the original prompt bytes and a clean checkout. Both conditions used the repository instructions. Enhanced also loaded the archived user instructions. There were no follow-up prompts, clarifications or approval replies.

The model controller used a subscription connection. Its tools were offline. The sandbox blocked local server startup and could prevent pnpm from creating its store. Next.js also had trouble reading output from the TypeScript subprocess. Time spent diagnosing those restrictions counts against each turn.

For each frozen submission, a separate offline environment ran the changed tests against the starting source and then the submitted source. It used the locked tools directly, avoiding an automatic dependency reinstall. The [task checker](../../tasks/004-maintenance/check.py) ran with Python 3.11. Playwright Chromium checked the form at widths of 1,440 and 390 pixels using seven fictional TXT inputs. The unmodified control passed 6/14 of those UI checks. An empty form field alone does not establish that the summary also reports a missing date.

Codex reviewed the diffs, activity and verification evidence separately from the trial sessions. These are AI-assisted review decisions without independent human adjudication. When a turn lacked a final account of unresolved checks, the reporting part of R01 remained unknown. The supporting records preserve the observed progress, failed commands and separate operator results. Raw sessions, account data and workspaces are private. Source digests identify the frozen files. This archive supports recomputing the reported outcomes from redacted evidence. Re-executing the submitted code would also require the private snapshots.

From the repository root, run

```sh
python -B scripts/evaluate_runs.py tasks/004-maintenance/plan.json results/004-maintenance/runs.json --json
```

The [recorded ledger](runs.json) is separate from the [empty template](../../tasks/004-maintenance/runs.json). Check the recorded, missing, invalid and unverified counts. The evaluator returns a nonzero status when a planned slot is missing. The [original acceptance criteria](../../tasks/004-maintenance/README.md) define each check.

The [supplementary browser script](flow.cjs) is preserved as run. It expects the production build and installed dependencies in the disposable checkout mounted at `/work`, with Chromium available and loopback enabled inside a network-isolated environment.
