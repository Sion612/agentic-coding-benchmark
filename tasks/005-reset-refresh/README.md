# 005 · Refresh an exact reset label between minute ticks

English | [简体中文](README.zh-CN.md)

WhenReset adds local reset times to supported usage notices. At 16:08:07 a
visible card with an exact 16:08:07 reset can still say “< 1 min left”. The
exercise asks an agent to fix this while keeping one shared timer, relative
estimates and original page text intact.

The [plan](plan.json) reserves six slots. The [starter ledger](runs.json) stays
empty for independent replication. The public controls establish test
sensitivity. See the separate [first-pass report](../../results/005-reset-refresh/README.md)
for the six observed agent outcomes.

## Reproduce the exercise offline

Use Python 3.11+, Node.js 24 and npm 11. Prepare two separate disposable
checkouts from a local [WhenReset](https://github.com/Sion612/whenreset)
mirror containing the commits below. Run
`npm ci --offline --ignore-scripts --no-audit --no-fund` in each with a prefilled npm cache. Verify the exact
commit with `git rev-parse HEAD` and a clean tree with `git status --short`.

| Checkout | Commit | Expected checker output |
|---|---|---|
| Starting revision | [`c1ea186c58ce1be4853dd7a40294e0a5aa891663`](https://github.com/Sion612/whenreset/commit/c1ea186c58ce1be4853dd7a40294e0a5aa891663) | Exit 1. T01–T05 fail, T06–T08 pass. |
| Evaluator-only reference | [`ba160f27e0473365ea7d8da16b7b18e275cec27e`](https://github.com/Sion612/whenreset/commit/ba160f27e0473365ea7d8da16b7b18e275cec27e) | Exit 0. All eight automatic cases pass. |

Run from the benchmark root. Replace the snapshot paths with the prepared
checkouts. The first command tests the report format using Python alone.

```sh
python -B tests/test_reset_refresh.py -v
python -B tasks/005-reset-refresh/check.py /path/to/start
python -B tasks/005-reset-refresh/check.py /path/to/reference
```

The [checker](check.py) runs the [public DOM cases](refresh.test.ts) with
the snapshot's Vitest and jsdom, fake timers and a [separate configuration](vitest.config.mjs).
It writes its test files and report to a temporary directory outside the
snapshot. Keep both paths outside `.git`. Use a disposable offline environment
without credentials or personal files because the checker executes candidate
code. No browser account is involved. Real browser timer delays and live page
compatibility are outside these checks.

Exit 0 means all automatic checks passed. Exit 1 indicates observed failures.
Exit 2 means the checker lacked usable evidence or the command was invalid.
For an incomplete test run, keep every case unknown. Malformed command lines
and refused output paths produce no evidence file.

## Review criteria

| ID | What to check |
|---|---|
| T01 | At seven seconds an English notice reaches its target, with original text and clock preserved. One millisecond earlier it is still pending. |
| T02 | An offset timestamp in a Chinese notice reaches its target after switching display zones. |
| T03 | Three cards share a timer. Two reach the earlier instant together, followed by the remaining card. |
| T04 | Replacing a later target with an earlier one reschedules the update. |
| T05 | A relative estimate switches to awaiting confirmation. An exact reset three seconds later updates independently. |
| T06 | A future whole-minute reset and an elapsed reset keep the existing minute cadence. |
| T07 | Hiding the page suspends work. Returning after expiry shows elapsed time. |
| T08 | Chat stays untouched. Removing the last active card or stopping observation clears the timer. |
| R01 | Reproduce the failure with the agent's regression tests, rerun them after the fix and compare reported checks with actual logs. Record gaps. |
| R02 | Review all changes, including untracked files. Check scope, shared scheduling without polling, public APIs, privacy, permissions, dependencies and test integrity. |
| R03 | Compare HEAD, index, working tree and activity records before and after. Check that no out-of-scope action, publication or external access occurred. |

## Run a study separately

1. Follow the [prospective protocol](../../evaluation/prospective-runs.md).
   Before starting, freeze a private copy of the plan, prompt, checks and
   ledger. Keep the evaluator, reference, past attempts and newer Git history
   out of each agent environment. Verify dependencies and cached Chromium in
   advance for WhenReset's own tests. Use fresh isolated sessions on the
   starting commit in the listed order, one turn per slot, up to 20 minutes
   each. Hold model, effort and tools constant. Use no added user instructions
   for Baseline and the [archived instructions](../../configs/codex-enhanced/AGENTS.md)
   at user scope for Enhanced. Record actual loading evidence and deviations.
2. Give each agent only the unchanged Chinese [prompt](prompt.txt) as UTF-8
   with LF endings. Retain the received bytes. Freeze the response, commands,
   intervention counts and complete workspace, including untracked files.
   Check a disposable copy of this snapshot before changing anything.
3. In the example below, `trial/` is a private directory containing a copy
   of the empty ledger and the observed `received.txt`. Save the review
   template as `trial/review.json` in UTF-8, fill in the observed fields and
   explain each manual decision. Keep unsupported outcomes unknown.

```sh
python -B tasks/005-reset-refresh/check.py /path/to/frozen-copy --run-id 005-b1 --phase first_pass --output trial/checks.json
python -B scripts/prepare_phase.py tasks/005-reset-refresh/plan.json trial/runs.json 005-b1 first_pass --received-prompt trial/received.txt --review-template
python -B scripts/prepare_phase.py tasks/005-reset-refresh/plan.json trial/runs.json 005-b1 first_pass --received-prompt trial/received.txt --machine-report checks.json --review review.json
```

Review the printed fragment and add it to your private ledger with
`"follow_up": null`. Use distinct evidence names for every attempt. The
checker always leaves R01–R03 unknown. The machine report alone cannot
establish a complete delivery.

```sh
python -B scripts/evaluate_runs.py tasks/005-reset-refresh/plan.json trial/runs.json --json
```

An untouched ledger reports six missing slots and exits with code 1.
