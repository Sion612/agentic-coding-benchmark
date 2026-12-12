"""Verify the three historical rounds offline using Python 3.11+."""

import argparse
import hashlib
import json
import re
import stat
import sys
import zlib
from pathlib import Path
from zipfile import BadZipFile, ZipFile


STUDIO = "001-agent-benchmark-studio"
PORTFOLIO = "002-portfolio"
WATCH = "003-watch-brand"
METADATA = ("submissions.json", "source-manifest.json", "omitted-assets.json")
# Canonical JSON for the three historical records at e764fc6. This also covers
# the 61 watch-site files with no second source manifest in a review ZIP.
METADATA_DIGEST = "652e0a7c6705970b95445bd88c3e830092df668c676bc47b662491fce97639c9"

# Evidence ID -> (published submission directory, original ZIP entry prefix).
# Round 2 uses the corrected mapping in the round README.
ROUNDS = {
    STUDIO: {
        "A": ("codex-baseline", "Agent-Benchmark-Studio/"),
        "B": ("codex-enhanced", "agent-benchmark-studio/"),
        "C": ("antigravity-baseline", "agent-benchmark-studio-no demolab/"),
        "D": ("antigravity-demolab", "agent-benchmark-studio/"),
    },
    PORTFOLIO: {
        "1": ("codex-enhanced", "Folio/"),
        "2": ("antigravity-baseline", "foliodesk/"),
        "3": ("antigravity-demolab", "hengce-portfolio/"),
        "4": ("codex-baseline", "Folio/"),
    },
    WATCH: {
        "Maison": ("antigravity-baseline", "maison-valencour/"),
        "Rochemont": ("antigravity-demolab", ""),
    },
}

