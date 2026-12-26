"""Run public task 005 checks against a disposable, offline WhenReset snapshot."""

import argparse
import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path


HERE = Path(__file__).resolve().parent
TASK = "005-reset-refresh"
MACHINE = tuple(f"T{i:02d}" for i in range(1, 9))
MANUAL = ("R01", "R02", "R03")


def read_failures(report, returncode):
    suites = report["testResults"]
    if len(suites) != 1:
        raise ValueError("Expected one reset test suite")
    tests = suites[0]["assertionResults"]
    if sorted(test["title"] for test in tests) != list(MACHINE):
        raise ValueError("Missing or duplicate timer checks")
    if any(test["status"] not in ("passed", "failed") for test in tests):
        raise ValueError("Some timer checks did not run")
    failures = {
        test["title"]: [message.split("\n")[0] for message in test["failureMessages"]]
        for test in tests if test["status"] == "failed"
    }
    passed = not failures
    if returncode != int(not passed) or report["success"] is not passed:
        raise ValueError("Vitest exit code and case outcomes disagree")
    return failures


def check(snapshot):
    cli = snapshot / "node_modules/vitest/vitest.mjs"
    if not cli.is_file() or not (snapshot / "src/content/observe.ts").is_file():
        raise ValueError("Expected a WhenReset checkout with local Vitest dependencies")
    if Path(tempfile.gettempdir()).resolve().is_relative_to(snapshot):
        raise ValueError("The temporary directory must be outside the snapshot")

    with tempfile.TemporaryDirectory(prefix="reset-check-") as temp:
        for name in ("vitest.config.mjs", "refresh.test.ts"):
            shutil.copyfile(HERE / name, Path(temp) / name)
        runner = subprocess.run(
            ["node", cli, "run", "--config", "vitest.config.mjs", "--no-cache",
             "--reporter=json", "--outputFile=report.json"],
            cwd=temp, env=dict(os.environ, WHENRESET_SNAPSHOT=str(snapshot)),
            capture_output=True, check=False, timeout=120,
        )
        path = Path(temp) / "report.json"
        if not path.is_file():
            raise ValueError("Vitest produced no report. Check the Node and test dependencies.")
        return read_failures(json.loads(path.read_bytes()), runner.returncode)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", type=Path)
    parser.add_argument("--run-id", help="slot in the task's plan")
    parser.add_argument("--phase", choices=("first_pass", "follow_up"))
    parser.add_argument("--output", type=Path, help="create a new evidence file outside the snapshot")
    args = parser.parse_args()
    if (args.run_id is None) != (args.phase is None):
        parser.error("use --run-id and --phase together")
    if args.run_id is not None:
        plan = json.loads((HERE / "plan.json").read_bytes())
        if not any(r["run_id"] == args.run_id and r["task_id"] == TASK for r in plan["runs"]):
            parser.error("run ID is outside task 005")
    snapshot = args.snapshot.resolve()
    if args.output and (args.output.exists() or args.output.resolve().is_relative_to(snapshot)):
        parser.error("choose a new evidence file outside the snapshot")

    cases = dict.fromkeys(MACHINE + MANUAL, "unknown")
    result = {"task_id": TASK, "run_id": args.run_id, "phase": args.phase,
              "acceptance": cases, "manual_review": MANUAL}
    try:
        failures = check(snapshot)
    except (OSError, ValueError, KeyError, TypeError, subprocess.TimeoutExpired) as exc:
        result["issue"] = str(exc)
        code = 2
    else:
        result["failures"] = failures
        for key in MACHINE:
            cases[key] = "fail" if key in failures else "pass"
        code = int(bool(failures))
    formatted = json.dumps(result, indent=2)
    if args.output:
        try:
            with args.output.open("x", encoding="utf-8", newline="\n") as stream:
                stream.write(formatted + "\n")
        except OSError as exc:
            parser.error(f"cannot create evidence file: {exc}")
    print(formatted)
    return code


if __name__ == "__main__":
    raise SystemExit(main())
