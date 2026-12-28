import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateRegisters } from '../../scripts/check_rules.mjs';
const rule = {id:'TEST',source:{url:'https://example.org/rules',page:1,section:'test'},kind:'tabletop rule',requirement:'test',oracle:'manual',appliesWhen:['test'],preconditions:['test'],boundaries:['test'],decisionTable:[{conditions:'test',expected:'test'}],caseIds:['TEST-C1'],interactions:[],status:'specified'};
test('register rejects missing traceability and duplicate identities', () => {
  assert.equal(validateRegisters([{rules:[rule]}]),1);
  assert.equal(validateRegisters([{rules:[{...rule,decisionTable:[{conditions:'rejected',expected:false}]}]}]),1);
  for (const field of ['source','kind','requirement','oracle','appliesWhen','preconditions','boundaries','decisionTable','caseIds','interactions','status']) {
    const broken = {...rule}; delete broken[field];
    assert.throws(() => validateRegisters([{rules:[broken]}]), undefined, field);
  }
  assert.throws(() => validateRegisters([{rules:[rule,rule]}]));
  assert.throws(() => validateRegisters([{rules:[{...rule,status:'green'}]}]));
  assert.throws(() => validateRegisters([{rules:[{...rule,decisionTable:[{conditions:'x'}]}]}]));
});
