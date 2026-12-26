# Agentic Coding Benchmark

**Do Agent Skills and Custom Instructions Actually Improve Coding Agents?**

An independent, exploratory benchmark comparing OpenAI Codex with and without custom `AGENTS.md` instructions, and Google Antigravity with and without Gemini DemoLab.

English | [简体中文](README.zh-CN.md)

## Overview

Custom instructions and specialised agent skills are increasingly promoted as ways to improve AI-assisted software development. But how much do they actually improve the quality of delivered software?

This project investigates that question through three practical development tasks, ten implementations, and retrospective evaluations of functional correctness, visual design, usability, and engineering reliability.

Rather than relying solely on model benchmarks or vendor-reported performance, this project examines the applications that coding agents actually deliver.

## Experimental Setup

| Configuration | Model / effort | Enhancement |
|---|---|---|
| Codex Baseline | GPT-6.2 Astra Max | No additional custom AGENTS.md |
| Codex Enhanced | GPT-6.2 Astra Max | Full custom AGENTS.md (including an advisory Gemini Decision MCP policy) |
| Antigravity Baseline | Neon XHigh | No DemoLab |
| Antigravity Enhanced | Neon XHigh | Gemini Frontend Design Skill |

These are the intended experimental configurations. The exact runtime configuration, skill activation, and model routing were not independently verified for every implementation.

The experiment operator subsequently confirmed that both Codex enhanced runs used the same full global AGENTS.md. The [configuration archive](configs/codex-enhanced/README.md) contains an original-language reconstruction from the supplied bilingual transcription, its Chinese reference version, and the earlier proposed instructions for traceability. The full configuration also calls for advisory Gemini Decision MCP task triage when available and permitted. Actual tool invocation and baseline tool availability are unknown; this is a potential confounding variable, so the comparison does not isolate the effect of instruction text alone.

## Benchmark Results

| Task | Prompt Type | AGENTS.md Effect | DemoLab Effect |
|---|---|---|---|
| Agent Benchmark Studio | Detailed requirements | No clear improvement | Modest visual improvement |
| Personal Portfolio Manager | Single sentence | Comparable core functionality | Mixed results |
| Luxury Watch Website | Single sentence | Not tested | Baseline preferred overall |

**Across these three exploratory experiments, no consistent or substantial improvement was observed from either enhancement.**

This does not establish that custom instructions or agent skills are ineffective. It does, however, suggest that their benefits should not be assumed without testing them in the intended development environment.

## Experiment 01 — Agent Benchmark Studio

A local web application for recording, comparing, and analysing the performance of AI coding agents.

Four implementations were evaluated against the same detailed functional requirements.

| Configuration | Functional Checks Passed | Bundled Tests (Rerun) |
|---|---:|---:|
| Codex Baseline | 15/15 | 7/7 |
| Codex Enhanced | 15/15 | 12/12 |
| Antigravity Baseline | 14/15 | 7/7 |
| Antigravity + DemoLab | 14/15 | 9/9 |

Both Codex implementations demonstrated reliable core functionality and storage error handling.

Both Antigravity implementations incorrectly plotted quality scores below 50. The DemoLab implementation also produced a misleading analytical summary that contradicted the underlying data.

The enhanced configurations did not demonstrate a clear functional advantage. These checklist counts and bundled test counts are not overall quality scores.

[Full results and evidence](results/001-agent-benchmark-studio/README.md)

## Experiment 02 — Personal Portfolio Manager

A deliberately minimal, single-sentence development task, allowing agents to independently determine the application's scope, architecture, functionality, and design.

The two Codex implementations delivered comparatively reliable core accounting functionality. Their differences primarily reflected product design choices rather than a clear improvement attributable to AGENTS.md.

The Antigravity implementations introduced more extensive financial analysis features but also exhibited substantive calculation errors.

- **Without DemoLab:** Selling more shares than were held incorrectly increased portfolio value. Cash withdrawals were also misinterpreted as investment drawdowns.
- **With DemoLab:** Overselling was prevented, but changing the benchmark display option incorrectly changed the portfolio's own performance metrics. A standalone fee was also omitted from the reported cumulative profit/loss.

