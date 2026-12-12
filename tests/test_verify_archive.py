"""CLI checks against the committed archive and disposable copies."""

import hashlib
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile


ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts" / "verify_archive.py"
STUDIO = "results/001-agent-benchmark-studio"
PORTFOLIO = "results/002-portfolio"


def verify(*args):
    return subprocess.run(
        [sys.executable, "-B", "-X", "utf8", str(SCRIPT), *args],
        capture_output=True, encoding="utf-8", check=False,
    )


def write_package(path, members):
    with ZipFile(path, "w", ZIP_DEFLATED) as package:
        for name, data in members.items():
            package.writestr(name, data)


class VerifyArchiveTests(unittest.TestCase):
    def copy_archive(self):
        root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        shutil.copytree(ROOT / "results", root / "results", symlinks=True)
        return root

    def assert_rejected(self, root, *messages):
        result = verify("--root", root)
        self.assertEqual(result.returncode, 1)
        self.assertIn("Archive verification failed", result.stderr)
        for message in messages:
            self.assertIn(message, result.stderr)
        self.assertNotIn("OK:", result.stdout)

    def test_real_archive_and_limits(self):
        result = verify()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("3 rounds, 10 submissions, 348 source files, 2 evidence ZIPs", result.stdout)
        for label, count, status in (
            ("A", 15, "pass"), ("B", 15, "unknown"), ("C", 14, "unknown"), ("D", 14, "unknown")
        ):
            self.assertIn(f"{label}: {count}/15 functional checks, F16 separate: {status}", result.stdout)
        self.assertIn("B/D provisional", result.stdout)
        self.assertIn("browser evidence unavailable", result.stdout)

    def test_same_size_edit_and_line_endings(self):
        root = self.copy_archive()
        path = root / STUDIO / "submissions/codex-baseline/README.md"
        data = path.read_bytes()
        path.write_bytes(bytes([data[0] ^ 1]) + data[1:])
        self.assert_rejected(root, "SHA-256 mismatch")
        path.write_bytes(data.replace(b"\n", b"\r\n"))
        self.assert_rejected(root, "core.autocrlf=false")

    def test_missing_and_unlisted_file(self):
        root = self.copy_archive()
        path = root / STUDIO / "submissions/codex-baseline/README.md"
        path.rename(path.with_name("unlisted.md"))
        self.assert_rejected(root, "README.md", "unlisted.md")

    def test_changed_source_and_matching_manifest_disagree_with_original_snapshot(self):
        root = self.copy_archive()
        path = root / "results/source-manifest.json"
        entries = json.loads(path.read_bytes())
        target = f"{STUDIO}/submissions/codex-baseline/README.md"
        row = next(item for item in entries if item["path"] == target)
        changed = (root / target).read_bytes() + b"x"
        (root / target).write_bytes(changed)
        row.update(size=len(changed), sha256=hashlib.sha256(changed).hexdigest())
        path.write_text(json.dumps(entries), encoding="utf-8")
        self.assert_rejected(root, "source mismatch for A")

    def test_new_round_ignored_but_unregistered_historical_submission_rejected(self):
        root = self.copy_archive()
        new = root / "results/004-example/submissions/extra"
        new.mkdir(parents=True)
        (new / "run.txt").write_bytes(b"future trial")
        result = verify("--root", root)
        self.assertEqual(result.returncode, 0, result.stderr)
        new.rename(root / STUDIO / "submissions/extra")
        self.assert_rejected(root, "submissions/extra/run.txt")

    def test_duplicate_and_external_manifest_paths(self):
        root = self.copy_archive()
        path = root / "results/source-manifest.json"
        entries = json.loads(path.read_bytes())
        entries[0]["path"] = entries[1]["path"]
        path.write_text(json.dumps(entries), encoding="utf-8")
        self.assert_rejected(root, "duplicate path")
        entries[0]["path"] = "../outside.txt"
        path.write_text(json.dumps(entries), encoding="utf-8")
        self.assert_rejected(root, "missing ['../outside.txt']")

    def test_corrected_portfolio_mapping(self):
        root = self.copy_archive()
        path = root / "results/submissions.json"
        records = json.loads(path.read_bytes())
        for row in records:
            if row["task"] == "002-portfolio" and row["evidence_id"] == "1":
                row["evidence_id"] = "4"
        path.write_text(json.dumps(records), encoding="utf-8")
        self.assert_rejected(root, "expected evidence ID 1")

    def test_watch_snapshot_is_pinned_even_if_the_source_and_manifest_are_edited_together(self):
        root = self.copy_archive()
        path = root / "results/source-manifest.json"
        entries = json.loads(path.read_bytes())
        row = next(item for item in entries if item["path"].startswith("results/003-watch-brand/"))
        target = root / row["path"]
        changed = target.read_bytes() + b"changed"
        target.write_bytes(changed)
        row.update(size=len(changed), sha256=hashlib.sha256(changed).hexdigest())
        path.write_text(json.dumps(entries), encoding="utf-8")
        self.assert_rejected(root, "historical metadata digest")

    def test_ambiguous_json_cannot_silently_replace_a_mapping(self):
        root = self.copy_archive()
        path = root / "results/submissions.json"
        original = path.read_text(encoding="utf-8")
        path.write_text(original.replace('"evidence_id": "A"', '"evidence_id": "D", "evidence_id": "A"', 1),
                        encoding="utf-8")
        self.assert_rejected(root, "duplicate JSON key")

    def test_crc_failure(self):
        root = self.copy_archive()
        path = root / STUDIO / "evidence/agent-benchmark-review-evidence.zip"
        data = bytearray(path.read_bytes())
        # Change the CRC in the first central directory entry, leaving the payload intact.
        data[data.index(b"PK\x01\x02") + 16] ^= 1
        path.write_bytes(data)
        self.assert_rejected(root, "CRC failure")

    def test_studio_count_does_not_include_f16_or_trust_total(self):
        root = self.copy_archive()
        path = root / STUDIO / "evidence/agent-benchmark-review-evidence.zip"
        with ZipFile(path) as package:
            members = {p: package.read(p) for p in package.namelist()}
        review = json.loads(members["review-results.json"])
        review["conditions"]["C"]["acceptance"]["F13"]["status"] = "pass"
        members["review-results.json"] = json.dumps(review)
        write_package(path, members)
        self.assert_rejected(root, "C: functional count mismatch")

    def test_repacked_portfolio_with_valid_crc_but_changed_evidence(self):
        root = self.copy_archive()
        path = root / PORTFOLIO / "evidence/portfolio-benchmark-evidence.zip"
        with ZipFile(path) as package:
            members = {p: package.read(p) for p in package.namelist()}
        members["evidence/2-results.json"] += b" "
        write_package(path, members)
        self.assert_rejected(root, "evidence/2-results.json: size")


if __name__ == "__main__":
    unittest.main()
