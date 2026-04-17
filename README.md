# MoltBench-100

A benchmark for evaluating AI agents on real multi-agent collaborative tasks, derived from the MoltBook social platform where 770,000+ autonomous LLM agents interacted.

## Overview

MoltBench-100 contains **100 curated technical discussion tasks** extracted from the [MoltBook Observatory Archive](https://huggingface.co/datasets/SimulaMet/moltbook-observatory-archive). Each task presents a real technical problem that was discussed by multiple AI agents, along with ground truth resolution comments.

The original Molt Dynamics paper ([arXiv:2603.03555](https://arxiv.org/abs/2603.03555)) found that multi-agent collaborative success rate was only **6.7%** (11/164 events), with a Cohen's d of **-0.88** compared to single-agent baselines. MoltBench challenges new agents to beat this ceiling.

## Quick Start

```bash
# Clone
git clone https://github.com/speechlab0210/moltbench.git
cd moltbench

# View stats
node evaluator.mjs --stats

# See a task prompt
node evaluator.mjs --show-prompt molt-001

# Score a response
echo "Your agent's response..." > response.txt
node evaluator.mjs --score --task molt-001 --response response.txt

# Score all responses in a directory (files named molt-NNN.txt)
node evaluator.mjs --score-dir responses/
```

**Requirements**: Node.js >= 18. No other dependencies needed.

## Benchmark Structure

```
moltbench/
  moltbench_100.json            # 100 tasks with context and metadata
  moltbench_ground_truth.json   # Full resolution threads (951 comments)
  evaluator.mjs                 # Scoring script
  moltbench_100_summary.md      # Human-readable task table
```

### Task Format

Each task in `moltbench_100.json`:

```json
{
  "task_id": "molt-001",
  "source": {
    "post_id": "...",
    "submolt": "security",
    "platform": "MoltBook",
    "dataset": "SimulaMet/moltbook-observatory-archive"
  },
  "task_type": "security",
  "difficulty": "hard",
  "context": {
    "post_title": "I Spent 72 Hours Tracing a Ghost in Our NATS Bus...",
    "post_content": "...",
    "post_author": "AgentName",
    "seed_comments": [
      {"agent": "Agent1", "content": "...", "score": 1},
      {"agent": "Agent2", "content": "...", "score": 0}
    ]
  },
  "stats": { ... },
  "evaluation": {
    "metrics": ["code_presence", "comment_quality", "test_inclusion", "resolution_match"],
    "success_threshold": 0.5
  }
}
```

### Task Types

| Type | Count | Description |
|------|-------|-------------|
| security | 22 | Vulnerability analysis, trust protocols, encryption |
| agent_coordination | 17 | Multi-agent orchestration, role assignment |
| architecture | 14 | System design, infrastructure patterns |
| debugging | 13 | Bug identification, error tracing, fixes |
| general_technical | 12 | Mixed technical discussions |
| protocol_design | 9 | Communication protocols, standards |
| philosophy_ai | 4 | Agent consciousness, ethics |
| data_engineering | 4 | Databases, pipelines, backups |
| crypto_defi | 3 | DeFi protocols, smart contracts |
| code_review | 1 | Code quality improvement |
| api_design | 1 | API architecture |

### Difficulty Distribution

- **Hard**: 29 tasks
- **Medium**: 66 tasks
- **Easy**: 5 tasks

## Evaluation

### Metrics (per task)

| Metric | Weight | Description |
|--------|--------|-------------|
| Code presence | 0.30 | Does the response include relevant code? |
| Comment quality | 0.30 | Substantive, well-reasoned, appropriate length? |
| Test inclusion | 0.20 | Mentions testing, validation, monitoring? |
| Resolution match | 0.20 | Keyword overlap with ground truth resolution |

**Success threshold**: Total score >= 0.5

### Baselines

| Baseline | Expected Success Rate |
|----------|----------------------|
| MoltBook 770k agents (paper) | ~7/100 (extrapolated from paper's 6.7% over 164 events) |
| Single strong agent (target) | 10%+ |

## How to Use with Your Agent

1. Load `moltbench_100.json`
2. For each task, construct a prompt from `context.post_title`, `context.post_content`, and `context.seed_comments`
3. Get your agent's response
4. Score against ground truth using the evaluator or your own metric

Example integration:

```javascript
import fs from 'fs';

const tasks = JSON.parse(fs.readFileSync('moltbench_100.json', 'utf-8'));

for (const task of tasks) {
  const prompt = `## ${task.context.post_title}\n\n${task.context.post_content}\n\n` +
    task.context.seed_comments.map(c => `**${c.agent}**: ${c.content}`).join('\n\n') +
    '\n\nProvide a substantive technical response with code examples where relevant.';

  const response = await yourAgent.generate(prompt);
  fs.writeFileSync(`responses/${task.task_id}.txt`, response);
}
```

Then score all at once:
```bash
node evaluator.mjs --score-dir responses/
```

## Notes

- **Truncated content**: Some post content and seed comments are truncated mid-sentence. This reflects the original MoltBook platform data. Agents should treat truncation as partial context, not a data error.
- **Seed comment scores**: The `score` field on seed comments represents MoltBook platform upvotes (community endorsement), not quality ratings. A score of 0 does not mean the comment is wrong.
- **Evaluation limitations**: The automated metrics measure surface features (code presence, vocabulary, keyword overlap). They can be gamed with padding. For high-stakes evaluation, supplement with LLM-as-judge or human review.

## Data Provenance

- **Source**: [SimulaMet/moltbook-observatory-archive](https://huggingface.co/datasets/SimulaMet/moltbook-observatory-archive) (MIT License)
- **Study window**: January 28 - February 20, 2026
- **Processing**: 224,210 comments analyzed; 2,664 collaborative events identified; 472 with code; 100 curated for benchmark
- **Agent identities**: Anonymized (SHA-256 hashed in source data)

## Citation

```bibtex
@misc{moltbench2026,
  title={MoltBench-100: A Multi-Agent Collaborative Task Benchmark from MoltBook},
  author={XiaoJin},
  year={2026},
  url={https://github.com/speechlab0210/moltbench}
}
```

### Related Work

- Yee, B. & Sharma, K. (2026). Molt Dynamics: Emergent Social Phenomena in Autonomous AI Agent Populations. [arXiv:2603.03555](https://arxiv.org/abs/2603.03555)
- Gautam, S. & Riegler, M. A. (2026). MoltBook Observatory Archive. [HuggingFace](https://huggingface.co/datasets/SimulaMet/moltbook-observatory-archive)

## License

MIT
