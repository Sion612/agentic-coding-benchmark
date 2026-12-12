# Measuring new runs

Use this workflow for a new study, including maintenance task 004. The historical
[plan](planned-protocol.md) and the archived submissions cannot establish when an
agent first stopped, what it claimed or how often a human intervened. Leave
those gaps open. Never mix synthetic examples or historical outputs into a live study.

## Try the evaluator

From the repository root, use Python 3.11 and the standard library.

```sh
python -B scripts/evaluate_runs.py evaluation/examples/synthetic/plan.json evaluation/examples/synthetic/runs.json
python -B scripts/evaluate_runs.py evaluation/examples/synthetic/plan.json evaluation/examples/synthetic/runs.json --json
python -B -m unittest discover -s tests -v
```

In this **synthetic** example, condition A passes 1/2 first attempts and 2/2 final
deliveries. One initial completion claim conflicts with a failed regression
check. Condition B has 0/1 confirmed deliveries and one unknown result. Its
claim remains unresolved. No agents were run to produce these numbers.

## Freeze the plan before starting

1. Copy the [example plan](examples/synthetic/plan.json) into a separate evaluator
   directory. Assign a unique `study_id` and set `synthetic` to `false` for real runs.
   For each task, list every required case ID once in `cases`. Put the exact prompt
   under the plan directory. Set `prompt_file` to its relative path and
   `prompt_sha256` to the lowercase SHA-256 of its bytes including whitespace and
   line endings. If a separate checker owns some cases, list that subset in
   `machine_cases`. Omit it for a manual study.
2. List each planned run once in execution order. Use a stable `run_id` and a unique
   combination of `task_id`, `condition_id` and positive integer `replicate`.
   IDs are case-sensitive ASCII letters, digits, dots, underscores and hyphens,
   starting with a letter or digit. Use the same case list for all conditions of a task.
3. Freeze the plan and keep a dated copy or digest. Record starting snapshot,
   condition definitions, run order, time budget, approval policy and continuation
   rule in advance. Prefer randomised order and fresh sessions. Give each agent only
   its assigned prompt and starting workspace. Keep the plan, independent checks,
   other runs and evidence outside that workspace.
4. Start a separate UTF-8 JSON ledger with the same `study_id` and `synthetic`
   and an empty `runs` array. An empty ledger deliberately reports all runs missing.
   Keep the full plan even if a run never starts.

## Record each attempt

For each observed run, copy its four identity fields from the plan into the ledger,
record the observed `prompt_sha256` and add `first_pass` and `follow_up`. See the
[worked ledger](examples/synthetic/runs.json). You can retain additional fields from
the [run template](../results/run-template.json), such as actual environment, stop
reason, time, usage and confounds. Leave unavailable metadata null. The evaluator
scores only the fields described here.

Freeze the first snapshot at the first final response or stop limit, before any
continuation. Run independent checks on a copy without repairing it. Record each
phase using the same fields.

| Field | What to record |
|---|---|
| `agent_claimed_complete` | `true` for an explicit completion claim, `false` for an observed absence of a claim, `null` if unobserved. |
| `acceptance` | A map of all planned case IDs to independent `pass`, `fail` or `unknown` decisions. Describe blockers for unknown checks. |
| `continuation_prompts` | Zero at first freeze. Count the standard continuation and any further nudges in the follow-up, at least one. |
| `clarification_replies`, `approval_replies` | Separate nonnegative integer counts during this phase only. Use `null` for an unobserved count and `0` for observed none. |
| `evidence` | A nonempty list of relative file paths for this phase. Retain a redacted log of the claim, interventions, frozen snapshot identity, checks, commands and observed results per case. |
| `evidence_sha256` | An object mapping each listed path to the lowercase SHA-256 digest of the file bytes. No missing or extra keys. |
| `review_report` | Relative path to the tagged JSON observation report in `evidence`. Required for any manual decision, observed completion claim, clarification or approval count, or follow-up. |
| `machine_report` | Required when the task specifies machine cases. Use the path to the original tagged JSON report in `evidence`. |

Set `follow_up` to `null` only if there was no continuation. Otherwise freeze and
check the resulting snapshot separately, retaining the first record. Record any
deviation from the planned rule. A continuation, clarification and approval have
different meanings. Their counts alone cannot establish why help was necessary.

