/**
 * 題庫離線掃描：逐關輸出件數、槽位、機制、Schema 校驗與亂局程度審計。
 * 用法：npm run scan
 */
import { registry, registryErrors } from '../src/data/registry';
import { auditLevelScramble, type ScrambleIssue } from '../src/utils/scramble';

let failed = false;
const scrambleIssues: ScrambleIssue[] = [];

for (const entry of registry) {
  if (!entry.pack) continue;
  const errors = registryErrors[entry.pack.id] ?? [];
  console.log(`包 ${entry.pack.id}（${entry.pack.title.zh}）：${entry.levels.length} 關`);
  if (errors.length > 0) {
    failed = true;
    console.error('  Schema 錯誤：');
    errors.forEach((e) => console.error(`  - ${e}`));
  }
  for (const level of entry.levels) {
    const interactive = level.items.filter((i) => i.interactable && !i.mechanism.includes('state')).length;
    const stateTargets = level.items.filter((i) => i.interactable && i.mechanism.every((m) => m === 'state')).length;
    const fixed = level.items.filter((i) => !i.interactable).length;
    const mechanisms = [...new Set(level.items.flatMap((i) => i.mechanism))].join(', ') || '—';
    const stateNote = stateTargets > 0 ? `｜狀態目標 ${stateTargets}` : '';
    console.log(
      `  ${level.id}｜槽位 ${level.slots.length}｜互動 ${interactive}｜固定 ${fixed}${stateNote}｜機制：${mechanisms}`,
    );
    scrambleIssues.push(...auditLevelScramble(level));
  }
}

if (scrambleIssues.length > 0) {
  failed = true;
  console.error('\n亂局程度告警：');
  scrambleIssues.forEach((i) =>
    console.error(`  - [${i.kind}] ${i.levelId} ${i.itemId}：${i.message}`),
  );
}

if (failed) {
  console.error('\n題庫掃描未通過。');
  process.exit(1);
}
console.log('\n題庫掃描通過。');
