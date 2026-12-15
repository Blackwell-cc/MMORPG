// Inspect the task rows and summaries without rewriting the shared board.
import { readFileSync } from 'node:fs';

const lines = readFileSync(new URL('../task-board.md', import.meta.url), 'utf8').split(/\r?\n/);
const ids = new Set();
const groups = new Map();
const phases = new Map();
const errors = [];
let section;

function count(map, key, status) {
  const totals = map.get(key) ?? { done: 0, total: 0 };
  totals.total++;
  if (status === 'เสร็จ') totals.done++;
  map.set(key, totals);
}

for (const line of lines) {
  const heading = line.match(/^## (G\d+) /);
  if (heading) section = heading[1];
  if (!/^\| G\d+\.\d+ \|/.test(line)) continue;
  const [, id, , phase, status] = line.split('|').map(cell => cell.trim());
  const group = id.split('.')[0];
  if (ids.has(id)) errors.push('รหัสซ้ำ ' + id);
  if (group !== section) errors.push(id + ' อยู่ผิดหมวด ' + section);
  ids.add(id);
  count(groups, group, status);
  count(phases, phase, status);
}

function check(label, totals, value) {
  const expected = totals.done + ' จาก ' + totals.total;
  if (value !== expected) errors.push(label + ' ควรเป็น ' + expected + ' (พบ ' + (value || 'ข้อมูลไม่ครบ') + ')');
}

for (const [group, totals] of groups) {
  const row = lines.find(line => line.startsWith('| ' + group + ' |'));
  check(group + ' สารบัญ', totals, row?.split('|')[6]?.trim());
  const heading = lines.findIndex(line => line.startsWith('## ' + group + ' '));
  const summary = lines.slice(heading + 1).find(line => line.trim());
  check(group + ' หัวข้อ', totals, summary?.match(/งานย่อยเสร็จ (\d+ จาก \d+)/)?.[1]);
}
for (const [phase, totals] of phases) {
  const row = lines.find(line => line.startsWith('| **' + phase + '** |'));
  check('เฟส ' + phase, totals, row?.split('|').at(-2)?.trim());
}
if (groups.size !== 18 || phases.size !== 6) errors.push('ตรวจจำนวนหมวดและเฟสกับแผนปัจจุบัน');
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('ยอดตรงกัน ' + ids.size + ' งานย่อย ใน ' + groups.size + ' หมวดและ ' + phases.size + ' เฟส');
}
