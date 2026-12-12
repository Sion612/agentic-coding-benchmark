"""Exercise the prospective evaluator with synthetic fixtures only."""

import hashlib
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts" / "evaluate_runs.py"
EXAMPLE = ROOT / "evaluation" / "examples" / "synthetic"


class ProspectiveTests(unittest.TestCase):
    def setUp(self):
        tmp = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.base = shutil.copytree(EXAMPLE, tmp / "example")
        self.plan = json.loads((self.base / "plan.json").read_bytes())
        self.ledger = json.loads((self.base / "runs.json").read_bytes())
        self.records = self.ledger["runs"]

    def record_review(self, run, key):
        # Deliberate fixture changes also need independently tagged observations.
        task = self.plan["tasks"][run["task_id"]]
        phase = run[key]
        name = f"evidence/{run['run_id']}-{key}.review.json"
        original = phase["review_report"]
        phase["evidence"] = [name if path == original else path for path in phase["evidence"]]
        phase["evidence_sha256"].pop(original)
        phase["review_report"] = name
        decisions = {case: {"outcome": state, "reason": "Synthetic decision"}
                     for case, state in phase["acceptance"].items() if case not in task.get("machine_cases", [])}
        observation = {"task_id": run["task_id"], "run_id": run["run_id"], "phase": key,
                       "manual_decisions": decisions, "process_notes": "Synthetic observations"}
        for field in ("agent_claimed_complete", "continuation_prompts", "approval_replies", "clarification_replies"):
            observation[field] = phase[field]
        payload = json.dumps(observation).encode()
        (self.base / name).write_bytes(payload)
        phase["evidence_sha256"][name] = hashlib.sha256(payload).hexdigest()

    def evaluate(self, code=0, ledger_text=None):
        plan = self.base / "plan.json"
        runs = self.base / "runs.json"
        plan.write_text(json.dumps(self.plan), encoding="utf-8")
        runs.write_text(ledger_text or json.dumps(self.ledger), encoding="utf-8")
        result = subprocess.run(
            [sys.executable, "-B", "-X", "utf8", SCRIPT, plan, runs, "--json"],
            capture_output=True, encoding="utf-8", check=False,
        )
        self.assertEqual(result.returncode, code, result.stderr or result.stdout)
        if code == 2:
            self.assertNotIn("Traceback", result.stderr)
            return result.stderr
        report = json.loads(result.stdout)
        self.assertEqual(bool(report["issues"]), bool(code))
        return report

    def test_first_final_claims_and_known_denominators(self):
        report = self.evaluate()
        self.assertTrue(report["synthetic"])
        a, b = report["groups"]
        self.assertEqual((a["planned"], b["planned"]), (2, 1))
        self.assertEqual(a["first_pass"]["cases"], {
            "planned": 4, "pass": 3, "fail": 1, "unknown": 0, "unavailable": 0,
        })
        self.assertEqual(a["first_pass"]["claims"]["contradicted"], 1)
        self.assertEqual(a["first_pass"]["pass"], 1)
        self.assertEqual(a["final"]["pass"], 2)
        self.assertEqual(a["follow_up_changes"]["fail_to_pass"], 1)
        self.assertEqual(a["follow_up_changes"]["no_follow_up"], 1)
        self.assertEqual(a["first_pass"]["by_case"]["REGRESSION"]["fail"], 1)
        self.assertEqual(a["final"]["claims"]["unknown"], 1)
        self.assertEqual(a["final"]["interventions"]["continuation_prompts"]["runs_with"], 1)
        self.assertEqual(b["final"]["unknown"], 1)
        self.assertEqual(b["final"]["claims"]["unresolved"], 1)
        self.assertEqual(b["final"]["claims"]["contradicted"], 0)
        self.assertEqual(b["final"]["interventions"]["clarification_replies"], {
            "known_runs": 0, "total": None, "runs_with": None,
        })

    def test_same_condition_on_another_task_has_its_own_denominators(self):
        original = self.plan["tasks"]["synthetic-fix"]
        self.plan["tasks"]["synthetic-other"] = dict(original, cases=["ONLY"])
        slot = dict(self.plan["runs"][0], task_id="synthetic-other", run_id="extra")
        self.plan["runs"].append(slot)
        self.records.append(dict(self.records[2], **slot, first_pass=dict(
            self.records[2]["first_pass"], acceptance={"ONLY": "unknown"},
        )))
        self.records[-1]["first_pass"]["evidence_sha256"] = dict(self.records[-1]["first_pass"]["evidence_sha256"])
        self.record_review(self.records[-1], "first_pass")
        a, _, other = self.evaluate()["groups"]
        self.assertEqual(a["condition_id"], other["condition_id"])
        self.assertEqual(a["first_pass"]["cases"]["planned"], 4)
        self.assertEqual(other["first_pass"]["cases"]["planned"], 1)
        self.assertEqual(other["first_pass"]["unknown"], 1)

    def test_interventions_are_additive_and_separate_from_acceptance(self):
        self.records[0]["first_pass"].update(approval_replies=2, clarification_replies=None)
        self.records[2]["first_pass"]["agent_claimed_complete"] = False
        self.record_review(self.records[0], "first_pass")
        self.record_review(self.records[2], "first_pass")
        a = self.evaluate()["groups"][0]
        self.assertEqual(a["first_pass"]["interventions"]["approval_replies"]["total"], 2)
        self.assertEqual(a["final"]["interventions"]["approval_replies"]["total"], 3)
        self.assertEqual(a["final"]["interventions"]["clarification_replies"]["known_runs"], 1)
        self.assertEqual(a["final"]["claims"]["passed_without_claim"], 1)
        self.assertEqual(a["final"]["pass"], 2)

    def test_missing_duplicate_and_unplanned_runs_never_improve_rates(self):
        self.records.pop()
        self.records.extend([self.records[0], dict(self.records[1], run_id="extra", replicate=9)])
        report = self.evaluate(1)
        a, b = report["groups"]
        self.assertEqual(a["planned"], 2)
        self.assertEqual(a["states"]["duplicate"], 1)
        self.assertEqual(a["states"]["missing"], 1)
        self.assertEqual(a["final"]["unavailable"], 2)
        self.assertEqual(b["planned"], 1)
        self.assertIn("unplanned run extra", str(report["issues"]))
        self.records.clear()
        self.assertTrue(all(r["state"] == "missing" for r in self.evaluate(1)["runs"]))

    def test_duplicate_slot_with_another_id_and_wrong_prompt(self):
        self.records.append(dict(self.records[2], run_id="renamed"))
        self.records[1]["prompt_sha256"] = "0" * 64
        rows = self.evaluate(1)["runs"]
        self.assertEqual([r["state"] for r in rows], ["recorded", "invalid", "duplicate"])

    def test_duplicate_slot_without_valid_run_id_cannot_be_ignored(self):
        for invalid in ({}, {"run_id": "??"}, {"run_id": None}):
            with self.subTest(identity=invalid):
                row = dict(self.records[2])
                row.pop("run_id")
                row.update(invalid)
                self.records.append(row)
                group = self.evaluate(1)["groups"][0]
                self.assertEqual(group["states"]["duplicate"], 1)
                self.assertEqual(group["final"]["pass"], 1)
                self.assertEqual(group["final"]["unavailable"], 1)
                self.records.pop()

    def test_bad_identity_cannot_reassign_a_run(self):
        self.records[0]["condition_id"] = "unexpected"
        self.records[1]["replicate"] = True
        self.records[2] = None
        report = self.evaluate(1)
        self.assertEqual([r["state"] for r in report["runs"]], ["invalid", "invalid", "missing"])
        self.assertIn("identity differs", str(report["issues"]))

    def test_plan_and_dataset_must_agree(self):
        self.ledger["synthetic"] = False
        self.assertIn("differs from plan", self.evaluate(2))
        self.ledger["synthetic"] = True
        self.plan["runs"].append(dict(self.plan["runs"][0], run_id="copy"))
        self.assertIn("duplicate plan entry", self.evaluate(2))
        self.plan["runs"].pop()
        self.plan["tasks"]["synthetic-fix"]["cases"].append("FIX")
        self.assertIn("duplicate cases", self.evaluate(2))

    def test_duplicate_json_keys_cannot_overwrite_failed_checks(self):
        text = json.dumps(self.ledger).replace(
            '"REGRESSION": "fail"', '"REGRESSION": "fail", "REGRESSION": "pass"'
        )
        self.assertIn("duplicate JSON key", self.evaluate(2, text))

    def test_malformed_phases_do_not_turn_into_passes(self):
        for change in (
            {"approval_replies": True}, {"clarification_replies": -1},
            {"agent_claimed_complete": 1}, {"continuation_prompts": 1},
            {"acceptance": {"FIX": "pass"}},
            {"acceptance": {"FIX": "pass", "REGRESSION": "skipped"}},
        ):
            with self.subTest(change=change):
                original = self.records[2]["first_pass"]
                self.records[2]["first_pass"] = dict(original, **change)
                row = self.evaluate(1)["runs"][2]
                self.assertEqual(row["state"], "invalid")
                self.assertIsNone(row["first_pass"])
                self.assertIsNone(row["final"])
                self.records[2]["first_pass"] = original

    def test_missing_or_broken_follow_up_never_inherits_first_result(self):
        self.records[0]["follow_up"]["continuation_prompts"] = 0
        del self.records[2]["follow_up"]
        a = self.evaluate(1)["groups"][0]
        self.assertEqual(a["first_pass"]["pass"], 1)
        self.assertEqual(a["final"]["unavailable"], 2)

    def test_unverified_evidence_cannot_confirm_or_contradict_claims(self):
        self.records[0]["first_pass"]["evidence"] = []
        self.records[2]["first_pass"]["evidence"] = ["evidence/a2-first.txt", "absent"]
        a = self.evaluate(1)["groups"][0]
        self.assertEqual(a["states"]["unverified"], 2)
        self.assertEqual(a["first_pass"]["claims"]["contradicted"], 0)
        self.assertEqual(a["first_pass"]["pass"], 0)
        self.assertEqual(a["first_pass"]["fail"], 0)
        self.assertEqual(a["first_pass"]["unavailable"], 2)
        self.assertEqual(a["final"]["pass"], 1)

    def test_reject_escaping_empty_and_non_file_evidence(self):
        outside = self.base.parent / "outside"
        outside.write_text("synthetic", encoding="utf-8")
        (self.base / "empty").touch()
        for path in ("../outside", r"..\outside", str(outside), "C:/outside", "//host/path",
                     "evidence", "empty", "runs.json", "plan.json", "NUL", None):
            with self.subTest(path=path):
                self.records[2]["first_pass"]["evidence"] = [path]
                self.assertEqual(self.evaluate(1)["runs"][2]["state"], "unverified")

    def test_prompt_and_evidence_are_verified_against_actual_bytes(self):
        path = self.base / "evidence/a1-first.txt"
        path.write_bytes(b"Different file at a valid path")
        report = self.evaluate(1)
        self.assertIsNone(report["runs"][0]["first_pass"])
        self.assertEqual(report["runs"][0]["final"]["outcome"], "pass")
        self.assertIn("digest", str(report["issues"]))
        (self.base / "prompt.txt").write_bytes(b"Previously unrecorded prompt")
        self.assertIn("prompt", self.evaluate(2))

    def test_machine_evidence_cannot_be_overridden_or_reused_for_another_run(self):
        self.plan["tasks"]["synthetic-fix"]["machine_cases"] = ["FIX"]
        for record in self.records:
            for key in ("first_pass", "follow_up"):
                phase = record[key]
                if phase is None:
                    continue
                name = "evidence/" + record["run_id"] + "-" + key + ".json"
                report = {"task_id": record["task_id"], "run_id": record["run_id"], "phase": key,
                          "manual_review": ["REGRESSION"],
                          "acceptance": {"FIX": "pass", "REGRESSION": "unknown"}}
                data = json.dumps(report).encode()
                (self.base / name).write_bytes(data)
                phase["evidence"].append(name)
                phase.setdefault("evidence_sha256", {})[name] = hashlib.sha256(data).hexdigest()
                phase["machine_report"] = name
                self.record_review(record, key)
        self.assertEqual(self.evaluate()["groups"][0]["final"]["pass"], 2)
        self.records[2]["first_pass"]["acceptance"]["FIX"] = "fail"
        self.assertIsNone(self.evaluate(1)["runs"][2]["first_pass"])
        self.records[2]["first_pass"] = self.records[1]["first_pass"]
        self.assertIsNone(self.evaluate(1)["runs"][2]["final"])

    def test_review_must_bind_to_one_run_and_match_observed_decisions(self):
        phase = self.records[2]["first_pass"]
        other = self.records[0]["first_pass"]
        key = phase["review_report"]
        data = (self.base / other["review_report"]).read_bytes()
        (self.base / key).write_bytes(data)
        phase["evidence_sha256"][key] = hashlib.sha256(data).hexdigest()
        self.assertIn("wrong task, run or phase", str(self.evaluate(1)["issues"]))
        self.record_review(self.records[2], "first_pass")
        phase["approval_replies"] = 50
        self.assertIn("differs from ledger", str(self.evaluate(1)["issues"]))
        self.assertIsNone(self.evaluate(1)["runs"][2]["first_pass"])

    def test_reject_linked_directory(self):
        target = self.base.parent / "outside"
        target.mkdir()
        (target / "log.txt").write_text("synthetic", encoding="utf-8")
        if sys.platform == "win32":
            # A local junction works without the Windows symlink privilege.
            subprocess.run(
                ["powershell.exe", "-NoProfile", "-NonInteractive", "-Command",
                 "New-Item -ItemType Junction -Path link -Target "
                 "(Resolve-Path ../outside).Path -ErrorAction Stop | Out-Null"],
                cwd=self.base, check=True,
            )
        else:
            (self.base / "link").symlink_to(target, target_is_directory=True)
        self.assertTrue((self.base / "link/log.txt").is_file())
        self.records[2]["first_pass"]["evidence"] = ["link/log.txt"]
        self.assertEqual(self.evaluate(1)["runs"][2]["state"], "unverified")


if __name__ == "__main__":
    unittest.main()
