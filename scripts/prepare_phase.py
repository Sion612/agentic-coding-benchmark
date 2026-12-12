"""Make a reviewable phase record from local evidence. Never write the ledger."""

import argparse
import json
from pathlib import Path

from evaluate_runs import (
    IDENTITY, digest_file, evidence_digests, read_input, read_machine_report, require,
    read_review_report, review_template, validate_plan, verified_file,
)


def prepare(args):
    inputs = (args.plan.resolve(strict=True), args.ledger.resolve(strict=True))
    plan, ledger = map(read_input, inputs)
    require(all(plan[k] == ledger[k] for k in ("study_id", "synthetic")),
            "study_id or synthetic differs from plan")
    slots = validate_plan(plan, inputs)
    require(args.run_id in slots, "unknown run ID")
    run = dict(zip(IDENTITY, (args.run_id, *slots[args.run_id])))
    task = plan["tasks"][run["task_id"]]
    received = digest_file(args.received_prompt)
    require(received == task["prompt_sha256"], "observed prompt differs from plan")
    run["prompt_sha256"] = received
    if args.phase == "first_pass":
        require(args.continuations in (None, 0), "first pass cannot have continuations")
        continuations = 0
    else:
        require(args.continuations and args.continuations > 0, "provide a positive --continuations")
        continuations = args.continuations

    if args.review_template:
        return review_template(task, run, args.phase, continuations)

    names = list(args.evidence)
    if args.review:
        names.append(args.review)
    require(not continuations or args.review, "a follow-up requires a review report")
    automatic = bool(task.get("machine_cases"))
    require(automatic == bool(args.machine_report), "provide a machine report only for machine cases")
    if automatic:
        names.append(args.machine_report)
    require(names and len(names) == len(set(names)), "provide distinct evidence files")
    files = {}
    for name in names:
        path = verified_file(name, inputs[1].parent, inputs)
        require(path and not path.samefile(args.received_prompt), f"cannot use evidence {name!r}")
        files[name] = path

    phase = {
        "agent_claimed_complete": None,
        "continuation_prompts": continuations,
        "clarification_replies": None,
        "approval_replies": None,
        "acceptance": dict.fromkeys(task["cases"], "unknown"),
        "evidence": names,
        "evidence_sha256": evidence_digests(files, task),
    }
    if automatic:
        phase["machine_report"] = args.machine_report
        phase["acceptance"] = read_machine_report(files[args.machine_report], task, run, args.phase)
    if args.review:
        observation = read_review_report(files[args.review], task, run, args.phase)
        require(observation["continuation_prompts"] == continuations,
                "review report differs from the supplied continuation count")
        phase["review_report"] = args.review
        phase["acceptance"].update(observation.pop("acceptance"))
        phase.update(observation)
    run[args.phase] = phase
    # Deliberately leave the other phase unspecified. The operator decides whether
    # an observed first attempt was the final attempt after freezing the evidence.
    return run


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("plan", type=Path)
    parser.add_argument("ledger", type=Path)
    parser.add_argument("run_id")
    parser.add_argument("phase", choices=("first_pass", "follow_up"))
    parser.add_argument("--received-prompt", type=Path, required=True,
                        help="copy of the actual prompt delivered to this run")
    review = parser.add_mutually_exclusive_group()
    review.add_argument("--review", help="tagged observation and manual decisions, relative to the ledger")
    review.add_argument("--review-template", action="store_true",
                        help="print an empty review JSON template instead of a ledger fragment")
    parser.add_argument("--machine-report", help="relative to the ledger")
    parser.add_argument("--evidence", nargs="+", default=[], help="other evidence, relative to ledger")
    parser.add_argument("--continuations", type=int, help="observed follow-up count")
    args = parser.parse_args()
    try:
        print(json.dumps(prepare(args), indent=2))
    except (OSError, ValueError, RuntimeError) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
