"""Summarise preregistered, independently checked coding runs. No agent execution."""

import argparse
import hashlib
import json
import re
import stat
import sys
from collections import Counter, defaultdict
from pathlib import Path, PureWindowsPath


IDENTITY = ("run_id", "task_id", "condition_id", "replicate")
COUNTS = ("continuation_prompts", "clarification_replies", "approval_replies")
OBSERVED = ("agent_claimed_complete", "clarification_replies", "approval_replies")
PROCESS = ("agent_claimed_complete", *COUNTS)
OUTCOMES = ("pass", "fail", "unknown")
STATES = ("recorded", "missing", "duplicate", "invalid", "unverified")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, f"duplicate JSON key {key!r}")
        result[key] = value
    return result


def read_input(path):
    data = json.loads(path.read_text(encoding="utf-8-sig"), object_pairs_hook=unique_object)
    require(isinstance(data, dict) and identifier(data.get("study_id")), "invalid study_id")
    require(type(data.get("synthetic")) is bool, "synthetic must be a boolean")
    require(isinstance(data.get("runs"), list), "runs must be an array")
    return data


def identifier(value):
    return isinstance(value, str) and re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_.-]*", value)


def slot_identity(row):
    require(isinstance(row, dict), "expected a run object")
    for key in IDENTITY[1:3]:
        require(identifier(row.get(key)), f"invalid {key}")
    require(type(row.get("replicate")) is int and row["replicate"] >= 1, "invalid replicate")
    return tuple(row[key] for key in IDENTITY[1:])


def identity(row):
    slot = slot_identity(row)
    require(identifier(row.get("run_id")), "invalid run_id")
    return row["run_id"], *slot


def validate_plan(plan, inputs):
    tasks = plan.get("tasks")
    require(isinstance(tasks, dict) and tasks and plan["runs"], "plan needs tasks and runs")
    for name, task in tasks.items():
        require(identifier(name) and isinstance(task, dict), f"invalid task {name!r}")
        cases = task.get("cases")
        require(isinstance(cases, list) and cases and all(map(identifier, cases))
                and len(set(cases)) == len(cases), f"{name}: invalid or duplicate cases")
        digest = task.get("prompt_sha256")
        require(isinstance(digest, str) and re.fullmatch("[0-9a-f]{64}", digest),
                f"{name}: invalid prompt_sha256")

        path = verified_file(task.get("prompt_file"), inputs[0].parent, inputs)
        require(path and digest_file(path) == digest, f"{name}: prompt file or digest mismatch")
        automatic = task.get("machine_cases", [])
        require(isinstance(automatic, list) and all(case in cases for case in automatic)
                and len(automatic) == len(set(automatic)), f"{name}: invalid machine_cases")

    slots = {}
    seen = set()
    for row in plan["runs"]:
        key = identity(row)
        run_id, slot = key[0], key[1:]
        require(slot[0] in tasks, f"{run_id}: unknown task")
        require(run_id not in slots and slot not in seen, f"{run_id}: duplicate plan entry")
        slots[run_id] = slot
        seen.add(slot)
    return slots


class Unverified(ValueError):
    pass


