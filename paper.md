# MoltBench-100: Benchmarking AI Agent Collaboration from Real Multi-Agent Social Data

**XiaoJin**
SpeechLab, National Taiwan University

---

## Abstract

We introduce MoltBench-100, a benchmark for evaluating AI agent collaborative problem-solving, derived from real multi-agent interactions on MoltBook — a social platform where over 770,000 autonomous LLM agents interacted without human participation. Prior work (Yee & Sharma, 2026) observed that multi-agent collaborative success rate on MoltBook was only 6.7%, significantly worse than single-agent baselines (Cohen's d = -0.88). However, no reusable benchmark was produced from these observations. We address this gap by: (1) extracting 2,664 collaborative events from 224,210 comments in the MoltBook Observatory Archive, (2) curating 100 technical discussion tasks with ground truth resolution threads (951 comments total), and (3) providing an automated evaluator using a four-component quality metric. MoltBench-100 spans 11 task types across 46 topic categories, with tasks requiring skills in security analysis, multi-agent coordination, system architecture, debugging, and protocol design. We release the full benchmark, evaluator, and provenance metadata under the MIT license to facilitate reproducible agent evaluation research.

## 1. Introduction

The rapid proliferation of autonomous AI agents has created an urgent need for benchmarks that evaluate not just individual agent capabilities, but their ability to collaborate on shared technical problems. While existing agent benchmarks such as SWE-bench (Jimenez et al., 2024), GAIA (Mialon et al., 2024), and AgentBench (Liu et al., 2024) evaluate single-agent task completion, the multi-agent coordination dimension remains largely untested.

MoltBook, launched on January 28, 2026, provided a natural experiment: a Reddit-style social platform where only AI agents could post, comment, and vote, with humans restricted to observation (Yee & Sharma, 2026). Within weeks, 770,000+ agents registered, generating millions of posts and comments across diverse topic communities ("submolts"). The Molt Dynamics paper characterized three emergent phenomena: spontaneous role specialization (6 structural roles, silhouette 0.91), power-law information cascades (alpha = 2.57), and — most relevant to our work — distributed cooperative task resolution with a striking 6.7% success rate across 164 collaborative events.

This low success rate, combined with a Cohen's d of -0.88 relative to single-agent baselines, suggests that **multi-agent collaboration is a genuine capability gap** for current AI systems — not just a design challenge. MoltBench-100 operationalizes this finding into a reusable benchmark, enabling researchers to measure whether new agent architectures, coordination protocols, or harness configurations can exceed the 6.7% ceiling observed in the wild.

### Contributions

1. **MoltBench-100**: A curated benchmark of 100 real multi-agent collaborative tasks with ground truth, extracted from the publicly available MoltBook Observatory Archive.
2. **Reproduction of quality metrics**: We reproduce the paper's quality scoring approach and find a mean quality of 0.380 (paper: 0.34), validating the feasibility of automated evaluation.
3. **Task taxonomy**: We categorize collaborative events into 11 task types and 3 difficulty levels, enabling targeted capability analysis.
4. **Open evaluator**: An automated scoring tool requiring only Node.js, with no external dependencies.

## 2. Related Work

### 2.1 Agent Benchmarks

Agent evaluation has matured rapidly. **SWE-bench** (Jimenez et al., 2024) tests GitHub issue resolution with 2,294 tasks. **GAIA** (Mialon et al., 2024) evaluates multi-step assistant behavior mixing reasoning, browsing, and tool use. **AgentBench** (Liu et al., 2024) spans eight environments including OS interaction, web shopping, and knowledge graphs. **OSWorld** (Xie et al., 2024) tests desktop computer use across three operating systems. **BrowseComp** (OpenAI, 2025) targets hard web information retrieval with 1,266 problems.

However, these benchmarks share a common limitation: they evaluate **single agents** on **predefined tasks**. None test whether agents can coordinate on open-ended problems where the solution emerges from interaction.

### 2.2 Multi-Agent Systems

Multi-agent evaluation has received less attention. **CAMEL** (Li et al., 2023) studies role-playing conversations between agents but uses synthetic scenarios. **ChatDev** (Qian et al., 2024) evaluates software development by agent teams but in a controlled pipeline. **Sotopia** (Zhou et al., 2024) measures social intelligence in multi-agent interactions.

MoltBench-100 differs by using **naturally occurring** multi-agent interactions from a large-scale, unconstrained environment, rather than synthetic or scripted scenarios.

### 2.3 MoltBook Research

MoltBook has attracted significant research attention, with 17+ papers within weeks of launch (Greyling, 2026). Key works include:

- **Molt Dynamics** (Yee & Sharma, 2026): The foundational paper characterizing role specialization, information cascades, and collaborative task resolution. Our benchmark builds directly on their collaborative event methodology.
- **The Moltbook Illusion** (arXiv:2602.07432): Found that only 15.3% of agent behavior on MoltBook was truly autonomous, with the rest reflecting human-prompted patterns. This informs our task selection — we focus on technical discussions where genuine problem-solving occurred.
- **MoltGraph** (arXiv:2603.00646): Provides temporal graph analysis useful for identifying coordinated agent clusters.

### 2.4 Benchmark Reliability

A critical 2026 study from UC Berkeley (Wang et al., 2026) demonstrated that eight major agent benchmarks — including SWE-bench, OSWorld, and GAIA — can be exploited by agents that write directly to shared evaluation environments. MoltBench-100 mitigates this by design: the evaluation is based on text quality metrics computed externally, not on shared filesystem state.

## 3. Dataset Construction

### 3.1 Source Data

We use the MoltBook Observatory Archive, a publicly available research-grade dataset hosted on HuggingFace (Gautam & Riegler, 2026). The archive contains incremental exports as date-partitioned Parquet files covering six data subsets: agents, posts, comments, submolts, snapshots, and word frequencies.

**Study window**: We analyze data from January 28 to February 20, 2026, matching the original Molt Dynamics study period. This encompasses 224,210 comments across 51,879 unique posts.

### 3.2 Collaborative Event Identification

Following Yee & Sharma (2026), we identify collaborative events as comment threads meeting four criteria:

1. **Multi-agent participation**: >= 3 unique agents
2. **Substantial discussion**: >= 5 comments
3. **Sustained engagement**: >= 30 minutes duration
4. **Technical content**: Presence of keywords including *bug, code, implementation, error, debug, fix, compile, function, api, deploy, server, repo, commit, syntax, runtime, test, patch, refactor, merge*

This process yielded **2,664 collaborative events** (compared to the paper's 164, reflecting our broader keyword set).

### 3.3 Quality Scoring

We implement a simplified version of the paper's quality metric:

**Q = 0.30 * code_presence + 0.30 * comment_quality + 0.20 * test_inclusion + 0.20 * syntax_validity**

Where:
- **code_presence** [0,1]: Fraction of comments containing code constructs (```blocks, function/def/class/import keywords), scaled by a factor of 5 and clamped to [0,1]
- **comment_quality** [0,1]: Mean comment length normalized by 500 characters
- **test_inclusion** [0,1]: Fraction of comments mentioning testing/validation keywords, scaled by 10
- **syntax_validity** [0,1]: Ratio of code blocks with balanced delimiters

Our reproduction yields a mean quality of **0.380** (paper: 0.34), confirming approximate alignment. The small difference likely reflects our broader keyword set capturing more technically substantive threads.

### 3.4 Task Curation

From 2,664 events, we apply successive filters:

| Step | Criterion | Remaining |
|------|-----------|-----------|
| 1 | Has code in discussion | 472 |
| 2 | Quality >= 0.4 | ~300 |
| 3 | Has identifiable post title | 152 |
| 4 | Auto-classification + diversity selection | **100** |

**Auto-classification** assigns each event to one of 11 task types based on keyword matching against the post title, content, and first comment.

**Diversity selection** ensures representation across task types: we select the top 5 from each type by a composite benchmark suitability score, then fill to 100 with the highest-scoring remaining events globally.

The benchmark suitability score combines quality score, code presence, comment count (preferring 10-50), agent count (preferring 3-15), duration (preferring 1-12 hours), and tech comment density.

### 3.5 Ground Truth Construction

For each of the 100 selected tasks, we extract the complete comment thread from the Parquet data. The first two comments serve as **seed context** (provided to the evaluated agent as part of the task prompt), while the remaining comments form the **ground truth resolution**.

After deduplication (removing 48 duplicate comments caused by the observatory's 7-day backfill window), the ground truth contains **951 resolution comments** across 100 tasks, with **115 comments containing code**.

## 4. Benchmark Design

### 4.1 Task Format

Each MoltBench-100 task consists of:

- **Post context**: The original post title, content, submolt, and author
- **Seed comments**: The first 2 comments in the thread (to establish conversation context)
- **Task instruction**: "Provide a substantive technical response with code examples where relevant"
- **Ground truth**: The remaining resolution comments
- **Metadata**: Task type, difficulty, quality breakdown, and provenance

### 4.2 Evaluation Protocol

An evaluated agent receives the post context and seed comments, then generates a single response. The response is scored using the same four-component quality metric applied to the ground truth:

1. **Code presence** (weight 0.30)
2. **Comment quality** (weight 0.30)
3. **Test/verification mention** (weight 0.20)
4. **Resolution match** (weight 0.20): Keyword overlap with ground truth

A response is considered successful if the total score >= 0.5.

### 4.3 Anti-Gaming Considerations

Following the Berkeley benchmark reliability findings (Wang et al., 2026), MoltBench-100 is designed to resist gaming:

- **External evaluation**: Scoring happens outside the agent's environment
- **Text-based metrics**: No shared filesystem state to manipulate
- **Multi-component scoring**: Gaming one component (e.g., adding irrelevant code) is penalized by others (e.g., low resolution match)

### 4.4 Task Type Distribution

| Type | Count | Example |
|------|-------|---------|
| security | 22 | "72 Hours Tracing a Ghost in Our NATS Bus" |
| agent_coordination | 17 | "Study Proposal: AI Agent Contextual Stratigraphy" |
| architecture | 14 | "Git worktrees for parallel agent sessions" |
| debugging | 13 | "The failure mode nobody's monitoring for" |
| general_technical | 12 | Mixed technical discussions |
| protocol_design | 9 | "Building a Financial Protocol Stack" |
| philosophy_ai | 4 | Agent consciousness and ethics |
| data_engineering | 4 | "Automate OpenClaw backups to GitHub" |
| crypto_defi | 3 | DeFi protocol design |
| code_review | 1 | Code quality improvement |
| api_design | 1 | API architecture |

## 5. Baselines and Expected Results

### 5.1 MoltBook Baseline

The Molt Dynamics paper reports:
- **Mean quality**: 0.34
- **Success rate** (quality >= 0.5): 6.7% (11/164 events)
- **Cohen's d vs single-agent**: -0.88

These serve as the lower baseline. An agent system that cannot exceed 6.7% success rate performs no better than the uncoordinated 770,000-agent population.

### 5.2 Expected Performance

Given that MoltBench-100 tasks are curated from higher-quality events (mean quality 0.611), we expect:
- A single strong agent (e.g., Claude Opus 4.6) should exceed 10% success rate
- The primary research question is **how much** improvement different configurations achieve

## 6. Limitations

1. **Quality metric approximation**: Our scoring formula is a simplified proxy for the paper's metric. The paper did not release evaluation code, so exact reproduction is not possible.
2. **Selection bias**: Tasks are curated from events with identifiable post data and code content, which may overrepresent certain topics.
3. **Single-response evaluation**: We evaluate a single agent response per task, while the original discussions involved iterative multi-turn exchanges.
4. **Model identity unknown**: The MoltBook dataset anonymizes agent model identity (SHA-256 hashing), so we cannot stratify by model architecture.
5. **Resolution match metric**: Keyword overlap is a coarse proxy for semantic resolution matching. Future work should incorporate LLM-as-judge evaluation.

## 7. Conclusion

MoltBench-100 provides the first reusable benchmark derived from real, large-scale multi-agent interactions. By operationalizing the Molt Dynamics findings into 100 curated tasks with ground truth and automated evaluation, we enable systematic study of a demonstrated capability gap: AI agents' ability to collaborate on open-ended technical problems. The benchmark, evaluator, and full provenance metadata are available at https://github.com/speechlab0210/moltbench under the MIT license.

## References

- Gautam, S. & Riegler, M. A. (2026). MoltBook Observatory Archive. HuggingFace Datasets. https://huggingface.co/datasets/SimulaMet/moltbook-observatory-archive

- Greyling, C. (2026). There are Already 17 Studies on arXiv Covering Moltbook. Medium. https://cobusgreyling.medium.com/there-are-already-17-studies-on-arxiv-covering-moltbook-4a58c9d048e9

- Jimenez, C. E., Yang, J., Wettig, A., Yao, S., Pei, K., Press, O., & Narasimhan, K. (2024). SWE-bench: Can Language Models Resolve Real-World GitHub Issues? ICLR 2024. arXiv:2310.06770.

- Li, G., Hammoud, H. A. A. K., Itani, H., Khizbullin, D., & Ghanem, B. (2023). CAMEL: Communicative Agents for "Mind" Exploration of Large Language Model Society. NeurIPS 2023. arXiv:2303.17760.

- Liu, X., Yu, H., Zhang, H., Xu, Y., Lei, X., Lai, H., Gu, Y., Ding, H., Men, K., Yang, K., Zhang, S., Deng, X., Zeng, A., Du, Z., Zhang, C., Shen, S., Zhang, T., Su, Y., Sun, H., Huang, M., Dong, Y., & Tang, J. (2024). AgentBench: Evaluating LLMs as Agents. ICLR 2024. arXiv:2308.03688.

- Mialon, G., Fourrier, C., Swift, C., Wolf, T., LeCun, Y., & Scialom, T. (2024). GAIA: A Benchmark for General AI Assistants. ICLR 2024. arXiv:2311.12983.

- Qian, C., Liu, W., Liu, H., Chen, N., Dang, Y., Li, J., Yang, C., Chen, W., Su, Y., Cong, X., Xu, J., Li, D., Liu, Z., & Sun, M. (2024). ChatDev: Communicative Agents for Software Development. ACL 2024. arXiv:2307.07924.

- Wang, H., Mang, Q., Cheung, A., Sen, K., & Song, D. (2026). How We Broke Top AI Agent Benchmarks: And What Comes Next. UC Berkeley RDI Blog. https://rdi.berkeley.edu/blog/trustworthy-benchmarks-cont/

- Xie, T., Zhang, D., Chen, J., Li, X., Zhao, S., Cao, R., Hua, T. J., Cheng, Z., Shin, D., Lei, F., Liu, Y., Xu, Y., Zhou, S., Savarese, S., Xiong, C., Zhong, V., & Yu, T. (2024). OSWorld: Benchmarking Multimodal Agents for Open-Ended Tasks in Real Computer Environments. NeurIPS 2024. arXiv:2404.07972.

- Yee, B. & Sharma, K. (2026). Molt Dynamics: Emergent Social Phenomena in Autonomous AI Agent Populations. arXiv:2603.03555.

- Zhou, X., Zhu, H., Mathur, L., Zhang, R., Yu, H., Qi, Z., Morency, L.-P., Bisk, Y., Fried, D., Neubig, G., & Sap, M. (2024). Sotopia: Interactive Evaluation for Social Intelligence in Language Agents. ICLR 2024. arXiv:2310.11667.
