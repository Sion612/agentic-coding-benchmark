"""Task 005 contract tests. These do not need Node or a WhenReset checkout."""

import hashlib
import json
import re
import runpy
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
TASK = ROOT / "tasks/005-reset-refresh"
CHECKER = runpy.run_path(str(TASK / "check.py"))


def run(script, *args):
    return subprocess.run(
        [sys.executable, "-B", "-X", "utf8", script, *args],
        capture_output=True, encoding="utf-8", check=False,
    )


def suite(*results):
    tests = [
        {"title": title, "status": status, "failureMessages": ["a\nb"] if status == "failed" else []}
        for title, status in results
    ]
    return {
        "success": all(status == "passed" for _, status in results),
        "testResults": [{"assertionResults": tests}],
    }


class ResetRefreshTest(unittest.TestCase):
    def test_plan_matches_prompt_checker_and_empty_ledger(self):
        plan = json.loads((TASK / "plan.json").read_bytes())
        task = plan["tasks"][CHECKER["TASK"]]
        prompt = (TASK / task["prompt_file"]).read_bytes()
        self.assertEqual(task["base_commit"], "c1ea186c58ce1be4853dd7a40294e0a5aa891663")
        self.assertNotIn(b"\r", prompt)
        self.assertEqual(hashlib.sha256(prompt).hexdigest(), task["prompt_sha256"])
        titles = re.findall(r'^test\("([^"]+)"', (TASK / "refresh.test.ts").read_text("utf-8"), re.M)
        self.assertEqual(titles, list(CHECKER["MACHINE"]))
        self.assertEqual(task["machine_cases"], titles)
        self.assertEqual(task["cases"], titles + list(CHECKER["MANUAL"]))
        result = run(ROOT / "scripts/evaluate_runs.py", TASK / "plan.json", TASK / "runs.json", "--json")
        self.assertEqual(result.returncode, 1, result.stderr)
        report = json.loads(result.stdout)
        self.assertFalse(report["synthetic"])
        self.assertEqual(len(report["groups"]), 2)
        for group in report["groups"]:
            self.assertEqual(group["planned"], 3)
            self.assertEqual(group["states"]["missing"], 3)

    def test_complete_report_and_one_failure(self):
        read = CHECKER["read_failures"]
        cases = [(key, "passed") for key in CHECKER["MACHINE"]]
        self.assertEqual(read(suite(*cases), 0), {})
        cases[0] = ("T01", "failed")
        self.assertEqual(read(suite(*cases), 1), {"T01": ["a"]})

    def test_incomplete_or_inconsistent_evidence_is_rejected(self):
        read = CHECKER["read_failures"]
        cases = [(key, "passed") for key in CHECKER["MACHINE"]]
        for row in (cases[:-1], cases[:-1] + [cases[0]], cases[:-1] + [("T08", "pending")]):
            with self.assertRaises(ValueError):
                read(suite(*row), 0)
        with self.assertRaises(ValueError):
            read(suite(*cases), 1)
        with self.assertRaises(ValueError):
            read(dict(suite(*cases), success=False), 0)

    def test_missing_snapshot_stays_unknown_and_evidence_is_never_overwritten(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            output = root / "machine.json"
            args = [TASK / "check.py", root / "absent", "--run-id", "005-b1", "--phase",
                    "first_pass", "--output", output]
            result = run(*args)
            self.assertEqual(result.returncode, 2)
            evidence = output.read_bytes()
            report = json.loads(evidence)
            self.assertIn("issue", report)
            self.assertEqual(set(report["acceptance"].values()), {"unknown"})
            self.assertEqual(run(*args).returncode, 2)
            self.assertEqual(output.read_bytes(), evidence)
            ledger = root / "runs.json"
            ledger.write_bytes((TASK / "runs.json").read_bytes())
            fragment = run(
                ROOT / "scripts/prepare_phase.py", TASK / "plan.json", ledger,
                "005-b1", "first_pass", "--received-prompt", TASK / "prompt.txt",
                "--machine-report", output.name,
            )
            self.assertEqual(fragment.returncode, 0, fragment.stderr)
            self.assertEqual(json.loads(fragment.stdout)["first_pass"]["acceptance"],
                             report["acceptance"])


if __name__ == "__main__":
    unittest.main()