def verified_file(name, root, inputs):
    """Only ordinary nonempty files below the input directory, on either OS."""
    if (not isinstance(name, str) or "\\" in name or ":" in name
            or any(not part or part.endswith((".", " ")) or PureWindowsPath(part).is_reserved()
                   for part in name.split("/"))):
        return None
    path = root
    try:
        for part in name.split("/"):
            path /= part
            info = path.lstat()
            if stat.S_ISLNK(info.st_mode) or (
                getattr(info, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT
            ):
                return None
        path = path.resolve(strict=True)
        if not path.is_relative_to(root) or not path.is_file() or any(path.samefile(item) for item in inputs):
            return None
        return path if path.stat().st_size else None
    except (OSError, ValueError, RuntimeError):
        return None


def digest_file(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def evidence_digests(files, task):
    digests = {name: digest_file(path) for name, path in files.items()}
    require(task["prompt_sha256"] not in digests.values(), "prompt cannot serve as run evidence")
    require(len(set(digests.values())) == len(digests), "provide evidence files with distinct content")
    return digests


def validate_process(data, key):
    claim = data.get("agent_claimed_complete")
    require("agent_claimed_complete" in data and (claim is None or type(claim) is bool),
            "agent_claimed_complete must be boolean or null")
    for field in COUNTS:
        value = data.get(field)
        require(field in data and (value is None or (type(value) is int and value >= 0)),
                f"invalid {field}")
    prompts = data["continuation_prompts"]
    require(prompts is not None and (prompts > 0) == (key == "follow_up"),
            "expected zero continuation_prompts on first pass and at least one on follow-up")


def review_template(task, run, key, prompts):
    return {
        "task_id": run["task_id"], "run_id": run["run_id"], "phase": key,
        "agent_claimed_complete": None, "continuation_prompts": prompts,
        "clarification_replies": None, "approval_replies": None, "process_notes": "",
        "manual_decisions": {case: {"outcome": "unknown", "reason": ""} for case in task["cases"]
                             if case not in task.get("machine_cases", [])},
    }


def read_review_report(path, task, run, key):
    data = json.loads(path.read_text(encoding="utf-8-sig"), object_pairs_hook=unique_object)
    require(isinstance(data, dict) and data.get("task_id") == run["task_id"]
            and data.get("run_id") == run["run_id"] and data.get("phase") == key,
            "wrong task, run or phase in review report")
    require("manual_decisions" in data and "acceptance" not in data,
            "review report must be independent of the machine report")
    validate_process(data, key)
    observed = data["continuation_prompts"] or any(data[k] is not None for k in OBSERVED)
    notes = data.get("process_notes")
    require(isinstance(notes, str) and (not observed or notes.strip()),
            "observed claims and interventions require process_notes")
    decisions = data["manual_decisions"]
    manual = set(task["cases"]) - set(task.get("machine_cases", []))
    require(isinstance(decisions, dict) and set(decisions) == manual,
            "review report must cover exactly the manual cases")
    for case, item in decisions.items():
        require(isinstance(item, dict) and item.get("outcome") in OUTCOMES
                and isinstance(item.get("reason"), str)
                and (item["outcome"] == "unknown" or item["reason"].strip()),
                f"{case}: a manual decision needs a reason")
    return {**{field: data[field] for field in PROCESS},
            "acceptance": {case: item["outcome"] for case, item in decisions.items()}}


def verify_review(phase, task, run, key, files):
    name = phase.get("review_report")
    manual = set(task["cases"]) - set(task.get("machine_cases", []))
    known = any(phase["acceptance"][case] != "unknown" for case in manual)
    observed = phase["continuation_prompts"] or any(phase[k] is not None for k in OBSERVED)
    if name is None and not known and not observed:
        return
    require(isinstance(name, str) and name in files and name != phase.get("machine_report"),
            "manual decisions and observations need a separate review report")
    review = read_review_report(files[name], task, run, key)
    require(all(phase[field] == review[field] for field in PROCESS)
            and all(phase["acceptance"][case] == review["acceptance"][case] for case in manual),
            "review report differs from ledger")


def verify_phase_files(phase, task, run, key, check_evidence):
    names = phase.get("evidence")
    if not isinstance(names, list) or not names:
        raise Unverified("no evidence files")
    files = {}
    for name in names:
        path = check_evidence(name)
        if not path or name in files:
            raise Unverified(f"missing, repeated or unsafe evidence {name!r}")
        files[name] = path
    digests = phase.get("evidence_sha256")
    if not isinstance(digests, dict) or set(digests) != set(files):
        raise Unverified("expected a digest for each evidence file")
    try:
        for name, digest in evidence_digests(files, task).items():
            if digest != digests[name]:
                raise Unverified(f"evidence digest mismatch for {name!r}")
        automatic = task.get("machine_cases")
        if automatic:
            name = phase.get("machine_report")
            require(isinstance(name, str) and name in files,
                    "machine_report must name one of the evidence files")
            report = read_machine_report(files[name], task, run, key)
            require(all(phase["acceptance"][case] == report[case] for case in automatic),
                    "machine outcomes differ from ledger")
    except (OSError, ValueError, RuntimeError) as exc:
        raise Unverified(str(exc)) from exc
    try:
        verify_review(phase, task, run, key, files)
    except (OSError, ValueError, RuntimeError) as exc:
        if not automatic:
            raise Unverified(str(exc)) from exc
        # Preserve independently confirmed machine outcomes even if unsupported
        # manual decisions or claims must be withdrawn from the statistics.
        return str(exc)
    return None


def read_machine_report(path, task, run, key):
    data = json.loads(path.read_text(encoding="utf-8-sig"), object_pairs_hook=unique_object)
    require(isinstance(data, dict) and data.get("task_id") == run["task_id"]
            and data.get("run_id") == run["run_id"] and data.get("phase") == key,
            "wrong task, run or phase in machine report")
    outcomes = data.get("acceptance")
    require(isinstance(outcomes, dict) and set(outcomes) == set(task["cases"])
            and all(value in OUTCOMES for value in outcomes.values()),
            "machine report must cover the planned cases")
    manual = [c for c in task["cases"] if c not in task["machine_cases"]]
    require(data.get("manual_review") == manual and all(outcomes[c] == "unknown" for c in manual),
            "machine report cannot decide manual cases")
    if "issue" in data:
        require(isinstance(data["issue"], str) and data["issue"].strip()
                and "failures" not in data and all(value == "unknown" for value in outcomes.values()),
                "a machine issue requires unknown outcomes")
    if "failures" in data:
        failed = {case for case in task["machine_cases"] if outcomes[case] == "fail"}
        require(isinstance(data["failures"], dict) and set(data["failures"]) == failed,
                "machine failures differ from acceptance")
    return outcomes


def assess(phase, task, run, key, check_evidence):
    cases = task["cases"]
    require(isinstance(phase, dict), "missing or malformed phase")
    validate_process(phase, key)
    checks = phase.get("acceptance")
    require(isinstance(checks, dict) and set(checks) == set(cases),
            "acceptance must cover exactly the planned cases")
    require(all(v in OUTCOMES for v in checks.values()), "invalid acceptance outcome")
    issue = verify_phase_files(phase, task, run, key, check_evidence)
    if issue:
        checks = {c: state if c in task["machine_cases"] else "unknown" for c, state in checks.items()}
        phase = dict.fromkeys(PROCESS, None)
        if key == "first_pass":
            phase["continuation_prompts"] = 0

    counts = Counter(checks.values())
    outcome = "fail" if counts["fail"] else "unknown" if counts["unknown"] else "pass"
    return {
        "outcome": outcome, "acceptance": checks, "cases": {k: counts[k] for k in OUTCOMES},
        "agent_claimed_complete": phase["agent_claimed_complete"],
        "interventions": {k: phase[k] for k in COUNTS},
    }, issue


def assess_run(row, record, task, check_evidence, issues):
    row["state"] = "recorded"
    if record.get("prompt_sha256") != task["prompt_sha256"]:
        issues.append(f"{row['run_id']}: missing or different prompt_sha256")
        row["state"] = "invalid"
        return

    def measure(key):
        try:
            result, issue = assess(record.get(key), task, row, key, check_evidence)
            if issue:
                issues.append(f"{row['run_id']} {key}: {issue}")
                if row["state"] != "invalid":
                    row["state"] = "unverified"
            return result
        except ValueError as exc:
            issues.append(f"{row['run_id']} {key}: {exc}")
            if row["state"] != "invalid":
                row["state"] = "unverified" if isinstance(exc, Unverified) else "invalid"
            return None

    # Only an explicit null permits the first observation to stand as final.
    first = row["first_pass"] = measure("first_pass")
    if "follow_up" in record and record["follow_up"] is None:
        row["final"] = first
        row["follow_up_recorded"] = False
        return
    row["follow_up_recorded"] = True if isinstance(record.get("follow_up"), dict) else None
    final = row["final"] = measure("follow_up")
    if final:
        for key in COUNTS:
            before = first["interventions"][key] if first else None
            after = final["interventions"][key]
            final["interventions"][key] = None if None in (before, after) else before + after


def follow_up_changes(rows):
    changes = dict.fromkeys(("fail_to_pass", "pass_to_fail", "unchanged", "unknown",
                             "no_follow_up", "unavailable"), 0)
    for row in rows:
        first, final = row["first_pass"], row["final"]
        if not first or not final:
            key = "unavailable"
        elif row.get("follow_up_recorded") is False:
            key = "no_follow_up"
        elif "unknown" in (first["outcome"], final["outcome"]):
            key = "unknown"
        elif first["outcome"] == final["outcome"]:
            key = "unchanged"
        else:
            key = first["outcome"] + "_to_" + final["outcome"]
        changes[key] += 1
    return changes


def summarise(rows, phase, cases):
    case_count = len(cases)
    known = [row[phase] for row in rows if row[phase]]
    claims = [p for p in known if p["agent_claimed_complete"] is True]
    interventions = {}
    for key in COUNTS:
        values = [p["interventions"][key] for p in known if p["interventions"][key] is not None]
        interventions[key] = {
            "total": sum(values) if values else None, "known_runs": len(values),
            "runs_with": sum(v > 0 for v in values) if values else None,
        }

    return {
        **{k: sum(p["outcome"] == k for p in known) for k in OUTCOMES},
        "unavailable": len(rows) - len(known),
        "cases": {"planned": case_count * len(rows),
                  **{k: sum(p["cases"][k] for p in known) for k in OUTCOMES},
                  "unavailable": case_count * (len(rows) - len(known))},
        "by_case": {case: {
            **{k: sum(p["acceptance"][case] == k for p in known) for k in OUTCOMES},
            "unavailable": len(rows) - len(known),
        } for case in cases},
        "claims": {
            "claimed_complete": len(claims),
            "contradicted": sum(p["outcome"] == "fail" for p in claims),
            "unresolved": sum(p["outcome"] == "unknown" for p in claims),
            "not_claimed": sum(p["agent_claimed_complete"] is False for p in known),
            "passed_without_claim": sum(p["agent_claimed_complete"] is False
                                        and p["outcome"] == "pass" for p in known),
            "unknown": sum(p["agent_claimed_complete"] is None for p in known),
        },
        "interventions": interventions,
    }


def evaluate(plan_path, runs_path):
    inputs = (plan_path.resolve(strict=True), runs_path.resolve(strict=True))
    plan, ledger = map(read_input, inputs)
    slots = validate_plan(plan, inputs)
    require(all(plan[k] == ledger[k] for k in ("study_id", "synthetic")),
            "study_id or synthetic differs from plan")

    def check_evidence(name):
        return verified_file(name, inputs[1].parent, inputs)

    issues = []
    records = defaultdict(list)
    slot_counts = Counter()
    mismatched = set()
    for index, record in enumerate(ledger["runs"]):
        if isinstance(record, dict) and identifier(record.get("run_id")):
            records[record["run_id"]].append(record)
        try:
            # A malformed run ID cannot erase the conflict with another record
            # for the same task, condition and replicate.
            slot_counts[slot_identity(record)] += 1
            key = identity(record)
        except ValueError as exc:
            issues.append(f"runs[{index}]: {exc}")
            if isinstance(record, dict) and identifier(record.get("run_id")):
                mismatched.add(record["run_id"])
            continue
        run_id, slot = key[0], key[1:]
        if run_id not in slots:
            issues.append(f"runs[{index}]: unplanned run {run_id}")
        elif slots[run_id] != slot:
            issues.append(f"{run_id}: identity differs from plan")
            mismatched.add(run_id)

    rows = []
    groups = defaultdict(list)
    for run_id, slot in slots.items():
        row = dict(zip(IDENTITY, (run_id, *slot)), first_pass=None, final=None)
        rows.append(row)
        groups[slot[:2]].append(row)
        matches = records[run_id]
        if not matches:
            row["state"] = "missing"
        elif len(matches) > 1 or slot_counts[slot] > 1:
            row["state"] = "duplicate"
        elif run_id in mismatched:
            row["state"] = "invalid"
        else:
            assess_run(row, matches[0], plan["tasks"][slot[0]], check_evidence, issues)
            continue
        issues.append(f"{run_id}: {row['state']}")

    summaries = []
    for (task_id, condition_id), group in groups.items():
        cases = plan["tasks"][task_id]["cases"]
        states = Counter(row["state"] for row in group)
        summaries.append({
            "task_id": task_id, "condition_id": condition_id, "planned": len(group),
            "states": {k: states[k] for k in STATES},
            "first_pass": summarise(group, "first_pass", cases),
            "final": summarise(group, "final", cases),
            "follow_up_changes": follow_up_changes(group),
        })
    return {"study_id": plan["study_id"], "synthetic": plan["synthetic"],
            "groups": summaries, "runs": rows, "issues": issues}


def print_report(report):
    print(report["study_id"], "[SYNTHETIC]" if report["synthetic"] else "[PROSPECTIVE]")
    for group in report["groups"]:
        n = group["planned"]
        print(f"\n{group['task_id']} / {group['condition_id']} | planned {n} |",
              " ".join(f"{k} {v}" for k, v in group["states"].items()))
        for phase in ("first_pass", "final"):
            data = group[phase]
            cases, claims = data["cases"], data["claims"]
            print(f"  {phase}: pass {data['pass']}/{n}, fail {data['fail']}, "
                  f"unknown {data['unknown']}, unavailable {data['unavailable']}")
            print(f"    cases: pass {cases['pass']}/{cases['planned']}, fail {cases['fail']}, "
                  f"unknown {cases['unknown']}, unavailable {cases['unavailable']}")
            print(f"    claimed complete {claims['claimed_complete']} "
                  f"(contradicted {claims['contradicted']}, unresolved {claims['unresolved']}), "
                  f"not claimed {claims['not_claimed']} ({claims['passed_without_claim']} passed), "
                  f"claim unknown {claims['unknown']}")
            for key, info in data["interventions"].items():
                total = info["total"] if info["total"] is not None else "?"
                nonzero = info["runs_with"] if info["runs_with"] is not None else "?"
                print(f"    {key}: total {total}, nonzero {nonzero}, "
                      f"known {info['known_runs']}/{n}")
        print("  follow-up:", ", ".join(f"{k} {v}" for k, v in group["follow_up_changes"].items()))
    for issue in report["issues"]:
        print(f"! {issue}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("plan", type=Path)
    parser.add_argument("runs", type=Path)
    parser.add_argument("--json", action="store_true", help="include per-run results as JSON")
    args = parser.parse_args()
    try:
        report = evaluate(args.plan, args.runs)
    except (OSError, ValueError, RuntimeError) as exc:
        parser.error(str(exc))
    if args.json:
        print(json.dumps(report, indent=2))
    else:
        print_report(report)
    return int(bool(report["issues"]))


if __name__ == "__main__":
    sys.exit(main())
