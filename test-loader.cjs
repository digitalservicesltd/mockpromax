const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const crypto = require('node:crypto').webcrypto;
const readPilot = vm.runInNewContext(fs.readFileSync('private-loader.js','utf8')+'\nreadPilot', {crypto, TextEncoder});
const file = text => ({size:text.length, text:async()=>text});
(async()=>{
  await assert.rejects(readPilot(file('<script>alert(0)</script>')), /does not match/);
  await assert.rejects(readPilot(file('{}')), /does not match/);
  await assert.rejects(readPilot({size:2_000_001}), /original/);
  if(process.argv[2]){
    const text = fs.readFileSync(process.argv[2],'utf8');
    const bank = await readPilot(file(text));
    assert.equal(bank.index.length,1800);
    assert.equal(bank.questions.length,20);
    await assert.rejects(readPilot(file(text.replace('"key":','"other":'))),/does not match/);
  }
  console.log('PASS: private data loader');
})().catch(err=>{console.error(err);process.exitCode=1});
