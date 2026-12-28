import { readdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
export function validateRegisters(registers) {
  const ids = new Set();
  for (const register of registers) for (const rule of register.rules) {
    assert.ok(typeof rule.id === 'string' && !ids.has(rule.id), `duplicate or invalid rule ${rule.id}`);
    ids.add(rule.id);
    assert.ok(rule.source?.url?.startsWith('https://') && Number.isInteger(rule.source.page) && rule.source.page > 0 && rule.source.section, `${rule.id}: missing source`);
    for (const field of ['kind', 'requirement', 'oracle']) assert.ok(rule[field], `${rule.id}: missing ${field}`);
    for (const field of ['appliesWhen', 'preconditions', 'boundaries', 'decisionTable', 'caseIds']) assert.ok(Array.isArray(rule[field]) && rule[field].length, `${rule.id}: missing ${field}`);
    assert.ok(Array.isArray(rule.interactions), `${rule.id}: missing interactions`);
    assert.ok(['specified','red','green','reviewed','blocked'].includes(rule.status), `${rule.id}: invalid status`);
    for (const row of rule.decisionTable) assert.ok(row.conditions && Object.hasOwn(row, 'expected') && row.expected !== null && row.expected !== '', `${rule.id}: unresolved outcome`);
    if (['green','reviewed'].includes(rule.status)) assert.ok(rule.implementation, `${rule.id}: missing implementation`);
  }
  return ids.size;
}
if (process.argv[1]?.endsWith('check_rules.mjs')) {
  const registers = readdirSync('spec/rules').filter(p => p.endsWith('.json')).map(p => JSON.parse(readFileSync(`spec/rules/${p}`, 'utf8'))).filter(r => Array.isArray(r.rules));
  console.log(`Validated ${validateRegisters(registers)} atomic rule records; source inventory completeness is separately reviewed.`);
}
