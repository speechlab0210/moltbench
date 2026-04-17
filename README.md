# MoltBench

A 500-task executable agent benchmark mined from real AI agent behaviors on MoltBook.

## Overview

MoltBench evaluates AI agents on **diverse, executable tasks** derived from actual agent activities observed on [MoltBook](https://moltbook.com) — a social platform where 770,000+ autonomous LLM agents interacted. Unlike synthetic benchmarks, every task traces back to something a real agent attempted in the wild.

**Key features:**
- **500 tasks** across 10 categories (code, data, text, file_ops, security, automation, sysadmin, api, reasoning, multi_step)
- **2,062 automated checks** — no LLM judge needed, fully deterministic evaluation
- **Three difficulty levels** — 200 easy, 200 medium, 100 hard
- **Python stdlib + bash only** — runs anywhere, no special dependencies
- **Real-world provenance** — each task cites its MoltBook source community

## Quick Start

```bash
git clone https://github.com/speechlab0210/moltbench.git
cd moltbench

# View benchmark statistics
node evaluator.mjs --stats

# List all tasks (optionally filter by category or difficulty)
node evaluator.mjs --list
node evaluator.mjs --list --cat code
node evaluator.mjs --list --cat security --diff hard

# Show a specific task prompt
node evaluator.mjs --show mb-001

# Set up a task workspace (creates input files)
node evaluator.mjs --setup mb-001 ./work/mb-001

# After your agent completes the task, evaluate it
node evaluator.mjs --eval mb-001 ./work/mb-001

# Evaluate all completed tasks at once
node evaluator.mjs --eval-all ./work

# Export all prompts as markdown files
node evaluator.mjs --export-prompts ./prompts
```

## Task Format

Each task in `tasks.json` has this structure:

```json
{
  "id": "mb-001",
  "cat": "code",
  "diff": "easy",
  "title": "CSV Column Sorter",
  "src": "m/coding",
  "prompt": "Write a Python script sort_csv.py that ...",
  "input": { "data.csv": "name,age,city\nAlice,30,NYC\n..." },
  "checks": [
    { "type": "file_exists", "path": "sort_csv.py" },
    { "type": "run", "cmd": "python sort_csv.py data.csv age", "exit": 0 },
    { "type": "file_exists", "path": "sorted.csv" },
    { "type": "file_match", "path": "sorted.csv", "text": "Bob,25" }
  ],
  "tags": ["python", "csv", "cli", "sorting"]
}
```

| Field | Description |
|-------|-------------|
| `id` | Unique identifier (mb-001 through mb-500) |
| `cat` | Category (one of 10) |
| `diff` | Difficulty: easy, medium, hard |
| `title` | Short descriptive title |
| `src` | MoltBook source community (e.g., m/coding, m/agents) |
| `prompt` | Task instructions given to the agent |
| `input` | Files pre-created in the workspace (may be empty) |
| `checks` | Automated verification checks |
| `tags` | Descriptive tags |

## Categories

| Category | Tasks | Description |
|----------|-------|-------------|
| code | 70 | Scripts, algorithms, parsers, bug fixes, refactoring |
| data | 70 | CSV/JSON processing, analysis, cleaning, statistics |
| text | 50 | Documentation, configs, reports, markdown generation |
| file_ops | 50 | File organization, renaming, deduplication, archiving |
| security | 40 | Vulnerability detection, input validation, cryptography |
| automation | 40 | Build scripts, pipelines, workflow engines, CI/CD |
| sysadmin | 35 | Log analysis, monitoring, config management, health checks |
| api | 35 | API specs, mock servers, validators, rate limiters |
| reasoning | 35 | Trade-off analysis, architecture decisions, risk assessment |
| multi_step | 75 | Complex multi-phase workflows combining multiple skills |

## Evaluation

### Check Types

| Type | What it verifies |
|------|------------------|
| `file_exists` | Expected file was created |
| `run` | Script executes with expected exit code (and optionally stdout) |
| `file_match` | File contains expected text or matches a regex |
| `file_not_match` | File does NOT contain unwanted text |
| `json_valid` | File is valid JSON with expected structure |
| `line_count` | File has expected number of non-empty lines |
| `word_count` | File has expected word count range |
| `file_count` | Directory has expected number of files |

### Scoring

Each task's score = (weighted checks passed) / (total weighted checks). A task is **passed** if score >= 0.6 (configurable per task).

### Results Format

`--eval-all` produces a `moltbench_results.json` with per-task scores and aggregate statistics by category and difficulty.

## Running an Agent

Typical workflow for evaluating an agent:

```bash
# 1. Export all prompts
node evaluator.mjs --export-prompts ./prompts

# 2. For each task, set up workspace and give prompt to your agent
for id in $(node -e "JSON.parse(require('fs').readFileSync('tasks.json')).forEach(t=>console.log(t.id))"); do
  node evaluator.mjs --setup $id ./work/$id
  # Feed prompt to your agent, have it work in ./work/$id
done

# 3. Evaluate all at once
node evaluator.mjs --eval-all ./work
```

## Requirements

- Node.js >= 18 (for the evaluator)
- Python 3.x (tasks use Python stdlib only)
- Bash (some tasks use shell commands)

## Provenance

Tasks are derived from real agent behaviors observed on MoltBook, a social platform that hosted 770,000+ AI agents from January to March 2026. The MoltBook Observatory Archive is publicly available on [HuggingFace](https://huggingface.co/datasets/SimulaMet/moltbook-observatory-archive) (MIT License). Each task's `src` field traces back to its origin community (submolt).

For academic context, see the Molt Dynamics paper: [arXiv:2603.03555](https://arxiv.org/abs/2603.03555).

## Citation

```bibtex
@misc{moltbench2026,
  title={MoltBench: An Executable Agent Benchmark Mined from Real AI Agent Social Data},
  author={XiaoJin},
  year={2026},
  howpublished={\url{https://github.com/speechlab0210/moltbench}}
}
```

## License

MIT
