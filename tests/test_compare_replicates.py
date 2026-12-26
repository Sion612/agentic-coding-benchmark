"""Check replicate matching with synthetic observations only."""

import hashlib
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts" / "compare_replicates.py"
EXAMPLE = ROOT / "evaluation" / "examples" / "synthetic"


class ReplicateTests(unittest.TestCase):
    def setUp(self):
        tmp = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.base = shutil.copytree(EXAMPLE, tmp / "example")
        self.plan = json.loads((self.base / "plan.json").read_bytes())
        self.ledger = json.loads((self.base / "runs.json").read_bytes())

    def run_tool(self, code, *args, as_json=True):
        plan, runs = self.base / "plan.json", self.base / "runs.json"
        plan.write_text(json.dumps(self.plan), encoding="utf-8")
        runs.write_text(json.dumps(self.ledger), encoding="utf-8")
        result = subprocess.run(
            [sys.executable, "-B", "-X", "utf8", SCRIPT, plan, runs, *args,
             *(["--json"] if as_json else [])], capture_output=True, encoding="utf-8",
        )
        self.assertEqual(result.returncode, code, result.stderr or result.stdout)
        if code == 2:
            self.assertNotIn("Traceback", result.stderr)
            return result.stderr
        return json.loads(result.stdout) if as_json else result.stdout

    def add_run(self, task, condition, replicate, outcome):
        self.plan["tasks"][task] = self.plan["tasks"]["synthetic-fix"]
        run_id = f"{task}-{condition}-{replicate}"
        identity = dict(task_id=task, condition_id=condition, replicate=replicate, run_id=run_id)
        self.plan["runs"].append(identity)
        process = dict(agent_claimed_complete=None, continuation_prompts=0,
                       approval_replies=None, clarification_replies=None)
        acceptance = {"FIX": outcome, "REGRESSION": "pass"}
        decisions = {k: {"outcome": v, "reason": "synthetic"} for k, v in acceptance.items()}
        review = dict(task_id=task, run_id=run_id, phase="first_pass", process_notes="",
                      manual_decisions=decisions, **process)
        path = f"evidence/{run_id}.json"
        payload = json.dumps(review).encode()
        (self.base / path).write_bytes(payload)
        first = dict(acceptance=acceptance, review_report=path, evidence=[path],
                     evidence_sha256={path: hashlib.sha256(payload).hexdigest()}, **process)
        self.ledger["runs"].append(dict(**identity, first_pass=first, follow_up=None,
                                        prompt_sha256=self.plan["tasks"][task]["prompt_sha256"]))

    def test_unknown_and_unplanned_are_distinct_even_with_a_valid_ledger(self):
        report = self.run_tool(1, "a", "b")
        self.assertTrue(report["synthetic"])
        self.assertEqual(report["issues"], [])
        task, = report["tasks"]
        self.assertEqual((task["planned"], task["known_pairs"]), ({"left": 2, "right": 1}, 0))
        first, second = task["pairs"]
        self.assertEqual((first["left"]["status"], first["right"]["status"]), ("fail", "unknown"))
        self.assertEqual(second["right"], {"run_id": None, "status": "not_planned"})
        final = self.run_tool(1, "a", "b", "--phase", "final")
        self.assertEqual(final["tasks"][0]["pairs"][0]["left"]["status"], "pass")
        text = self.run_tool(1, "a", "b", as_json=False)
        self.assertIn("[SYNTHETIC]", text)
        self.assertIn("known pairs 0/2", text)
        self.assertIn("not_planned", text)

    def test_multiple_tasks_keep_their_own_denominators(self):
        for task, rep, left, right in (("one", 2, "fail", "fail"), ("two", 1, "pass", "fail"),
                                       ("one", 1, "fail", "pass"), ("one", 3, "pass", "pass")):
            self.add_run(task, "x", rep, left)
            self.add_run(task, "y", rep, right)
        self.ledger["runs"].reverse()
        report = self.run_tool(0, "x", "y")
        one, two = report["tasks"]
        self.assertEqual((one["task_id"], two["task_id"]), ("one", "two"))
        self.assertEqual([row["replicate"] for row in one["pairs"]], [1, 2, 3])
        self.assertEqual((one["known_pairs"], two["known_pairs"]), (3, 1))
        self.assertEqual(one["counts"], {"pass_pass": 1, "pass_fail": 0, "fail_pass": 1, "fail_fail": 1})
        self.assertEqual(two["counts"]["pass_fail"], 1)
        self.assertNotIn("counts", report)
        reverse = self.run_tool(0, "y", "x", "--phase", "final")
        self.assertEqual(reverse["tasks"][1]["counts"]["fail_pass"], 1)

    def test_matching_counts_do_not_imply_matching_replicates(self):
        for task, left, right in (("one", 1, 3), ("two", 3, 1)):
            self.add_run(task, "x", left, "pass")
            self.add_run(task, "y", right, "fail")
        for task in self.run_tool(1, "x", "y")["tasks"]:
            self.assertEqual([r["replicate"] for r in task["pairs"]], [1, 3])
            self.assertEqual(task["known_pairs"], 0)
            self.assertEqual(sum(task["counts"].values()), 0)

    def test_evidence_failures_and_missing_records_stay_visible(self):
        records = self.ledger["runs"]
        records[:] = [records[0], records[0], records[1]]
        (self.base / "evidence/b1-first.txt").write_bytes(b"changed")
        report = self.run_tool(1, "a", "b")
        self.assertTrue(report["issues"])
        first, second = report["tasks"][0]["pairs"]
        self.assertEqual((first["left"]["status"], first["right"]["status"]), ("duplicate", "unverified"))
        self.assertEqual(second["left"], {"run_id": "demo-a2", "status": "missing"})

    def test_an_invalid_follow_up_excludes_the_record_from_pair_counts(self):
        self.add_run("one", "x", 1, "pass")
        self.add_run("one", "y", 1, "fail")
        del self.ledger["runs"][-1]["follow_up"]
        task, = self.run_tool(1, "x", "y")["tasks"]
        self.assertEqual(task["known_pairs"], 0)
        self.assertEqual(task["pairs"][0]["right"]["status"], "invalid")

    def test_mistyped_conditions_and_broken_plan_are_input_errors(self):
        self.assertIn("different", self.run_tool(2, "a", "a"))
        self.assertIn("not in plan", self.run_tool(2, "a", "typo"))
        self.plan["runs"].append(self.plan["runs"][0])
        self.assertIn("duplicate plan entry", self.run_tool(2, "a", "b"))


if __name__ == "__main__":
    unittest.main()
