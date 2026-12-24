// 학습에 쓰지 않은 문장(ml/test.txt)으로 낱말 규칙과 분류 모델을 비교한다.
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

const { outputFiles } = await build({ entryPoints: ['src/troubles.ts'], bundle: true, write: false, format: 'esm', platform: 'node' });
const { findByWords, findByModel, findTroubles } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);

let label = '';
const cases = [];
for (const line of readFileSync('ml/test.txt', 'utf8').split('\n').map((l) => l.trim())) {
  if (!line || line.startsWith('#')) continue;
  if (line.startsWith('[')) label = line.slice(1, -1);
  else cases.push({ label, text: line });
}
const problems = cases.filter((c) => c.label !== 'none');
const others = cases.filter((c) => c.label === 'none');
const rows = {};
for (const [name, find] of Object.entries({ '낱말 규칙': findByWords, '분류 모델': findByModel, '규칙 + 모델': findTroubles })) {
  const rank = ({ text, label }) => find(text).slice(0, 3).findIndex(({ id }) => id === label);
  rows[name] = {
    [`첫 번째로 맞힘 /${problems.length}`]: problems.filter((c) => rank(c) === 0).length,
    [`세 개 안에 있음 /${problems.length}`]: problems.filter((c) => rank(c) >= 0).length,
    [`상관없는 말 걸러냄 /${others.length}`]: others.filter((c) => find(c.text).length === 0).length,
  };
}
console.table(rows);
if (process.argv.includes('--all')) for (const { label, text } of cases) console.log(label.padEnd(10), text, '→', findByModel(text).slice(0, 3).map(({ id }) => id).join(', ') || '모름');