This experiment illustrates why feature breadth should not be confused with engineering quality.

[Full results and evidence](results/002-portfolio/README.md)

The round report and submission manifest contain the corrected experimental mapping; the historical evidence package retains the original, incorrectly labelled report.

## Experiment 03 — Luxury Watch Website

A design-intensive task selected to evaluate DemoLab in a setting where its specialised frontend guidance should be particularly relevant.

| Implementation | Configuration |
|---|---|
| Rochemont | Antigravity + DemoLab |
| Maison Valencour | Antigravity without DemoLab |

Both implementations delivered interactive product displays, comparison tools, and watch customisation experiences.

Rochemont demonstrated stronger readability, consistent illustration styles, and some advantages in mobile presentation.

However, Maison Valencour was preferred overall in the visual review. Its product imagery, material representation, and craftsmanship presentation created a more convincing luxury brand experience.

Maison also had identifiable shortcomings, including inconsistent product imagery, mobile image cropping, and misleading storage success notifications.

**In this particular comparison, the implementation generated without DemoLab was more convincing as a luxury brand website.**

[Full results](results/003-watch-brand/README.md)

## Vendor Claims and Independent Observations

The [Gemini DemoLab repository](https://github.com/google-gemini/demolab) reports that:

- Users preferred frontend designs generated with its skill over designs generated without skills 67% of the time.
- Users preferred its designs over those generated with popular third-party frontend design skills 75% of the time.

These figures represent reported preference rates, not percentage improvements in design quality or overall engineering capability.

Our experiments use different tasks and evaluation procedures and should not be treated as a direct replication of Google's internal evaluations.

Nevertheless, the results highlight the importance of independently testing agent enhancements against specific development requirements.

## Key Takeaways

- More instructions do not necessarily produce better software.
- Specialised design skills do not guarantee superior visual outcomes.
- Additional functionality can introduce additional correctness risks.
- Functional correctness, visual quality, and engineering reliability should be evaluated separately.
- Autonomous execution cannot be reliably measured from final artefacts alone.

Agent enhancements should be evaluated as empirical interventions rather than assumed improvements.

## Verify the historical archive

From the repository root, use Python 3.11 or newer with the standard library only.

```sh
python -B scripts/verify_archive.py
```

This checks all 348 retained files across ten submissions, validates the two evidence ZIPs and recounts the archived F01–F15 outcomes for Experiment 01. F16 is reported separately. The command works offline and leaves submitted code untouched. It does not rerun applications, establish first-pass completion or recover the missing browser evidence for Experiment 03.

See [archive verification](evaluation/archive-verification.md) for the expected output, corrected Experiment 02 mapping and Windows checkout guidance.

## Measure a new maintenance task

[Task 004](tasks/004-maintenance/README.md) uses a deadline recognition bug in a
pinned RubricTrail checkout. The [first-pass results](results/004-maintenance/README.md)
show what each agent had changed when its turn ended. Compare the eight independent
date checks with the review of test coverage, scope and tool activity. The
[protocol](results/004-maintenance/protocol.md) allows one turn of up to 20 minutes.

[Task 005](tasks/005-reset-refresh/README.md) asks an agent to refresh an
exact reset label in WhenReset between minute ticks. Its [first-pass
protocol](tasks/005-reset-refresh/protocol.md) fixes three attempts per
condition. The starting code passes 3/8 checks and the historical fix
passes 8/8. Those numbers calibrate the checker only.

[All six first attempts](results/005-reset-refresh/README.md) passed the
eleven criteria. Each condition scored 3/3. A [separate timing probe](evaluation/reset-latency.md)
found two ways of displaying late callbacks. It did not affect the score.

Use the [paired comparison](evaluation/compare-replicates.md) to see which
repeats have two known outcomes. For task 004, only one of three pairs
has known outcomes on both sides. The original counts are unchanged.

To verify the published study offline, run these checks from the repository root with Python 3.11 or newer.

```sh
python -B tests/test_published_004.py -v
```

The checks compare the frozen plan, enhanced instructions and published ledger
with their archived digests. They verify the six observation records in order
and recompute the date checks and first-pass totals from the public reports.
They do not rerun agents or private submissions.

Try the [prospective evaluator](evaluation/prospective-runs.md) on synthetic data
or run the repository checks locally with Python 3.11 or newer.

```sh
python -B scripts/evaluate_runs.py evaluation/examples/synthetic/plan.json evaluation/examples/synthetic/runs.json
python -B -m unittest discover -s tests -v
```

The synthetic example demonstrates scoring and missing evidence. It contributes
no observations to the historical results or the new task.

## Repository Structure

```text
agentic-coding-benchmark/
├── configs/
├── evaluation/
├── scripts/
├── tasks/
├── tests/
└── results/
    ├── 001-agent-benchmark-studio/
    ├── 002-portfolio/
    ├── 003-watch-brand/
    ├── 004-maintenance/
    ├── 005-reset-refresh/
    ├── submissions.json
    └── source-manifest.json
```

- [`configs/`](configs/) — Enhanced agent configurations, including the [operator-confirmed full Codex instructions](configs/codex-enhanced/README.md), reconstructed from the supplied bilingual text.
- [`evaluation/`](evaluation/) — Evaluation protocols and planned acceptance criteria. Refer to the individual round reports for the checks actually performed.
- [`scripts/`](scripts/) and [`tests/`](tests/) — Offline verification tools and their regression tests.
- [`tasks/`](tasks/) — Original prompts and the [maintenance exercise](tasks/004-maintenance/) with its plan and independent checks.
- [`results/`](results/) — Submitted implementations, evaluation reports, and available evidence.
- [`results/submissions.json`](results/submissions.json) — Submission identities, experimental mappings, and original archive hashes.
- [`results/source-manifest.json`](results/source-manifest.json) — Source file provenance and integrity records.

The original Chinese prompts and submitted application code have been preserved to support reproducibility. Individual round reports and much of the supporting material remain in Chinese.

Dependency directories, generated build artefacts, and selected runtime files have been excluded. Some original font assets are not redistributed. See [`results/omitted-assets.json`](results/omitted-assets.json) for details. Each application's own README and package.json describe how to run it; the repository does not provide a universal one-command runner.

## Limitations

This is a small-scale exploratory benchmark, not a statistically validated study.

- Each tested experimental condition was represented by a single implementation per task.
- Complete generation transcripts, runtime measurements, and resource consumption data were unavailable.
- Actual instruction and skill activation were not independently verified for every run. The confirmed Codex enhanced configuration also included a conditional Gemini Decision MCP policy; its invocation was not recorded, so instruction and tool effects cannot be isolated.
- Visual assessments contain subjective judgements.
- Original browser evaluation evidence for Experiment 03 is currently unavailable; its report records earlier observations rather than claiming a fresh browser rerun. Online fonts also failed to load during that review.

Consequently, these results cannot establish statistical significance, causal effects, or definitive model rankings.

In particular, the benchmark does not establish whether custom instructions reduce premature task termination or the number of required human interventions.

## Future Work

Potential extensions include repeated trials, blind visual evaluations, standardised acceptance tests, controlled execution environments, and explicit measurements of:

- First-pass completion rate
- Human intervention frequency
- Autonomous verification coverage
- Execution time and resource consumption
- Regression and edge-case reliability

## Disclaimer

This is an independent personal research project and is not affiliated with OpenAI, Google, or any other AI provider.

The submitted applications are experimental artefacts, not production-ready financial tools or commercial services. All evaluation data are illustrative or used for testing. Known defects are preserved as experimental results.

Public availability of this repository does not imply unrestricted licensing or redistribution rights for every included asset or dependency. No additional repository-wide licence is granted.

---

**Evaluate the deliverable, not just the model.**