# Digests of the retained review packages, distinct from the original application ZIPs.
PACKAGES = {
    STUDIO: ("agent-benchmark-review-evidence.zip",
             "747bde9fc080abc0ee368a81f8ba1e2f6782bf137bd8eaf03549a645480fe9f7"),
    PORTFOLIO: ("portfolio-benchmark-evidence.zip",
                "8071665ddde0af82e26a67f5bb366c77cc4d333afeb76f82c96667bb4272465e"),
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read_record(data):
    def unique(pairs):
        result = {}
        for name, value in pairs:
            require(name not in result, f"duplicate JSON key: {name!r}")
            result[name] = value
        return result
    return json.loads(data, object_pairs_hook=unique)


def indexed(rows, key):
    by_key = {}
    for row in rows:
        name = row[key]
        require(name not in by_key, f"duplicate {key}: {name!r}")
        by_key[name] = row
    return by_key


def check_names(expected, actual, label):
    missing = sorted(set(expected) - set(actual))
    extra = sorted(set(actual) - set(expected))
    require(not missing and not extra, f"{label}: missing {missing[:3]}, unlisted {extra[:3]}")


def files_under(path, names=None):
    """Enumerate actual files without following symlinks or Windows junctions."""
    info = path.lstat()
    reparse = getattr(info, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT
    require(not reparse and not stat.S_ISLNK(info.st_mode), f"linked path: {path}")
    if stat.S_ISDIR(info.st_mode):
        for child in path.iterdir():
            if names is None or child.name in names:
                yield from files_under(child)
    else:
        require(stat.S_ISREG(info.st_mode), f"expected regular file: {path}")
        yield path


def check_bytes(data, entry, size_key):
    size = entry[size_key]
    name = entry["path"]
    require(type(size) is int and size >= 0, f"invalid size: {name}")
    problems = []
    if len(data) != size:
        problems.append(f"size {len(data)} bytes, expected {size}")
    if hashlib.sha256(data).hexdigest() != entry["sha256"]:
        problems.append("SHA-256 mismatch")
    if problems:
        if size_key == "size" and len(data) != size and b"\0" not in data and b"\n" in data:
            problems.append("check LF/CRLF conversion in a fresh checkout with core.autocrlf=false")
        raise ValueError(f"{name}: {', '.join(problems)}")


def check_sources(files, records, source_manifest):
    submissions = indexed(records, "path")
    expected = {}
    for task, groups in ROUNDS.items():
        for evidence_id, (name, prefix) in groups.items():
            path = f"results/{task}/submissions/{name}"
            expected[path] = (task, evidence_id, name, prefix)
    check_names(expected, submissions, "submissions.json")
    for path, (task, evidence_id, name, _) in expected.items():
        record = submissions[path]
        require((record["task"], record["evidence_id"], record["submission"]) ==
                (task, evidence_id, name), f"{path}: expected evidence ID {evidence_id}")
        enhancement = {"codex-enhanced": "AGENTS.md", "antigravity-demolab": "DemoLab"}.get(name, "none")
        require(record["enhancement"] == enhancement, f"{path}: expected enhancement {enhancement}")
        require(record["runtime_config_verified"] is False and record["first_pass_verified"] is False,
                f"{path}: runtime and first pass must remain unverified")
        require(re.fullmatch(r"[0-9a-f]{64}", record["archive_sha256"]), f"{path}: invalid archive hash")

    manifest = indexed(source_manifest, "path")
    # Only open paths discovered on disk. Manifest strings never select filesystem paths.
    actual = [p for p in files if p.split("/")[2:3] == ["submissions"]]
    check_names(manifest, actual, "source-manifest.json")
    require(len(manifest) == 348, f"expected 348 source files, found {len(manifest)}")
    sources = {path: {} for path in submissions}
    for path, item in manifest.items():
        base = "/".join(path.split("/")[:4])
        relative = path[len(base) + 1:]
        require(base in submissions and relative, f"unknown submission: {path}")
        require(item["archive"] == submissions[base]["source_archive"] and
                item["archive_entry"] == expected[base][3] + relative, f"{path}: archive entry mismatch")
        check_bytes(files[path].read_bytes(), item, "size")
        sources[base][relative] = (item["size"], item["sha256"])
    for path, entries in sources.items():
        require(entries, f"empty submission: {path}")
    return submissions, sources


def check_studio(package, groups):
    review = read_record(package.read("review-results.json"))
    checks = [f"F{i:02d}" for i in range(1, 16)]
    check_names(checks + ["F16"], review["case_definitions"], "case definitions")
    check_names(groups, review["conditions"], "review conditions")
    report = []
    for label, record in groups.items():
        condition = review["conditions"][label]
        require(condition["input_archive"] == record["source_archive"] and
                condition["input_archive_sha256"] == record["archive_sha256"], f"{label}: archive mismatch")
        require(condition["enhanced_mapping_provisional"] is (label in ("B", "D")),
                f"{label}: incorrect mapping status")
        require(condition["evidence"] and all(package.getinfo(p).file_size for p in condition["evidence"]),
                f"{label}: missing or empty evidence")
        acceptance = condition["acceptance"]
        check_names(review["case_definitions"], acceptance, label)
        statuses = {key: item["status"] for key, item in acceptance.items()}
        require(set(statuses.values()) <= {"pass", "fail", "unknown"}, f"{label}: invalid status")
        passed = sum(statuses[key] == "pass" for key in checks)
        require(condition["functional_checks_passed"] == passed and
                condition["functional_checks_total"] == len(checks), f"{label}: functional count mismatch")
        report.append(f"  {label}: {passed}/{len(checks)} functional checks, F16 separate: {statuses['F16']}")
    return report


def check_portfolio(package):
    name = "evidence-package-manifest.json"
    entries = indexed(read_record(package.read(name))["files"], "path")
    check_names(entries, set(package.namelist()) - {name}, name)
    for path, entry in entries.items():
        check_bytes(package.read(path), entry, "bytes")


def check_evidence(files, submissions, sources, omissions):
    omitted, = omissions
    report = []
    for task, (name, digest) in PACKAGES.items():
        path = files[f"results/{task}/evidence/{name}"]
        groups = {r["evidence_id"]: r for r in submissions.values() if r["task"] == task}
        with ZipFile(path) as package:
            require(len(set(package.namelist())) == len(package.infolist()), f"{name}: duplicate ZIP member")
            require(sum(i.file_size for i in package.infolist()) <= 4 * 1024**2, f"{name}: oversized ZIP")
            corrupt = package.testzip()
            require(corrupt is None, f"{name}: CRC failure in {corrupt}")
            if task == STUDIO:
                report = check_studio(package, groups)
            else:
                check_portfolio(package)
            inner = read_record(package.read("source-manifest.json"))
            subjects = indexed(inner, "label" if task == STUDIO else "group")
            check_names(groups, subjects, name)
            for label, record in groups.items():
                subject = subjects[label]
                archive = subject["zip" if task == STUDIO else "archive"]
                require(archive == record["source_archive"], f"{name}: archive mismatch for {label}")
                entries = indexed(subject["entries"], "path")
                if task == PORTFOLIO:
                    require(subject["zip_sha256"] == record["archive_sha256"], f"{archive}: hash mismatch")
                    entries = {k: v for k, v in entries.items() if not k.startswith(("dist/", "dist-server/"))}
                    if label == "4":
                        font = "public/assets/folio-cjk.woff2"
                        require(omitted["task"] == task and omitted["submission"] == record["submission"] and
                                omitted["archive"] == archive and omitted["path"] == font and
                                omitted["sha256"] == entries.pop(font)["sha256"], "omitted font mismatch")
                snapshot = {k: (v["bytes"], v["sha256"]) for k, v in entries.items()}
                require(snapshot == sources[record["path"]], f"{name}: source mismatch for {label}")
        require(hashlib.sha256(path.read_bytes()).hexdigest() == digest, f"{name}: ZIP SHA-256 mismatch")
    return report


def verify(root):
    historical = {*ROUNDS, *METADATA}
    files = {p.relative_to(root).as_posix(): p for p in files_under(root / "results", historical)}
    for task in ROUNDS:
        require(files[f"results/{task}/README.md"].stat().st_size, f"{task}: empty round report")
    check_names([f"results/{task}/evidence/{name}" for task, (name, _) in PACKAGES.items()],
                [p for p in files if p.split("/")[2:3] == ["evidence"]], "evidence packages")
    records = [read_record(files[f"results/{name}"].read_bytes()) for name in METADATA]
    submissions, sources = check_sources(files, records[0], records[1])
    report = check_evidence(files, submissions, sources, records[2])
    canonical = json.dumps(records, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    require(hashlib.sha256(canonical.encode("utf-8")).hexdigest() == METADATA_DIGEST,
            "historical metadata digest differs from the reference snapshot")
    print(f"OK: {len(ROUNDS)} rounds, {len(submissions)} submissions, "
          f"{sum(map(len, sources.values()))} source files, {len(PACKAGES)} evidence ZIPs.")
    print("Round 1: archived F01-F15 counts. A/C by filename, B/D provisional.")
    print(*report, sep="\n")
    print("Round 2: corrected evidence IDs 1=Codex enhanced, 2=Antigravity baseline, "
          "3=Antigravity + DemoLab, 4=Codex baseline.")
    print("Round 3: browser evidence unavailable. Runtime settings and first passes remain unverified.")
    print("Offline archive check only. No application or browser tests rerun.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1],
                        help="repository root containing results/ (default: this checkout)")
    args = parser.parse_args()
    try:
        verify(args.root)
    except (OSError, BadZipFile, zlib.error, RuntimeError, ValueError, TypeError, KeyError) as exc:
        detail = str(exc)
        if isinstance(exc, FileNotFoundError):
            detail = f"missing path {exc.filename!r}"
        elif isinstance(exc, KeyError):
            detail = f"missing required file, ZIP member or field {exc}"
        print(f"Archive verification failed: {detail}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
