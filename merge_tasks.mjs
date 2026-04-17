#!/usr/bin/env node
/**
 * Merges per-category JSON files from tasks/ into a single tasks.json.
 * Usage: node merge_tasks.mjs
 */
import fs from 'fs';
import path from 'path';

const ROOT = path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Z]:)/, '$1');
const TASKS_DIR = path.join(ROOT, 'tasks');
const OUT = path.join(ROOT, 'tasks.json');

const CATEGORY_ORDER = [
  'code', 'data', 'text', 'file_ops', 'security',
  'automation', 'sysadmin', 'api', 'reasoning', 'multi_step'
];

let all = [];
let missing = [];

for (const cat of CATEGORY_ORDER) {
  const fp = path.join(TASKS_DIR, `${cat}.json`);
  if (!fs.existsSync(fp)) {
    missing.push(cat);
    continue;
  }
  try {
    const tasks = JSON.parse(fs.readFileSync(fp, 'utf-8'));
    if (!Array.isArray(tasks)) {
      console.error(`ERROR: ${cat}.json is not an array`);
      process.exit(1);
    }
    // Validate each task has required fields
    for (const t of tasks) {
      for (const field of ['id', 'cat', 'diff', 'title', 'prompt', 'checks']) {
        if (!t[field]) {
          console.error(`ERROR: ${cat}.json task ${t.id || '?'} missing field "${field}"`);
          process.exit(1);
        }
      }
    }
    console.log(`  ${cat.padEnd(12)} ${tasks.length} tasks (${tasks[0].id} → ${tasks[tasks.length - 1].id})`);
    all = all.concat(tasks);
  } catch (e) {
    console.error(`ERROR parsing ${cat}.json: ${e.message}`);
    process.exit(1);
  }
}

if (missing.length > 0) {
  console.warn(`\nWARNING: missing categories: ${missing.join(', ')}`);
}

// Check for duplicate IDs
const ids = all.map(t => t.id);
const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
if (dupes.length > 0) {
  console.error(`ERROR: duplicate IDs: ${[...new Set(dupes)].join(', ')}`);
  process.exit(1);
}

fs.writeFileSync(OUT, JSON.stringify(all, null, 2));
console.log(`\nMerged ${all.length} tasks → ${OUT}`);

// Quick stats
const cats = {}, diffs = {};
for (const t of all) {
  cats[t.cat] = (cats[t.cat] || 0) + 1;
  diffs[t.diff] = (diffs[t.diff] || 0) + 1;
}
console.log(`\nBy category: ${Object.entries(cats).map(([c, n]) => `${c}(${n})`).join(', ')}`);
console.log(`By difficulty: ${Object.entries(diffs).map(([d, n]) => `${d}(${n})`).join(', ')}`);
