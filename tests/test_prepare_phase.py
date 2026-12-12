"""Round-trip receipts in disposable directories, without running a coding agent."""

import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
TASK = ROOT / "tasks/004-maintenance"
PREPARE = ROOT / "scripts/prepare_phase.py"
EVALUATE = ROOT / "scripts/evaluate_runs.py"


class ReceiptTests(unittest.TestCase):
    def setUp(self):
        self.base = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.plan = json.loads((TASK / "plan.json").read_bytes())
        self.plan.update(synthetic=True, study_id="test-only", runs=self.plan["runs"][:1])
        self.ledger = {"synthetic": True, "study_id": "test-only", "runs": []}
        self.run_id = self.plan["runs"][0]["run_id"]
        shutil.copyfile(TASK / "prompt.txt", self.base / "prompt.txt")
        shutil.copyfile(TASK / "prompt.txt", self.base / "received.txt")
        self.save("plan.json", self.plan)
        self.save("runs.json", self.ledger)

    def save(self, name, data):
        (self.base / name).write_text(json.dumps(data), encoding="utf-8")

    def command(self, code, *args):
        result = subprocess.run(
            [sys.executable, "-B", "-X", "utf8", *args],
            cwd=self.base, capture_output=True, encoding="utf-8", check=False,
        )
        self.assertEqual(result.returncode, code, result.stderr or result.stdout)
        self.assertNotIn("Traceback", result.stderr)
        return json.loads(result.stdout) if result.stdout else result.stderr

    def prepare(self, *args, phase="first_pass", code=0):
        return self.command(code, PREPARE, "plan.json", "runs.json", self.run_id, phase,
                            "--received-prompt", "received.txt", "--machine-report", "machine.json", *args)

    def test_unavailable_runtime_is_unknown_and_an_existing_report_is_not_overwritten(self):
        args = [TASK / "check.py", self.base, "--run-id", self.run_id,
                "--phase", "first_pass", "--output", "machine.json"]
        report = self.command(2, *args)
        self.assertEqual(set(report["acceptance"].values()), {"unknown"})
        self.assertIn("issue", report)
        self.assertEqual(report, json.loads((self.base / "machine.json").read_bytes()))
        protected = b"preserve this observation"
        (self.base / "machine.json").write_bytes(protected)
        self.assertIn("cannot create", self.command(2, *args))
        self.assertEqual((self.base / "machine.json").read_bytes(), protected)

    def test_operator_must_supply_manual_decisions_and_evidence(self):
        case_ids = self.plan["tasks"]["004-maintenance"]["cases"]
        manual = [key for key in case_ids if key.startswith("R")]
        self.save("machine.json", {
            "run_id": self.run_id, "task_id": "004-maintenance", "phase": "first_pass",
            "manual_review": manual,
            "acceptance": {key: "unknown" if key in manual else "pass" for key in case_ids},
        })
        record = self.prepare()
        self.assertIsNone(record["first_pass"]["agent_claimed_complete"])
        self.assertNotIn("follow_up", record)
        self.assertEqual(json.loads((self.base / "runs.json").read_bytes()), self.ledger)
        record["follow_up"] = None
        self.ledger["runs"].append(record)
        self.save("runs.json", self.ledger)
        report = self.command(0, EVALUATE, "plan.json", "runs.json", "--json")
        self.assertEqual(report["runs"][0]["final"]["outcome"], "unknown")
        record["first_pass"]["acceptance"].update(dict.fromkeys(manual, "pass"))
        self.save("runs.json", self.ledger)
        report = self.command(1, EVALUATE, "plan.json", "runs.json", "--json")
        self.assertIn("manual decisions", str(report["issues"]))
        review = self.prepare("--review-template")
        self.assertEqual(set(review["manual_decisions"]), set(manual))
        for case in manual:
            review["manual_decisions"][case] = {"outcome": "pass", "reason": "Fixture for " + case}
        review.update(approval_replies=1, agent_claimed_complete=False)
        self.save("review.json", review)
        self.assertIn("process_notes", self.prepare("--review", "review.json", code=2))
        review["process_notes"] = "Synthetic observer saw one approval and no completion claim."
        self.save("review.json", review)
        record["first_pass"] = self.prepare("--review", "review.json")["first_pass"]
        self.assertEqual(record["first_pass"]["approval_replies"], 1)
        self.assertIs(record["first_pass"]["agent_claimed_complete"], False)
        self.save("runs.json", self.ledger)
        report = self.command(0, EVALUATE, "plan.json", "runs.json", "--json")
        self.assertEqual(report["runs"][0]["final"]["outcome"], "pass")

    def test_unobserved_claims_and_machine_reports_cannot_stand_in_for_review(self):
        task = self.plan["tasks"]["004-maintenance"]
        manual = ["R01", "R02", "R03"]
        data = {"run_id": self.run_id, "task_id": "004-maintenance", "phase": "first_pass",
                "manual_review": manual,
                "acceptance": {key: "unknown" if key in manual else "pass" for key in task["cases"]}}
        data["acceptance"]["D01"] = "fail"
        self.save("machine.json", data)
        self.save("other.json", dict(data, run_id="004-e1"))
        record = self.prepare()
        record["first_pass"].update(agent_claimed_complete=True, approval_replies=5)
        record["follow_up"] = None
        self.ledger["runs"] = [record]
        self.save("runs.json", self.ledger)
        report = self.command(1, EVALUATE, "plan.json", "runs.json", "--json")
        row = report["runs"][0]
        self.assertEqual(row["state"], "unverified")
        self.assertEqual(row["first_pass"]["acceptance"]["D01"], "fail")
        self.assertIsNone(row["first_pass"]["agent_claimed_complete"])
        self.assertIsNone(row["first_pass"]["interventions"]["approval_replies"])
        self.assertEqual(report["groups"][0]["first_pass"]["claims"]["contradicted"], 0)
        record["first_pass"] = self.prepare("--evidence", "other.json")["first_pass"]
        record["first_pass"]["acceptance"].update(dict.fromkeys(manual, "pass"))
        self.save("runs.json", self.ledger)
        report = self.command(1, EVALUATE, "plan.json", "runs.json", "--json")
        self.assertEqual(report["runs"][0]["first_pass"]["cases"]["unknown"], 3)
        self.assertIn("review", self.prepare("--review", "other.json", code=2))

    def test_machine_diagnostics_and_manual_evidence_must_be_consistent(self):
        task = self.plan["tasks"]["004-maintenance"]
        manual = ["R01", "R02", "R03"]
        machine = {"run_id": self.run_id, "task_id": "004-maintenance", "phase": "first_pass",
                   "manual_review": manual,
                   "acceptance": {key: "unknown" if key in manual else "pass" for key in task["cases"]}}
        self.save("machine.json", dict(machine, issue="No test results"))
        self.assertIn("issue", self.prepare(code=2))
        self.save("machine.json", dict(machine, failures={"D01": ["wrong date"]}))
        self.assertIn("failures", self.prepare(code=2))
        self.save("machine.json", dict(machine, failures={}))
        shutil.copyfile(self.base / "machine.json", self.base / "copy.json")
        self.assertIn("distinct", self.prepare("--evidence", "copy.json", code=2))
        self.assertIn("prompt", self.prepare("--evidence", "prompt.txt", code=2))
        machine["acceptance"]["D01"] = "fail"
        self.save("machine.json", dict(machine, failures={"D01": ["wrong date"]}))
        record = self.prepare()
        self.assertEqual(record["first_pass"]["acceptance"]["D01"], "fail")

    def test_refuses_unobserved_continuations_and_modified_prompt(self):
        self.assertIn("continuations", self.prepare(phase="follow_up", code=2))
        (self.base / "received.txt").write_bytes(b"changed")
        self.assertIn("prompt differs", self.prepare(code=2))


if __name__ == "__main__":
    unittest.main()
