# Verify the historical archive

Run this command from the repository root with Python 3.11 or newer. It uses only the standard library, reads local files and inspects ZIP members in memory. It never installs dependencies, extracts archives to disk or runs submitted applications or evaluator scripts.

```sh
python -B scripts/verify_archive.py
```

Use `py -3.11 -B scripts/verify_archive.py` on Windows if Python is available through the launcher. To inspect a second copy, pass `--root PATH` with the directory containing `results/`.

The first line of a successful run is

```text
OK: 3 rounds, 10 submissions, 348 source files, 2 evidence ZIPs.
```

The command exits with code `0` on success, `1` on a verification or file error, and `2` for invalid command-line arguments. Errors go to standard error. A failed check leaves the archive unchanged.

## What gets checked

The verifier covers the three historical round directories and the shared [submission records](../results/submissions.json), [source manifest](../results/source-manifest.json) and [omitted assets](../results/omitted-assets.json). It ignores later round directories.

- The verifier pins one SHA-256 digest for the three metadata records from commit
  `e764fc6f23d7f49fca4d1f074365413deaddfbca`. It serialises the records in the order
  above as a JSON array with sorted object keys, compact separators and UTF-8.
  Formatting changes to this JSON do not affect the digest. Duplicate keys fail.
  Updating a retained file and its entry in the manifest together still fails.
- All ten submission paths and evidence IDs must match the round mappings. The three round reports must be present and nonempty. Runtime and first-pass verification flags must remain false.
- Every retained file under each historical `submissions/` tree must have exactly one manifest path with matching archive name, original entry path, byte count and SHA-256. Missing and unlisted files fail verification, including locally generated dependencies or build outputs. Linked files and directories are rejected.
- Both review ZIPs must match the SHA-256 digests recorded in the [verifier](../scripts/verify_archive.py). Each member is checked for CRC errors. The verifier compares the embedded source manifests with the 127 retained files from Round 1 and 160 from Round 2. Round 2 excludes generated `dist/` and `dist-server/` entries and checks the documented omission of `public/assets/folio-cjk.woff2`. Its internal package manifest covers the other 119 members by size and SHA-256.

## How to interpret the output

[Round 1](../results/001-agent-benchmark-studio/README.md) records retrospective checks of the submitted applications. The verifier reads `review-results.json`, checks its evidence references and counts only `pass` outcomes for F01–F15. It compares the counts and denominator with the recorded totals. [F16](acceptance.md) concerns original delivery evidence and stays separate.

| Evidence ID | F01–F15 | F16 | Mapping basis |
|---|---:|---|---|
| A | 15/15 | pass | Filename |
| B | 15/15 | unknown | Provisional |
| C | 14/15 | unknown | Filename |
| D | 14/15 | unknown | Provisional |

[Round 2](../results/002-portfolio/README.md) uses the corrected mapping by original evidence ID. ID 1 is Codex enhanced, 2 is Antigravity baseline, 3 is Antigravity with DemoLab and 4 is Codex baseline. The old labels in the archived review are superseded.

[Round 3](../results/003-watch-brand/README.md) has 61 retained files covered by the repository manifest. Original browser logs and screenshots are unavailable. There is no second source manifest for this round.

These checks establish internal consistency within a trusted checkout. Original submission ZIPs are absent, so their recorded hashes cannot be recomputed. The command cannot authenticate the repository itself, independently verify runtime settings or measure first-pass completion. It produces no quality score.

## Troubleshooting and tests

The manifest preserves original bytes, including mixed line endings. [Git attributes](../.gitattributes) disable text conversion for the retained submissions and evidence ZIPs. Existing copies may already have been converted on Windows. Inspect `git ls-files --eol -- results` and use a fresh checkout with `core.autocrlf=false` if conversion occurred. For example, to check the historical data from a separate local clone while preserving your working tree, run

```sh
git clone -c core.autocrlf=false . ../benchmark-byte-check
python -B scripts/verify_archive.py --root ../benchmark-byte-check
```

To exercise the real archive and tampered temporary copies, run

```sh
python -B -m unittest discover -s tests -p test_verify_archive.py -v
```
