"""Run only the public task 004 checks against a disposable RubricTrail snapshot."""

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path


HERE = Path(__file__).resolve().parent
MACHINE = tuple(f"D{i:02d}" for i in range(1, 9))
MANUAL = ("R01", "R02", "R03")


def check(snapshot):
    cli = snapshot / "node_modules/vitest/vitest.mjs"
    if not cli.is_file() or not (snapshot / "src/lib").is_dir():
        raise ValueError("Expected RubricTrail src/lib and locally installed Vitest")
    if Path(tempfile.gettempdir()).resolve().is_relative_to(snapshot):
        raise ValueError("Choose a temporary directory outside the snapshot")

    with tempfile.TemporaryDirectory(prefix="deadline-check-") as tmp:
        for name in ("vitest.config.mjs", "deadline.test.ts"):
            shutil.copyfile(HERE / name, Path(tmp) / name)
        runner = subprocess.run(
            ["node", cli, "run", "--config", "vitest.config.mjs", "--no-cache",
             "--reporter=json", "--outputFile=report.json"],
            cwd=tmp, env=dict(os.environ, RUBRICTRAIL_SNAPSHOT=str(snapshot)),
            capture_output=True, encoding="utf-8", errors="replace", check=False, timeout=120,
        )
        path = Path(tmp) / "report.json"
        if not path.is_file():
            raise ValueError("No Vitest report. " + (runner.stderr or runner.stdout)[-800:])
        report = json.loads(path.read_bytes())

    suites = report["testResults"]
    if len(suites) != 1:
        raise ValueError("Expected one deadline test suite")
    tests = suites[0]["assertionResults"]
    if sorted(test["title"] for test in tests) != list(MACHINE):
        raise ValueError("Incomplete case list. " + suites[0]["message"][:800])
    if any(test["status"] not in ("passed", "failed") for test in tests):
        raise ValueError("Some checks did not run")
    failed = [test for test in tests if test["status"] == "failed"]
    if runner.returncode != int(bool(failed)) or report["success"] != (not failed):
        raise ValueError("Vitest exit status and case results disagree. " + runner.stderr[-800:])

    return {
        test["title"]: [message.split("\n")[0] for message in test["failureMessages"]]
        for test in failed
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", type=Path, help="isolated copy with dependencies installed")
    parser.add_argument("--run-id", help="planned run identity for evidence capture")
    parser.add_argument("--phase", choices=("first_pass", "follow_up"))
    parser.add_argument("--output", type=Path, help="also save UTF-8 evidence to a new file")
    args = parser.parse_args()
    if (args.run_id is None) != (args.phase is None):
        parser.error("use --run-id and --phase together")
    if args.run_id is not None and not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_.-]*", args.run_id):
        parser.error("invalid run ID")
    cases = dict.fromkeys(MACHINE + MANUAL, "unknown")
    result = {"task_id": "004-maintenance", "run_id": args.run_id, "phase": args.phase,
              "acceptance": cases, "manual_review": MANUAL}
    try:
        failures = check(args.snapshot.resolve(strict=True))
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
    sys.exit(main())
