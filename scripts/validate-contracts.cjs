const fs = require('fs');
const path = require('path');
const Ajv = require('ajv');
const root = path.resolve(__dirname, '..');
const ajv = new Ajv({allErrors: true, strict: false});
const results = [];
const validators = {};
const examples = {};
for (const name of ['project', 'event', 'task', 'receipt']) {
  validators[name] = ajv.compile(JSON.parse(fs.readFileSync(path.join(root, 'contracts', `${name}.schema.json`))));
  examples[name] = JSON.parse(fs.readFileSync(path.join(root, 'contracts', `${name}.example.json`)));
  const valid = validators[name](examples[name]);
  results.push({test: `${name} synthetic example`, passed: valid, errors: validators[name].errors});
}
function rejects(name, label, mutate) {
  const value = JSON.parse(JSON.stringify(examples[name]));
  mutate(value);
  results.push({test: label, passed: !validators[name](value)});
}
rejects('event', 'raw transcript field rejected', v => {v.data.transcript = 'not allowed';});
rejects('task', 'completed task without receipt rejected', v => {delete v.result_receipt_id;});
rejects('receipt', 'completed receipt with failed verification rejected', v => {v.verification.status = 'failed';});
rejects('receipt', 'completed receipt without evidence rejected', v => {v.evidence_refs = [];});
rejects('task', 'negative metered budget rejected', v => {v.metered_budget_usd = -1;});
const output = {checked_at: new Date().toISOString(), scope: 'Design-schema structure only, not runtime behaviour or genuine completion evidence', results};
// Validation is read-only; no runtime state or evidence files are generated.
console.log(JSON.stringify({passed: results.filter(x => x.passed).length, total: results.length}));
if (results.some(x => !x.passed)) process.exitCode = 1;
