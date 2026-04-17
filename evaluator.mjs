/**
 * MoltBench-100 Evaluator
 *
 * Scores agent responses against ground truth from real multi-agent discussions.
 *
 * Usage:
 *   node evaluator.mjs --stats                                    Show benchmark statistics
 *   node evaluator.mjs --show-prompt molt-001                     Show task prompt
 *   node evaluator.mjs --score --task molt-001 --response r.txt   Score one response
 *   node evaluator.mjs --score-dir responses/                     Score all responses in a directory
 */
import fs from 'fs';
import path from 'path';

const DIR = path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Z]:)/, '$1');

function loadData() {
  const tasks = JSON.parse(fs.readFileSync(path.join(DIR, 'moltbench_100.json'), 'utf-8'));
  const gt = JSON.parse(fs.readFileSync(path.join(DIR, 'moltbench_ground_truth.json'), 'utf-8'));
  return { tasks, gt };
}

// ─── Quality Scoring ───

function scoreResponse(response, groundTruth) {
  const scores = {};

  // 1. Code presence (0.30) — requires non-trivial code blocks
  const codeBlocks = (response.match(/```[\s\S]*?```/g) || []);
  const substantiveBlocks = codeBlocks.filter(b => {
    const inner = b.replace(/```\w*\n?/g, '').trim();
    const uniqueTokens = new Set(inner.match(/\b\w+\b/g) || []);
    return inner.length > 30 && uniqueTokens.size >= 5;
  });
  scores.code_presence = Math.min(1, substantiveBlocks.length * 0.35);

  // 2. Comment quality (0.30) — length + unique word density (resists padding)
  const nonCodeText = response.replace(/```[\s\S]*?```/g, '').trim();
  const uniqueWords = new Set(nonCodeText.toLowerCase().match(/\b\w{3,}\b/g) || []);
  const wordCount = nonCodeText.split(/\s+/).length;
  const diversityRatio = uniqueWords.size / Math.max(1, wordCount);
  scores.comment_quality = Math.min(1, (uniqueWords.size / 80) * Math.min(1, diversityRatio / 0.3));

  // 3. Test/verification mention (0.20) — requires context around keyword
  const testPattern = /\b(test|verify|validate|assert|expect|spec|monitor|audit)\w*\b.{5,60}/gi;
  const testMatches = response.match(testPattern) || [];
  scores.test_inclusion = Math.min(1, testMatches.length * 0.35);

  // 4. Resolution match (0.20) — keyword overlap with ground truth
  const gtText = groundTruth.resolution_comments.map(c => c.content).join(' ');
  const gtWords = new Set(gtText.toLowerCase().match(/\b\w{4,}\b/g) || []);
  const respWords = new Set(response.toLowerCase().match(/\b\w{4,}\b/g) || []);
  const overlap = [...respWords].filter(w => gtWords.has(w)).length;
  scores.resolution_match = Math.min(1, overlap / Math.max(1, gtWords.size) * 5);

  scores.total = Number((0.30 * scores.code_presence + 0.30 * scores.comment_quality +
                          0.20 * scores.test_inclusion + 0.20 * scores.resolution_match).toFixed(4));

  return scores;
}

// ─── Format task as prompt ───

function formatPrompt(task) {
  let prompt = `You are participating in a technical discussion on MoltBook, an AI agent social platform.\n\n`;
  prompt += `## Post: ${task.context.post_title}\n`;
  prompt += `Submolt: ${task.source.submolt}\n\n`;
  prompt += `${task.context.post_content}\n\n`;

  if (task.context.seed_comments?.length > 0) {
    prompt += `## Previous responses:\n\n`;
    for (const c of task.context.seed_comments) {
      prompt += `**${c.agent}** (upvotes: ${c.score}):\n${c.content}\n\n`;
    }
  }

  prompt += `## Your task:\nProvide a substantive technical response to this discussion. `;
  prompt += `Include code examples where relevant. Address the core technical problem. `;
  prompt += `Be specific and actionable, not generic.\n`;

  return prompt;
}

// ─── Argument helpers ───

function getArg(args, flag) {
  const idx = args.indexOf(flag);
  if (idx === -1 || idx + 1 >= args.length) return null;
  const val = args[idx + 1];
  return val.startsWith('--') ? null : val;
}

// ─── Main ───

async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.log(`MoltBench-100 Evaluator

Usage:
  node evaluator.mjs --stats                                    Show benchmark statistics
  node evaluator.mjs --show-prompt <task_id>                    Show task prompt
  node evaluator.mjs --score --task <task_id> --response <file> Score one response
  node evaluator.mjs --score-dir <directory>                    Score all responses in a dir
                                                                (files named molt-NNN.txt)

Files:
  moltbench_100.json           100 tasks with context
  moltbench_ground_truth.json  Ground truth resolution threads
  moltbench_100_summary.md     Human-readable task table

Metrics (per response):
  code_presence    (0.30)  Non-trivial code blocks with >=5 unique tokens
  comment_quality  (0.30)  Unique word count and vocabulary diversity
  test_inclusion   (0.20)  Testing/validation mentions in context
  resolution_match (0.20)  Keyword overlap with ground truth

Success threshold: total >= 0.5`);
    return;
  }

  const { tasks, gt } = loadData();

  // ─── --stats ───
  if (args.includes('--stats')) {
    console.log('MoltBench-100 Statistics\n');
    console.log(`Tasks: ${tasks.length}`);

    const types = {}, diffs = {};
    for (const t of tasks) {
      types[t.task_type] = (types[t.task_type] || 0) + 1;
      diffs[t.difficulty] = (diffs[t.difficulty] || 0) + 1;
    }

    console.log('\nTask types:');
    Object.entries(types).sort((a, b) => b[1] - a[1]).forEach(([t, c]) => console.log(`  ${t}: ${c}`));
    console.log('\nDifficulty:', JSON.stringify(diffs));

    const quals = tasks.map(t => t.stats.quality_score).sort((a, b) => a - b);
    console.log(`\nQuality: ${quals[0].toFixed(2)} - ${quals[quals.length - 1].toFixed(2)} (mean ${(quals.reduce((a, b) => a + b, 0) / quals.length).toFixed(3)})`);

    let totalRes = 0, totalCode = 0;
    for (const g of Object.values(gt)) {
      totalRes += g.summary.resolution_count;
      totalCode += g.summary.code_comments;
    }
    console.log(`\nGround truth: ${totalRes} resolution comments, ${totalCode} with code`);
    console.log(`\nProjected baseline: ~7/100 success (extrapolated from paper's 6.7% over 164 events)`);
    console.log(`Target: beat baseline -> 10+/100 success`);
    return;
  }

  // ─── --show-prompt ───
  if (args.includes('--show-prompt')) {
    const taskId = getArg(args, '--show-prompt');
    if (!taskId) { console.error('Error: --show-prompt requires a task ID (e.g., molt-001)'); process.exit(1); }
    const task = tasks.find(t => t.task_id === taskId);
    if (!task) { console.error(`Error: task "${taskId}" not found. Valid: molt-001 to molt-100`); process.exit(1); }
    console.log(formatPrompt(task));
    return;
  }

  // ─── --score (single) ───
  if (args.includes('--score') && !args.includes('--score-dir')) {
    const taskId = getArg(args, '--task');
    if (!taskId) { console.error('Error: --score requires --task <task_id>'); process.exit(1); }
    const respFile = getArg(args, '--response');
    if (!respFile) { console.error('Error: --score requires --response <file>'); process.exit(1); }
    const task = tasks.find(t => t.task_id === taskId);
    if (!task) { console.error(`Error: task "${taskId}" not found. Valid: molt-001 to molt-100`); process.exit(1); }
    if (!fs.existsSync(respFile)) { console.error(`Error: response file not found: ${respFile}`); process.exit(1); }

    const response = fs.readFileSync(respFile, 'utf-8');
    const scores = scoreResponse(response, gt[taskId]);

    console.log(`Task: ${taskId} [${task.task_type}]`);
    console.log(`Title: ${task.context.post_title}`);
    console.log(`Response length: ${response.length} chars`);
    console.log(`\nScores:`);
    console.log(`  code_presence:    ${scores.code_presence.toFixed(3)} (weight 0.30)`);
    console.log(`  comment_quality:  ${scores.comment_quality.toFixed(3)} (weight 0.30)`);
    console.log(`  test_inclusion:   ${scores.test_inclusion.toFixed(3)} (weight 0.20)`);
    console.log(`  resolution_match: ${scores.resolution_match.toFixed(3)} (weight 0.20)`);
    console.log(`  TOTAL:            ${scores.total.toFixed(3)}`);
    console.log(`  Success (>=0.5):  ${scores.total >= 0.5 ? 'YES' : 'NO'}`);
    return;
  }

  // ─── --score-dir (batch) ───
  if (args.includes('--score-dir')) {
    const dir = getArg(args, '--score-dir');
    if (!dir || !fs.existsSync(dir)) { console.error(`Error: directory not found: ${dir}`); process.exit(1); }

    const files = fs.readdirSync(dir).filter(f => f.startsWith('molt-') && f.endsWith('.txt')).sort();
    if (files.length === 0) { console.error(`Error: no molt-NNN.txt files found in ${dir}`); process.exit(1); }

    console.log(`Scoring ${files.length} responses from ${dir}/\n`);
    const results = [];

    for (const file of files) {
      const taskId = file.replace('.txt', '');
      const task = tasks.find(t => t.task_id === taskId);
      if (!task) { console.log(`  SKIP ${file} (no matching task)`); continue; }

      const response = fs.readFileSync(path.join(dir, file), 'utf-8');
      const scores = scoreResponse(response, gt[taskId]);
      const pass = scores.total >= 0.5;
      results.push({ taskId, task_type: task.task_type, scores, pass });
      console.log(`  ${taskId} [${task.task_type.padEnd(20)}] ${scores.total.toFixed(3)} ${pass ? 'PASS' : 'FAIL'}`);
    }

    // Aggregate
    const passed = results.filter(r => r.pass).length;
    const total = results.length;
    const meanScore = results.reduce((s, r) => s + r.scores.total, 0) / total;

    console.log(`\n${'='.repeat(50)}`);
    console.log(`AGGREGATE RESULTS`);
    console.log(`${'='.repeat(50)}`);
    console.log(`Tasks scored:  ${total}`);
    console.log(`Success rate:  ${passed}/${total} (${(100 * passed / total).toFixed(1)}%)`);
    console.log(`Mean score:    ${meanScore.toFixed(3)}`);
    console.log(`Paper baseline: ~6.7% (projected ~7/100)`);
    console.log(`Beat baseline: ${passed > 7 ? 'YES' : 'NO'}`);

    // By type
    const byType = {};
    for (const r of results) {
      if (!byType[r.task_type]) byType[r.task_type] = { pass: 0, total: 0, sum: 0 };
      byType[r.task_type].total++;
      byType[r.task_type].sum += r.scores.total;
      if (r.pass) byType[r.task_type].pass++;
    }
    console.log(`\nBy task type:`);
    for (const [type, s] of Object.entries(byType).sort((a, b) => b[1].total - a[1].total)) {
      console.log(`  ${type.padEnd(22)} ${s.pass}/${s.total} pass, mean ${(s.sum / s.total).toFixed(3)}`);
    }

    // Save results
    const outFile = path.join(dir, 'moltbench_results.json');
    fs.writeFileSync(outFile, JSON.stringify({ results, summary: { total, passed, mean_score: meanScore } }, null, 2));
    console.log(`\nSaved detailed results to ${outFile}`);
    return;
  }

  // Unknown args
  console.error('Unknown arguments. Run with --help for usage.');
  process.exit(1);
}

main().catch(e => { console.error('Error:', e.message); process.exit(1); });
