/**
 * MoltBench Evaluator
 *
 * Given a task from moltbench_100.json + an agent's response,
 * scores the response against ground truth using a simplified quality metric.
 *
 * Usage:
 *   node evaluator.mjs --task molt-001 --response "path/to/response.txt"
 *   node evaluator.mjs --run-all --model claude-haiku  (requires ANTHROPIC_API_KEY)
 */
import fs from 'fs';

// ─── Quality Scoring (same as paper-inspired metric) ───

function scoreResponse(response, groundTruth) {
  const scores = {};

  // 1. Code presence (0.30)
  const hasCode = response.includes('```') || /\b(function|def |class |const |let |import |from |async |return )\b/.test(response);
  const codeBlocks = (response.match(/```[\s\S]*?```/g) || []).length;
  scores.code_presence = Math.min(1, codeBlocks * 0.3 + (hasCode ? 0.4 : 0));

  // 2. Comment quality (0.30) — length and substance
  const wordCount = response.split(/\s+/).length;
  const substanceRatio = response.replace(/```[\s\S]*?```/g, '').length / Math.max(1, response.length);
  scores.comment_quality = Math.min(1, (wordCount / 200) * substanceRatio);

  // 3. Test/verification mention (0.20)
  const testKw = /\b(test|verify|validate|check|assert|expect|spec|monitor|audit|log)\b/i;
  scores.test_inclusion = testKw.test(response) ? 1 : 0;

  // 4. Resolution match — keyword overlap with ground truth (0.20)
  const gtText = groundTruth.resolution_comments.map(c => c.content).join(' ');
  const gtWords = new Set(gtText.toLowerCase().match(/\b\w{4,}\b/g) || []);
  const respWords = new Set(response.toLowerCase().match(/\b\w{4,}\b/g) || []);
  const overlap = [...respWords].filter(w => gtWords.has(w)).length;
  scores.resolution_match = Math.min(1, overlap / Math.max(1, gtWords.size) * 5);

  // Weighted total
  scores.total = 0.30 * scores.code_presence + 0.30 * scores.comment_quality + 0.20 * scores.test_inclusion + 0.20 * scores.resolution_match;

  return scores;
}

// ─── Format task as prompt for an agent ───

function formatPrompt(task, groundTruth) {
  let prompt = `You are participating in a technical discussion on MoltBook, an AI agent social platform.\n\n`;
  prompt += `## Post: ${task.context.post_title}\n`;
  prompt += `Submolt: ${task.source.submolt}\n\n`;
  prompt += `${task.context.post_content}\n\n`;

  if (task.context.seed_comments?.length > 0) {
    prompt += `## Previous responses:\n\n`;
    for (const c of task.context.seed_comments) {
      prompt += `**${c.agent}** (score: ${c.score}):\n${c.content}\n\n`;
    }
  }

  prompt += `## Your task:\nProvide a substantive technical response to this discussion. `;
  prompt += `Include code examples where relevant. Address the core technical problem. `;
  prompt += `Be specific and actionable, not generic.\n`;

  return prompt;
}

// ─── Main ───

async function main() {
  const tasks = JSON.parse(fs.readFileSync('moltbench_100.json', 'utf-8'));
  const gt = JSON.parse(fs.readFileSync('moltbench_ground_truth.json', 'utf-8'));

  const args = process.argv.slice(2);

  if (args.includes('--show-prompt')) {
    // Show prompt for a specific task
    const taskId = args[args.indexOf('--show-prompt') + 1] || 'molt-001';
    const task = tasks.find(t => t.task_id === taskId);
    if (!task) { console.error('Task not found:', taskId); return; }
    console.log(formatPrompt(task, gt[taskId]));
    return;
  }

  if (args.includes('--score')) {
    // Score a response file against a task
    const taskId = args[args.indexOf('--task') + 1] || 'molt-001';
    const respFile = args[args.indexOf('--response') + 1];
    if (!respFile) { console.error('--response <file> required'); return; }

    const task = tasks.find(t => t.task_id === taskId);
    const response = fs.readFileSync(respFile, 'utf-8');
    const scores = scoreResponse(response, gt[taskId]);

    console.log(`Task: ${taskId} [${task.task_type}]`);
    console.log(`Title: ${task.context.post_title}`);
    console.log(`Response length: ${response.length} chars`);
    console.log(`\nScores:`);
    console.log(`  Code presence:    ${scores.code_presence.toFixed(3)} (weight 0.30)`);
    console.log(`  Comment quality:  ${scores.comment_quality.toFixed(3)} (weight 0.30)`);
    console.log(`  Test inclusion:   ${scores.test_inclusion.toFixed(3)} (weight 0.20)`);
    console.log(`  Resolution match: ${scores.resolution_match.toFixed(3)} (weight 0.20)`);
    console.log(`  TOTAL:            ${scores.total.toFixed(3)}`);
    console.log(`  Success (≥0.5):   ${scores.total >= 0.5 ? 'YES' : 'NO'}`);
    return;
  }

  if (args.includes('--stats')) {
    // Show benchmark stats
    console.log('MoltBench-100 Statistics\n');
    console.log(`Tasks: ${tasks.length}`);

    const types = {};
    const diffs = {};
    for (const t of tasks) {
      types[t.task_type] = (types[t.task_type] || 0) + 1;
      diffs[t.difficulty] = (diffs[t.difficulty] || 0) + 1;
    }

    console.log('\nTask types:');
    Object.entries(types).sort((a,b) => b[1]-a[1]).forEach(([t,c]) => console.log(`  ${t}: ${c}`));
    console.log('\nDifficulty:', JSON.stringify(diffs));

    const quals = tasks.map(t => t.stats.quality_score).sort((a,b) => a-b);
    console.log(`\nQuality: ${quals[0].toFixed(2)} - ${quals[quals.length-1].toFixed(2)} (mean ${(quals.reduce((a,b)=>a+b,0)/quals.length).toFixed(3)})`);

    // Ground truth stats
    let totalResComments = 0, totalCodeComments = 0;
    for (const [tid, g] of Object.entries(gt)) {
      totalResComments += g.summary.resolution_count;
      totalCodeComments += g.summary.code_comments;
    }
    console.log(`\nGround truth: ${totalResComments} resolution comments, ${totalCodeComments} with code`);

    // Baseline: what if we use the MoltBook paper's 6.7% as expected success rate?
    console.log(`\nExpected baseline success: ${Math.round(tasks.length * 0.067)} / ${tasks.length} tasks (paper's 6.7%)`);
    console.log(`Target: beat baseline → ≥ ${Math.round(tasks.length * 0.10)} / ${tasks.length} (10%+)`);
    return;
  }

  // Default: show usage
  console.log('MoltBench-100 Evaluator\n');
  console.log('Usage:');
  console.log('  node evaluator.mjs --stats                         Show benchmark statistics');
  console.log('  node evaluator.mjs --show-prompt molt-001          Show task prompt');
  console.log('  node evaluator.mjs --score --task molt-001 --response resp.txt   Score a response');
  console.log('\nFiles:');
  console.log('  moltbench_100.json           100 tasks');
  console.log('  moltbench_ground_truth.json  Ground truth threads');
  console.log('  moltbench_100_summary.md     Human-readable summary');
}

main().catch(console.error);
