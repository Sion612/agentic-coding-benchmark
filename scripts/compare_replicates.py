"""Check two conditions for matching, known outcomes within each task."""

import argparse
import json
import sys
from collections import defaultdict
from pathlib import Path

from evaluate_runs import evaluate, require


def observation(row, phase):
    if row is None:
        return {"run_id": None, "status": "not_planned"}
    # Keep the entire record out of the comparison if either phase is suspect.
    status = row[phase]["outcome"] if row["state"] == "recorded" else row["state"]
    return {"run_id": row["run_id"], "status": status}


def compare(report, left, right, phase):
    require(left != right, "choose two different conditions")
    conditions = {row["condition_id"] for row in report["runs"]}
    for condition in (left, right):
        require(condition in conditions, f"condition not in plan: {condition}")

    # The evaluator emits one row per planned run even when the ledger is empty.
    by_task = defaultdict(lambda: defaultdict(dict))
    for row in report["runs"]:
        condition = row["condition_id"]
        if condition in (left, right):
            by_task[row["task_id"]][row["replicate"]][condition] = row

    tasks = []
    for task, slots in by_task.items():
        pairs = []
        counts = dict.fromkeys(("pass_pass", "pass_fail", "fail_pass", "fail_fail"), 0)
        for replicate, sides in sorted(slots.items()):
            a = observation(sides.get(left), phase)
            b = observation(sides.get(right), phase)
            pairs.append({"replicate": replicate, "left": a, "right": b})
            key = f"{a['status']}_{b['status']}"
            if key in counts:
                counts[key] += 1
        tasks.append({
            "task_id": task,
            "planned": {"left": sum(left in s for s in slots.values()),
                        "right": sum(right in s for s in slots.values())},
            "known_pairs": sum(counts.values()), "counts": counts, "pairs": pairs,
        })
    return {
        "study_id": report["study_id"], "synthetic": report["synthetic"], "phase": phase,
        "left": left, "right": right, "tasks": tasks, "issues": report["issues"],
    }


def print_comparison(report):
    print(report["study_id"], "[SYNTHETIC]" if report["synthetic"] else "[PROSPECTIVE]",
          report["phase"], "| left", report["left"], "| right", report["right"])
    for task in report["tasks"]:
        planned = task["planned"]
        print(f"\n{task['task_id']} | planned {planned['left']} vs {planned['right']} | "
              f"known pairs {task['known_pairs']}/{len(task['pairs'])}")
        print(" ", ", ".join(f"{k} {v}" for k, v in task["counts"].items()))
        for pair in task["pairs"]:
            a, b = pair["left"], pair["right"]
            print(f"  #{pair['replicate']}  {a['run_id'] or '-'} {a['status']}  "
                  f"| {b['run_id'] or '-'} {b['status']}")
    for issue in report["issues"]:
        print(f"! {issue}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("plan", type=Path)
    parser.add_argument("runs", type=Path)
    parser.add_argument("left", help="first condition ID from the plan")
    parser.add_argument("right", help="second condition ID from the plan")
    parser.add_argument("--phase", choices=("first_pass", "final"), default="first_pass")
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    try:
        report = compare(evaluate(args.plan, args.runs), args.left, args.right, args.phase)
    except (OSError, ValueError, RuntimeError) as exc:
        parser.error(str(exc))
    if args.json:
        print(json.dumps(report, indent=2))
    else:
        print_comparison(report)
    gaps = any(t["known_pairs"] != len(t["pairs"]) for t in report["tasks"])
    return int(gaps or bool(report["issues"]))


if __name__ == "__main__":
    sys.exit(main())
