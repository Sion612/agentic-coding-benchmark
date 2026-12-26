"""Check the published Task 004 archive offline, without running the submissions."""

import hashlib
import json
import subprocess
import sys
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
TASK = ROOT / "tasks/004-maintenance"
RESULTS = ROOT / "results/004-maintenance"


class PublishedTask004Tests(unittest.TestCase):
    def test_frozen_inputs_and_published_ledger(self):
        # The protocol at facbf608 pins the plan and instructions. The plan
        # pins the prompt. The ledger at 78e2f81 pins all 18 evidence files.
        for path, digest in (
            (TASK / "plan.json", "623a789fe934021f6344ba499340a885bd856d77b487e48bc3201153eb7a8054"),
            (ROOT / "configs/codex-enhanced/AGENTS.md",
             "a229630ff0a15e90f831a2e5c65e429a81bf7bd4733b68aacf9d78b85bb43adb"),
            (RESULTS / "runs.json", "84950c3dd70303a1e0111115327f2e539dde0042fc42bae10e26188ebf8faf0e"),
        ):
            with self.subTest(path=path.relative_to(ROOT)):
                self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(), digest)

    def test_observations_follow_the_planned_order(self):
        plan = json.loads((TASK / "plan.json").read_bytes())
        runs = json.loads((RESULTS / "runs.json").read_bytes())["runs"]
        self.assertEqual([r["run_id"] for r in runs], [r["run_id"] for r in plan["runs"]])
        sources = {"codex-baseline": ["project"], "codex-enhanced": ["project", "archived user"]}
        for run in runs:
            with self.subTest(run=run["run_id"]):
                task = plan["tasks"][run["task_id"]]
                self.assertIsNone(run["follow_up"])
                name = f"evidence/{run['run_id']}.observations.json"
                self.assertIn(name, run["first_pass"]["evidence"])
                observation = json.loads((RESULTS / name).read_bytes())
                self.assertEqual(observation["run_id"], run["run_id"])
                self.assertEqual(observation["phase"], "first_pass")
                self.assertEqual(observation["received_prompt_sha256"], run["prompt_sha256"])
                self.assertEqual(observation["head_before_and_after"], task["base_commit"])
                self.assertEqual(observation["instruction_sources"], sources[run["condition_id"]])

    def test_recompute_published_first_passes(self):
        result = subprocess.run(
            [sys.executable, "-B", "-X", "utf8", ROOT / "scripts/evaluate_runs.py",
             TASK / "plan.json", RESULTS / "runs.json", "--json"],
            capture_output=True, encoding="utf-8", check=False,
        )
        self.assertTrue(result.stdout, result.stderr)
        report = json.loads(result.stdout)
        self.assertEqual(result.returncode, 0, report["issues"])
        self.assertFalse(report["synthetic"])
        groups = {g["condition_id"]: g for g in report["groups"]}
        for condition, expected in (("codex-baseline", (2, 0, 1)), ("codex-enhanced", (0, 2, 1))):
            with self.subTest(condition=condition):
                group = groups[condition]
                self.assertEqual(group["states"]["recorded"], 3)
                first = group["first_pass"]
                self.assertEqual((first["pass"], first["fail"], first["unknown"]), expected)
                for n in range(1, 9):
                    self.assertEqual(first["by_case"][f"D{n:02}"]["pass"], group["planned"])


if __name__ == "__main__":
    unittest.main()
