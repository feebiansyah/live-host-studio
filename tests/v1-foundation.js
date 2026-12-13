const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { openDatabase } = require('../src/storage/database');

(async () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(),'live-host-v1-'));
  const dbFile = path.join(folder,'studio.sqlite');
  let db = openDatabase(dbFile);
  assert.equal(db.get('country-push').vision,'country-push');
  const created = db.create({ name:'Flappy Bird', facts:'Penonton membantu burung melewati pipa.' });
  assert.equal(created.vision,'none');
  db.close();
  db = openDatabase(dbFile);
  assert.equal(db.get(created.id).name,'Flappy Bird');
  assert.throws(() => db.update('country-push',{name:'Salah',facts:'Ubah'}),/bawaan/);
  db.close();

  const server = spawn(process.execPath,['server.js'], { cwd:path.join(__dirname,'..'),
    env:{ ...process.env, STUDIO_DB_PATH:dbFile, OLLAMA_URL:'http://127.0.0.1:1/api/chat' }, stdio:['ignore','pipe','pipe'] });
  try {
    await new Promise((resolve,reject) => {
      const timer = setTimeout(() => reject(Error('Server gagal berjalan')),6000);
      server.stdout.on('data',chunk => { if (String(chunk).includes('Preview VTuber AI:')) { clearTimeout(timer); resolve(); } });
      server.once('exit',code => reject(Error(`Server berhenti: ${code}`)));
    });
    const root = 'http://127.0.0.1:8787';
    const list = await (await fetch(root+'/api/game-profiles')).json();
    assert.equal(list.profiles.find(x => x.id === created.id).name,'Flappy Bird');
    const reply = await fetch(root+'/api/reply', { method:'POST', headers:{'content-type':'application/json'},
      body:JSON.stringify({ gameProfileId:created.id, comment:'Skor sekarang berapa?', viewer:'Tes',
        scores:{ indonesia:12,malaysia:0,at:Date.now() } }) });
    const result = await reply.json();
    assert.equal(reply.status,200);
    assert.match(result.answer,/belum terbaca/);
    assert.doesNotMatch(result.answer,/Indonesia|Malaysia|12/);
    const history = await (await fetch(root+'/api/history')).json();
    assert.equal(history.history[0].profile_id,created.id);
    assert.equal(history.history[0].source,'direct');
    assert.equal((await fetch(root+'/app.js')).status,200);
    assert.equal((await fetch(root+'/app.css')).status,200);
    console.log('PASS: profile game tersimpan, game baru tidak mewarisi HUD, riwayat respons tersedia');
  } finally {
    server.kill();
    fs.rmSync(folder,{recursive:true,force:true});
  }
})().catch(err => { console.error(err); process.exitCode=1; });
