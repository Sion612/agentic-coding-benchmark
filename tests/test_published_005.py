"""Verify the published record without running an agent or candidate code."""

import hashlib
import json
import subprocess
import sys
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
TASK = ROOT / "tasks/005-reset-refresh"
RESULTS = ROOT / "results/005-reset-refresh"


def read(path):
    return json.loads(path.read_bytes())


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


class PublishedTask005Tests(unittest.TestCase):
    def test_inputs_and_ledger(self):
        self.assertEqual(read(TASK / "runs.json")["runs"], [])
        for path, expected in (
            (TASK / "plan.json", "71eb6973ee1c1c0a3c9d3b318ac6ac2d1efd2a57f7e5a8fefd29005a1e78a20a"),
            (ROOT / "configs/codex-enhanced/AGENTS.md",
             "a229630ff0a15e90f831a2e5c65e429a81bf7bd4733b68aacf9d78b85bb43adb"),
            (RESULTS / "runs.json", "4a8c8448263295062544bdfd8a212baf3e1575f9daaa77e72381a40c07dded2c"),
        ):
            with self.subTest(path=path.relative_to(ROOT)):
                self.assertEqual(digest(path), expected)

    def test_one_turn_per_planned_slot(self):
        plan = read(TASK / "plan.json")
        runs = read(RESULTS / "runs.json")["runs"]
        self.assertEqual([r["run_id"] for r in runs], [r["run_id"] for r in plan["runs"]])
        for run in runs:
            with self.subTest(run=run["run_id"]):
                self.assertIsNone(run["follow_up"])
                path = f"evidence/{run['run_id']}.observations.json"
                self.assertIn(path, run["first_pass"]["evidence"])
                obs = read(RESULTS / path)
                task = plan["tasks"][run["task_id"]]
                self.assertEqual(obs["run_id"], run["run_id"])
                self.assertEqual(obs["phase"], "first_pass")
                self.assertEqual(obs["events"]["userMessage"], 1)
                self.assertEqual(obs["head_before_and_after"], task["base_commit"])
                self.assertEqual(obs["received_prompt_sha256"], digest(TASK / "prompt.txt"))
                self.assertEqual(obs["model"], "gpt-6.2-astra")
                self.assertEqual(obs["effort"], "max")
                self.assertFalse(obs["tool_network"])
                enhanced = run["condition_id"] == "codex-enhanced"
                self.assertEqual(obs["instruction_sources"], ["archived user"] if enhanced else [])
                self.assertEqual({s[3:] for s in obs["source_status"]}, set(obs["source_sha256"]))

    def test_paired_outcomes_from_the_evidence(self):
        result = subprocess.run(
            [sys.executable, "-B", "-X", "utf8", ROOT / "scripts/compare_replicates.py",
             TASK / "plan.json", RESULTS / "runs.json", "codex-baseline", "codex-enhanced", "--json"],
            capture_output=True, encoding="utf-8", check=False,
        )
        self.assertTrue(result.stdout, result.stderr)
        report = json.loads(result.stdout)
        self.assertEqual(report["issues"], [])
        self.assertEqual(result.returncode, 0)
        self.assertFalse(report["synthetic"])
        self.assertEqual(len(report["tasks"]), 1)
        task = report["tasks"][0]
        self.assertEqual(task["planned"], {"left": 3, "right": 3})
        self.assertEqual(task["known_pairs"], 3)
        self.assertEqual(task["counts"]["pass_pass"], 3)

    def test_exploratory_observations_stay_outside_scoring(self):
        data = read(RESULTS / "latency.json")
        self.assertFalse(data["scored"])
        self.assertEqual(digest(RESULTS / "latency.json"), "2e6a151a3ced2fb67da07076bdc6c2739b857b44b80fa2637f9009b7b4dc0a51")
        self.assertEqual(data["probe_sha256"], digest(ROOT / "evaluation/reset-latency.test.ts"))
        slot_ids = [r["run_id"] for r in read(TASK / "plan.json")["runs"]]
        self.assertEqual(list(data["runs"]), slot_ids)
        for row in read(RESULTS / "runs.json")["runs"]:
            self.assertEqual(len(row["first_pass"]["acceptance"]), 11)
            self.assertNotIn("latency.json", row["first_pass"]["evidence"])
        for observations in [*data["controls"].values(), *data["runs"].values()]:
            self.assertEqual([o["lag"] for o in observations], [0, 3, 250])
            self.assertTrue(all(o["before"] == "< 1 min left" for o in observations))


if __name__ == "__main__":
    unittest.main()