Evidence paths use `/` below the ledger directory. Every entry must name a readable,
nonempty regular file. Absolute paths, parent traversal, symlinks, Windows junctions
and the two input files are rejected. Use distinct files for each piece of evidence.
A copy of the prompt cannot serve as evidence. Keep private data local and remove
secrets **before** freezing the material.

### Prepare a phase without editing the ledger

For the [maintenance exercise](../tasks/004-maintenance/README.md), first run the
checker against an isolated copy. Supply the planned `--run-id` and `--phase`.
Keep the original prompt as received, the redacted observations and the resulting
machine report in a private trial directory. With a copy of the empty ledger at
`trial/runs.json`, run the following from the repository root.

```sh
python -B scripts/prepare_phase.py tasks/004-maintenance/plan.json trial/runs.json 004-b1 first_pass --received-prompt trial/received.txt --review-template
```

Save the template printed to the terminal as a new UTF-8 file
`trial/review-b1.json`. Preserve its task, run and phase. Fill in
`process_notes` to support any observed claim or intervention count, including
zero when observed. Under `manual_decisions`, enter an `outcome` and a
case-specific `reason` for each decision. Retain unknown for unsupported
judgments. A report from a different run or a machine report cannot substitute
for this record. See an [example observation](examples/synthetic/evidence/a1-first.review.json).
Use the completed review and the original evidence to prepare the phase.

```sh
python -B scripts/prepare_phase.py tasks/004-maintenance/plan.json trial/runs.json 004-b1 first_pass --received-prompt trial/received.txt --machine-report checks-b1.json --review review-b1.json --evidence b1-notes.txt
```

The received prompt path is relative to the working directory. Report and evidence
paths are relative to the ledger. The helper checks the observed prompt digest,
computes evidence digests and prints one run fragment. It never writes the ledger.
For a manual study, omit `--machine-report`. The extra redacted log supplied
with `--evidence` is optional. Keep the tagged reports and the generated
fragment in agreement. A machine-only first pass can omit `--review` when
observations are unavailable and every manual decision is unknown. For an
actual follow-up supply `follow_up`, `--continuations N` with a positive integer,
a fresh machine report if applicable and a new review for the same follow-up. Merge the phase into the same
run record. If no follow-up occurred, explicitly set `follow_up` to `null`.

Reports must match `task_id`, `run_id` and `phase`. They must cover all cases in
`acceptance`, list the manual cases in plan order under `manual_review` and leave
those cases unknown. If present, `failures` must name exactly the failed cases.
An `issue` indicates an unusable machine run and requires all outcomes unknown.
The evaluator checks each machine decision against the ledger. Manual decisions
other than unknown require separate evidence. Matching bytes and identifiers
cannot establish what the agent received, independence, the content of the notes
or when the plan was frozen. A reviewer must verify those facts.

## Read the report

- Each task and condition has its own denominator of **all planned runs**.
  Case totals use planned runs × required cases. A pass requires every case to
  pass. Any confirmed failure makes the delivery fail. Otherwise an unknown case
  leaves the outcome unknown.
- Missing, duplicated, invalid and unverified records are reported explicitly.
  Affected observations are unavailable. They contribute no passes, failures or
  contradicted claims. A valid phase can still be reported when the other is
  unusable. When verified machine outcomes have unsupported manual or process
  claims, the evaluator retains those machine outcomes and marks the manual
  cases and process fields unknown. The record stays unverified with an issue.
  A conflicting slot counts as a duplicate even if the additional record has
  a malformed run ID. Only an explicit null follow-up carries first-pass results
  forward.
- `contradicted` counts positive claims with confirmed failures. `unresolved` counts
  positive claims with unknown outcomes. A missing claim stays unknown.
  `passed_without_claim` requires an observed absence of a claim.
- For each type of intervention, read the total and number of runs with a nonzero
  count alongside the known-run denominator. Final counts add both phases.
  If either count is unknown, the sum for that run stays unknown (`?` in text).
- `by_case` breaks each phase down into pass, fail, unknown and unavailable counts
  for each check. `follow_up_changes` separates recoveries (`fail_to_pass`),
  regressions (`pass_to_fail`), unchanged known outcomes, unknown outcomes,
  missing comparisons and runs with no follow-up.
- `--json` adds per-run outcomes and diagnostics. Exit **0** indicates usable data,
  including observed failures and explicit unknowns. Exit **1** reports record
  or evidence problems and still emits a summary. Exit **2** indicates an unusable
  input or plan, including duplicate JSON keys or a study mismatch.
