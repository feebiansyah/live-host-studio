const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

async function main() {
  const requests = [];
  const mock = http.createServer(async (req,res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const request = JSON.parse(raw);
    requests.push(request);
    res.writeHead(200, { 'content-type':'application/json' });
    res.end(JSON.stringify({ message:{ content:'Aku dukung pertandingan yang seru, kamu pilih tim mana?' },
      prompt_eval_count:800, eval_count:20 }));
  });
  await new Promise(resolve => mock.listen(0,'127.0.0.1',resolve));
  const temp = fs.mkdtempSync(path.join(os.tmpdir(),'model-compare-'));
  const output = path.join(temp,'hasil.txt');
  try {
    const script = path.join(__dirname,'../scripts/compare-models.js');
    const child = spawn(process.execPath,[script], { env:{ ...process.env,
      OLLAMA_URL:`http://127.0.0.1:${mock.address().port}/api/chat`, MODEL_COMPARE_REPORT:output },
      stdio:['ignore','pipe','pipe'] });
    let errors = '';
    child.stderr.on('data',chunk => { errors += String(chunk); });
    const code = await new Promise(resolve => child.on('exit',resolve));
    assert.equal(code,0,errors);
    assert.equal(requests.length,18,'warm up plus eight cases for each of two models');
    assert.ok(requests.every(request => request.think === false && request.options.num_ctx === 3072));
    assert.ok(requests.every(request => request.messages[0].content === requests[0].messages[0].content));
    const result = fs.readFileSync(output,'utf8');
    assert.match(result,/Mobil tidak bergerak/);
    assert.match(result,/qwen2\.5:7b-instruct/);
    assert.match(result,/qwen3\.5:4b/);
    console.log('PASS: local model comparison uses equal prompts and writes a readable report');
  } finally {
    mock.close();
    fs.rmSync(temp,{recursive:true,force:true});
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
