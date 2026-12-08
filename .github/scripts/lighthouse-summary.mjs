import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const directory = process.argv[2];
for (const profile of ['mobile', 'desktop']) {
  const report = JSON.parse(await readFile(join(directory, `move-${profile}.report.json`), 'utf8'));
  const scores = Object.fromEntries(
    Object.entries(report.categories).map(([name, category]) => [name, Math.round(category.score * 100)]),
  );
  console.log('Lighthouse', profile, JSON.stringify(scores));
  for (const [category, details] of Object.entries(report.categories)) {
    if (scores[category] === 100) continue;
    const findings = details.auditRefs
      .filter(({ id, weight }) => weight > 0 && report.audits[id]?.score < 1)
      .map(({ id }) => [id, report.audits[id].displayValue ?? report.audits[id].details?.items?.map(item => item.node?.snippet).filter(Boolean)]);
    console.log('Lighthouse findings', profile, category, JSON.stringify(findings));
  }
}
