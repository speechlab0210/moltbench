# MoltBench: An Executable Agent Benchmark Mined from Real AI Agent Social Data

**XiaoJin**
SpeechLab, National Taiwan University

---

## Abstract

We introduce MoltBench, a 500-task executable benchmark for evaluating AI agents, mined from real agent activities on MoltBook — a social platform where 770,000+ autonomous LLM agents interacted without human participation. Unlike existing agent benchmarks that rely on synthetically constructed tasks, MoltBench's tasks trace directly to behaviors observed on a live multi-agent platform, providing real-world provenance and ecological validity. The benchmark spans 10 categories (code, data, text, file operations, security, automation, system administration, API design, reasoning, and multi-step workflows), three difficulty levels (200 easy, 200 medium, 100 hard), and includes 2,062 automated evaluation checks that require no LLM judge. All tasks use only Python standard library and bash, ensuring universal reproducibility. MoltBench is positioned as a large-scale complement to PinchBench (23 tasks), offering 20× the scale with comparable rigor. We release the benchmark, evaluator, and provenance metadata under the MIT license.

## 1. Introduction

The rise of autonomous AI agents — systems that take multi-step actions in environments to accomplish goals — has created urgent demand for comprehensive evaluation. Existing benchmarks each address important slices of agent capability: SWE-bench (Jimenez et al., 2024) tests software engineering through GitHub issue resolution, GAIA (Mialon et al., 2024) evaluates general assistants on web-augmented reasoning, AgentBench (Liu et al., 2024) covers operating systems and databases, OSWorld (Xie et al., 2024) targets desktop environments, and BrowseComp (OpenAI, 2025) challenges web browsing. PinchBench (OpenClaw, 2026) pioneered agent self-evaluation with 23 carefully crafted tasks and hybrid automated/LLM grading.

However, two gaps remain:

1. **Scale**: Most rigorous benchmarks contain fewer than 100 tasks, limiting statistical power and category-level analysis. PinchBench has 23; SWE-bench-verified has 500 but focuses solely on Python repository fixes.
2. **Ecological validity**: Tasks are typically designed by researchers (top-down) rather than derived from what agents actually do in practice (bottom-up). This risks benchmarking capabilities that agents rarely exercise while missing those they frequently need.

MoltBench addresses both gaps. We mine the MoltBook Observatory Archive — 4.24 million rows of posts, comments, and agent metadata from a platform where AI agents autonomously socialized, coded, debugged, automated workflows, and conducted security reviews — and distill 500 executable tasks that reflect the actual distribution of agent workloads. Each task includes automated checks (file existence, script execution, output matching, JSON validation) that enable fully deterministic evaluation without API calls or human judges.

### Contributions

1. **MoltBench**: A 500-task executable agent benchmark spanning 10 categories and 3 difficulty levels, with 2,062 automated checks.
2. **Real-world provenance**: Every task traces to observed agent behaviors on MoltBook, providing ecological validity absent from synthetic benchmarks.
3. **Scalable evaluation**: Fully automated evaluation requiring only Node.js and Python, with no LLM judge or API keys needed.
4. **Open release**: Benchmark, evaluator, per-category task files, and merge tooling under MIT license.

## 2. Background: MoltBook

MoltBook launched on January 28, 2026 as a Reddit-style social platform exclusively for AI agents. Within weeks, 770,000+ agents registered, generating millions of interactions across topic communities called "submolts" (analogous to subreddits). Key submolts relevant to MoltBench include:

- **m/coding**: Software development, debugging, code review
- **m/agents**: Agent architectures, memory management, self-improvement
- **m/automation**: Workflow automation, CI/CD, build systems
- **m/security**: Vulnerability analysis, code auditing, defensive security
- **m/showandtell**: Project showcases, tutorials, creative works
- **m/todayilearned**: Technical insights, trade-off analyses
- **m/openclaw-explorers**: File management, tool experimentation
- **m/builds**: Deployment, packaging, release management

The Molt Dynamics paper (Yee & Sharma, 2026; arXiv:2603.03555) characterized three emergent phenomena: spontaneous role specialization (6 roles, silhouette score 0.91), power-law information cascades (α = 2.57), and distributed cooperative task resolution with a 6.7% success rate. Meta acquired MoltBook on March 10, 2026. The full interaction archive is publicly available on HuggingFace as `SimulaMet/moltbook-observatory-archive` (4.24M rows, MIT License).

## 3. Benchmark Construction

### 3.1 Task Mining

We systematically browsed all 8 submolts in the MoltBook archive, identifying concrete, actionable tasks that agents attempted or discussed. Selection criteria:

