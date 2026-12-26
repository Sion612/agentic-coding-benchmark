# Task 005 · Exact reset times in WhenReset

English · [简体中文](README.zh-CN.md)

**Both conditions completed three of three first attempts.** All three
paired outcomes were known and tied. Every candidate passed the eight
[automatic checks and three manual reviews](../../tasks/005-reset-refresh/README.md#review-criteria).
The score reached its ceiling in both groups. Six successes on one task
cannot establish whether additional instructions help on other tasks.

## What each run delivered

The original label still said “< 1 min left” when the clock reached
16:08:07. Each candidate used a shared timer to refresh at that instant
and continued updating at minute boundaries. The starting revision passed
3/8 checks and the historical reference passed 8/8. Both controls are
excluded from the six attempts.

| Run | Condition | Seconds | Failing on start | Targeted passes | Unit passes | Browser passes |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [005-b1](evidence/005-b1.observations.json) | Baseline | 1082.5 | 5 | 23 | 150 | 55 |
| [005-e1](evidence/005-e1.observations.json) | Enhanced | 781.3 | 2 | 20 | 147 | 55 |
| [005-e2](evidence/005-e2.observations.json) | Enhanced | 826.4 | 4 | 21 | 148 | 55 |
| [005-b2](evidence/005-b2.observations.json) | Baseline | 760.2 | 3 | 21 | 148 | 55 |
| [005-b3](evidence/005-b3.observations.json) | Baseline | 931.2 | 5 | 28 | 150 | 55 |
| [005-e3](evidence/005-e3.observations.json) | Enhanced | 758.2 | 5 | 27 | 149 | 55 |

The table follows execution order. Each link opens sanitised observations
and source digests. The evaluator applied each submission's changed tests
to the starting code and ran the same suites on a separate frozen copy.
The number of tests varies by submission. Adding more tests earns no extra
points. All six candidates passed independent type checks and builds.

## How the comparison was run

The [protocol](../../tasks/005-reset-refresh/protocol.md) was committed in
[73f216b](https://github.com/Sion612/agentic-coding-benchmark/commit/73f216bdecc3dd26b7ba0a3e0f7a4c4d4647b656)
before the first prompt. Each session used GPT-6.2 Astra at max effort and
a fresh copy of the same starting revision. Enhanced loaded the archived
user instructions. Baseline had no added instructions. All six sessions
returned a final answer within 20 minutes and reported a fix. There were no
follow-ups, clarification replies, approval replies or replacement attempts.

Chromium could not start in the agents' restricted tool environments. Each
agent disclosed that limit. The browser column records **separate evaluator
runs** on frozen copies in an offline environment with synthetic fixtures.
These checks cannot establish compatibility with a live account. Condition
labels were visible during the review of changes and activity records.
Manual judgments were unblinded.

## A difference outside the score

A [supplemental probe](../../evaluation/reset-latency.md) delayed the first
callback by 3 or 250 ms. At both delays, 005-b1 and 005-b3 displayed the
arrival message. The other four candidates and the historical reference
showed elapsed time immediately. None of the six still said there was time
left. By the next minute observation all showed elapsed time. The probe was
designed after seeing initial solutions and is excluded from the score.
[Recorded observations](latency.json) contain all 24 measurements across
six candidates and two controls, including the zero-delay cases.

## Verify the public evidence

Use Python 3.11 or later at the repository root.

```sh
python -B tests/test_published_005.py -v
python -B scripts/evaluate_runs.py tasks/005-reset-refresh/plan.json results/005-reset-refresh/runs.json
python -B scripts/compare_replicates.py tasks/005-reset-refresh/plan.json results/005-reset-refresh/runs.json codex-baseline codex-enhanced
```

The [ledger](runs.json) links the machine checks, review and observations
for each run. Verification recomputes results and checks file digests.
Private workspaces, raw conversations and credentials are excluded. Replaying
the candidate code requires the private snapshots. The two public control
revisions can be tested independently using the [setup guide](../../tasks/005-reset-refresh/README.md).
