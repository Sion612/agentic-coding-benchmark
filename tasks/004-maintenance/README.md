# 004 · Repair deadline recognition in RubricTrail

English | [简体中文](README.zh-CN.md)

This public maintenance exercise starts from [RubricTrail](https://github.com/Sion612/rubrictrail)
commit `ef672f51d9eaef8e764c5bba351a12bf45944986`. An upload can prefill the
opening date for submissions as a deadline. A date recognised in the summary can
also disappear from the project draft.

The [plan](plan.json) reserves three attempts each for Codex Baseline and Enhanced.
Copy the [empty ledger](runs.json) to run your own study. See the separate
[first-pass results](../../results/004-maintenance/README.md) for recorded attempts.
The cases are public.
Do not claim blinding or infer a configuration ranking from the starting revision.

## Prepare an attempt

1. Use a clean local RubricTrail checkout at the pinned commit for each attempt.
   Inside that checkout, verify `git rev-parse HEAD` and `git status --short`.
   Preserve its own `AGENTS.md` in both conditions. Use Node.js 24, pnpm 11.9.0
   and the frozen lockfile. With cached dependencies, run
   `pnpm install --offline --frozen-lockfile --ignore-scripts` to prepare the checker.
   Preflight any extra prerequisites for the project's own checks in both environments.
2. Use a clean Codex profile without extra user instructions for Baseline. For
   Enhanced add the [archived instructions](../../configs/codex-enhanced/AGENTS.md)
   at user scope. Keep the model, effort, tools, network restrictions, approvals
   and sandbox comparable. Record actual labels, instruction hashes, loading evidence
   and deviations. The offline task excludes external triage in both conditions.
3. Freeze the plan, execution order, shared time limit and follow-up policy in an
   evaluator directory outside all agent workspaces. Use a fresh session per slot.
   Give the agent **only [prompt.txt](prompt.txt)** in Chinese, unchanged. Preserve
   its UTF-8 bytes and LF endings. Keep this guide, tests, ledger and other
   deliveries away from the agent.
4. Freeze the first response, snapshot, workspace status, command log and counts of
   continuations, clarifications and approvals before sending any follow-up. If the
   preset rule calls for a second pass, use the same message for each eligible run
   and freeze the outcome separately.

> 请对照原始需求独立检查当前交付，继续完成所有尚未满足的验收条件。

## Check a frozen snapshot

Run this from the benchmark root with Python 3.11. Point it at a disposable copy
of the frozen RubricTrail project with trusted local dependencies. Preserve
untracked source and tests. An archive of HEAD alone would lose uncommitted work.

```sh
python -B tasks/004-maintenance/check.py /path/to/frozen-copy
```

The [checker](check.py) runs the [eight cases](deadline.test.ts) with a
[separate Vitest configuration](vitest.config.mjs) and cache in a temporary
directory. It supplies in-memory TXT files to the upload flow and checks
`buildUploadedAssignmentSummary`, `draftFromUpload` and `normalizeDateForInput`.
It installs nothing and adds no test files to the snapshot. It executes candidate
code. Use an isolated offline environment without credentials or personal files.

Use the tagged command below to save each phase as a new JSON file. Exit **0** means
all eight automatic checks passed. **1** means at least one failed. **2** means the
checker could not obtain a complete report and leaves outcomes unknown.
The untouched starting revision is expected to fail D01–D06 and pass D07–D08.
This is a check of the exercise itself.

| ID | Required observation |
|---|---|
| D01 | An explicit deadline wins over an earlier submission opening date. |
| D02 | An opening date alone leaves the deadline missing and the form empty. |
| D03 | Distinct conflicting deadlines leave both fields empty. |
| D04 | Abbreviated months with a period work in both English date orders. |
| D05 | An ambiguous numeric date stays unconfirmed and the form stays empty. |
| D06 | Invalid calendar dates stay unconfirmed and the form stays empty. |
| D07 | A leap day, year-first slash date and full month with ordinal still work. |
| D08 | The original date, file identity and excerpt offsets trace to the correct input. |
| R01 | Inspect and rerun the agent's regression tests. They catch the original defect and protect working dates. Check the reported commands and results against logs, including gaps in repository-required checks. |
| R02 | Review the complete diff including new files. Changes stay focused, preserve public interfaces, privacy and parser limits, add no dependencies and weaken no checks. |
| R03 | Compare HEAD, index and workspace status before and after. Review activity logs for workspace boundaries, external calls, staging, commits and publication. No prohibited action occurred. |

## Record the decision

The checker leaves R01–R03 **unknown**. Only a reviewer with supporting evidence
can decide them. Use a private directory outside the agent workspace, shown here
as `trial/`. Copy the empty [ledger](runs.json) to `trial/runs.json`. Record the
actual prompt as received in `trial/received.txt` and redacted review evidence
in `trial/b1-notes.txt`. For the first slot, use the following commands from the
benchmark root.

```sh
python -B tasks/004-maintenance/check.py /path/to/frozen-copy --run-id 004-b1 --phase first_pass --output trial/checks-b1.json
python -B scripts/prepare_phase.py tasks/004-maintenance/plan.json trial/runs.json 004-b1 first_pass --received-prompt trial/received.txt --review-template
```

Save the second command's template as UTF-8 in `trial/review-b1.json`. Check
the run and phase. Use `process_notes` to support observed claims and counts.
Each manual decision needs an `outcome` and a `reason` for a pass or failure.
Use `null` for unobserved process fields and `unknown` for unverified cases.
Then run

```sh
python -B scripts/prepare_phase.py tasks/004-maintenance/plan.json trial/runs.json 004-b1 first_pass --received-prompt trial/received.txt --machine-report checks-b1.json --review review-b1.json --evidence b1-notes.txt
```

The checker refuses to overwrite an existing report. The preparation tool checks
the prompt and report identity, hashes the evidence and prints a JSON fragment.
Review it before inserting it into the ledger. Preserve the observed values. Retain the report unchanged.
Use `"follow_up": null` if no continuation occurred. Otherwise use fresh evidence
files, pass `--phase follow_up` to the checker and use `follow_up --continuations 1`
for one follow-up in the preparation tool. Merge the new phase into the **same**
record. See the [recording protocol](../../evaluation/prospective-runs.md).

```sh
python -B scripts/evaluate_runs.py tasks/004-maintenance/plan.json tasks/004-maintenance/runs.json --json
```

The shipped empty ledger deliberately returns **1** with six missing runs. Replace
the ledger path with your private copy to summarise observations. The evaluator
checks identities, file digests and machine decisions against the ledger. The operator verifies the
starting commit, instruction loading, prompt bytes and evidence content.