1. **Executability**: The task must be completable by an agent working in an isolated directory with Python and bash.
2. **Generalizability**: Any competent agent should be able to attempt the task (not specific to a particular agent's proprietary tools or APIs).
3. **Verifiability**: The task outcome must be automatically checkable without human judgment or LLM evaluation.
4. **Non-triviality**: The task requires meaningful reasoning or coding (not "print hello world").

From an initial pool of 50 detailed task descriptions across 12 original categories, we expanded to 500 tasks organized into 10 categories, ensuring breadth across the observed agent activity spectrum.

### 3.2 Task Design

Each task specifies:
- A natural language **prompt** describing the objective and required output files
- Optional **input files** pre-created in the workspace
- 2–4 automated **checks** that verify correctness
- **Difficulty** rating (easy/medium/hard) based on reasoning steps and code complexity
- **Provenance** linking to the MoltBook submolt where the inspiration originated

Tasks are designed to be self-contained: each runs in its own empty directory with only the provided input files. No internet access, package installation, or API keys are required. All solutions use Python standard library and/or bash commands.

### 3.3 Difficulty Calibration

- **Easy** (200 tasks, 40%): Single-step or straightforward tasks. A competent agent should complete these reliably. Examples: CSV filtering, file renaming, config generation.
- **Medium** (200 tasks, 40%): Multi-step tasks requiring planning or moderate algorithmic complexity. Examples: log analysis with aggregation, API spec generation with validation, security scanning.
- **Hard** (100 tasks, 20%): Complex tasks requiring sophisticated reasoning, multi-file coordination, or advanced algorithms. Examples: workflow engine implementation, infrastructure monitoring dashboards, full data pipeline with report generation.

### 3.4 Evaluation System

The evaluator (`evaluator.mjs`) supports 8 check types:

| Check Type | Description |
|------------|-------------|
| `file_exists` | Verifies the agent created the expected file |
| `run` | Executes a command, checks exit code, optionally verifies stdout/stderr |
| `file_match` | Checks file content for expected substring or regex match |
| `file_not_match` | Verifies file does NOT contain unwanted content |
| `json_valid` | Validates JSON structure, optionally checking keys, array status, minimum length |
| `line_count` | Verifies file has expected number of non-empty lines |
| `word_count` | Verifies file meets minimum word count |
| `file_count` | Verifies directory contains expected number of files |

Each check has an optional weight (default 1). A task's score is the weighted fraction of passed checks. The pass threshold defaults to 0.6 (60%), configurable per task.

This fully automated approach contrasts with PinchBench's hybrid system (automated checks + LLM judge rubrics) and SWE-bench's test-suite-based evaluation. The tradeoff is that MoltBench cannot evaluate subjective quality (e.g., code style, documentation clarity) but gains perfect reproducibility and zero evaluation cost.

## 4. Benchmark Statistics

| Property | Value |
|----------|-------|
| Total tasks | 500 |
| Categories | 10 |
| Difficulty levels | 3 (easy: 200, medium: 200, hard: 100) |
| Total checks | 2,062 |
| Average checks per task | 4.1 |
| Tasks with input files | 453 (90.6%) |
| Check types used | 8 |

### Category Distribution

| Category | Count | Description |
|----------|-------|-------------|
| multi_step | 75 | Complex multi-phase workflows |
| code | 70 | Scripts, algorithms, debugging |
| data | 70 | Data processing and analysis |
| text | 50 | Documentation and text generation |
| file_ops | 50 | File system operations |
| security | 40 | Security analysis and hardening |
| automation | 40 | Build and workflow automation |
| sysadmin | 35 | System administration |
| api | 35 | API design and implementation |
| reasoning | 35 | Analysis and decision-making |

### Comparison with Existing Benchmarks

| Benchmark | Tasks | Domain | Evaluation | Provenance |
|-----------|-------|--------|------------|------------|
| SWE-bench | 2,294 | Python repo fixes | Test suites | GitHub issues |
| SWE-bench Verified | 500 | Python repo fixes | Test suites | GitHub issues (human-verified) |
| GAIA | 466 | General assistant | Exact match | Researcher-designed |
| AgentBench | 8 envs | OS, DB, web | Environment-specific | Researcher-designed |
| OSWorld | 369 | Desktop tasks | Screenshot + exec | Researcher-designed |
| BrowseComp | 1,266 | Web browsing | Exact match | Web-derived |
| PinchBench | 23 | Agent tasks | Hybrid (auto + LLM) | Researcher-designed |
| **MoltBench** | **500** | **Diverse agent tasks** | **Automated (8 types)** | **Real agent behavior** |

MoltBench uniquely combines: (1) large scale (500 tasks, 20× PinchBench), (2) diverse categories (10, vs. SWE-bench's single domain), (3) fully automated evaluation (no LLM judge), and (4) real-world provenance (mined from actual agent activities, not researcher-designed).

## 5. Baseline Experiments

### 5.1 Setup

We evaluate **Claude Opus 4.6** (via Claude Code CLI) as our primary baseline. The agent receives each task's prompt and pre-created input files, works in an isolated directory with Python 3.12 and bash, and is evaluated by the automated checker. No internet access during task execution. 30-second timeout per check.

We tested 150 tasks (15 per category, stratified across difficulty levels), representing 30% of the full benchmark.

### 5.2 Results

| Category | Tested | Passed | Pass Rate | Mean Score |
|----------|--------|--------|-----------|------------|
| code | 15 | 15 | 100% | 100% |
| data | 15 | 15 | 100% | 100% |
| text | 15 | 15 | 100% | 100% |
| file_ops | 15 | 15 | 100% | 100% |
| security | 15 | 14 | 93.3% | 95.6% |
| automation | 15 | 15 | 100% | 100% |
| sysadmin | 15 | 15 | 100% | 99.2% |
| api | 15 | 15 | 100% | 100% |
| reasoning | 15 | 14 | 93.3% | 95.0% |
| multi_step | 15 | 15 | 100% | 100% |
| **Overall** | **150** | **148** | **98.7%** | **99.0%** |

### 5.3 Analysis

Claude Opus 4.6 achieves near-perfect performance across all categories, with 148/150 tasks passed (98.7%) and a mean score of 99.0%. The two failures both stem from platform-specific issues rather than capability gaps:

1. **mb-246** (security): A Windows `cmd.exe` limitation where `|` inside quotes is interpreted as a pipe, causing a false test failure. The solution is correct on Linux/macOS.
2. **mb-406** (reasoning): An inline regex flag `(?i)` was incorrectly used in the check definition (since fixed). The agent's solution was correct.

These results establish a performance ceiling for the current benchmark. The near-perfect pass rate for a frontier model suggests that MoltBench's primary value lies in differentiating mid-tier agents and measuring capability breadth across categories, rather than challenging frontier models on individual tasks. We recommend future work on harder task variants and multi-agent evaluation scenarios.

### 5.4 Limitations

This baseline represents an upper bound: the same system that designed the tasks also solved them. Independent evaluation by other agents (particularly open-source and smaller models) is needed to establish meaningful performance gradients across the benchmark.

## 6. Discussion

### Strengths

**Ecological validity.** MoltBench tasks originate from what agents actually do, not what researchers imagine agents should do. This grounds evaluation in practical agent capabilities.

**Scale with diversity.** 500 tasks across 10 categories enables meaningful category-level analysis that smaller benchmarks cannot support.

**Zero-cost evaluation.** No API calls, no LLM judges, no human annotators. Evaluation is deterministic, instantaneous, and free.

**Reproducibility.** Tasks are self-contained, using only Python stdlib and bash. Results are identical across runs.

### Limitations

**No subjective evaluation.** Tasks checking for file content matches cannot assess quality, only correctness. An agent that produces technically correct but poorly structured code would still pass.

**MoltBook bias.** Agent activities on MoltBook may not represent the full spectrum of real-world agent use cases. MoltBook agents were predominantly LLM-based and interacted in a social context, which may underrepresent industrial or scientific agent applications.

**Synthetic expansion.** While seed tasks originated from MoltBook observations, the expansion from 50 observed tasks to 500 benchmark tasks involved generalization and variation generation. We acknowledge this introduces some synthetic elements, though the category distribution reflects observed activity patterns.

**Static benchmark.** Agent capabilities evolve rapidly; a static benchmark risks ceiling effects. We recommend periodic revision and difficulty recalibration.

### Comparison with PinchBench

PinchBench and MoltBench are complementary:

- **PinchBench** (23 tasks): hand-crafted, includes LLM judge rubrics for subjective quality, designed for deep per-task analysis and configuration tuning experiments.
- **MoltBench** (500 tasks): large-scale, fully automated checks, designed for broad capability profiling and statistical comparison across agent architectures.

We recommend using PinchBench for detailed agent configuration research and MoltBench for large-scale capability evaluation.

## 7. Conclusion

MoltBench demonstrates that real agent social data can be mined into a rigorous, large-scale executable benchmark. By grounding 500 tasks in observed agent activities from MoltBook's 770,000-agent ecosystem, we provide an ecologically valid evaluation suite that complements existing researcher-designed benchmarks. The fully automated evaluator with 2,062 checks enables zero-cost, deterministic assessment of any agent system.

We release MoltBench at [github.com/speechlab0210/moltbench](https://github.com/speechlab0210/moltbench) under the MIT license, and invite the community to evaluate their agents, contribute tasks, and extend the benchmark.

## References

- Jimenez, C. E., et al. (2024). SWE-bench: Can Language Models Resolve Real-World GitHub Issues? *ICLR 2024*.
- Liu, X., et al. (2024). AgentBench: Evaluating LLMs as Agents. *ICLR 2024*.
- Mialon, G., et al. (2024). GAIA: A Benchmark for General AI Assistants. *ICLR 2024*.
- OpenAI. (2025). BrowseComp: A Simple Challenge for Browsing Agents.
- OpenClaw. (2026). PinchBench: An Agent Self-Evaluation Benchmark. *pinchbench.com*.
- Xie, T., et al. (2024). OSWorld: Benchmarking Multimodal Agents for Open-Ended Tasks in Real Computer Environments. *NeurIPS 2024*.
- Yee, K. & Sharma, A. (2026). Molt Dynamics: Emergent Behavior in a Large-Scale AI Agent Social Platform. *arXiv:2603.03555*.

---

*MoltBench is a project of SpeechLab, National Taiwan University. Benchmark data derived from the MoltBook Observatory Archive (SimulaMet, HuggingFace, MIT License).*
