const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { DatabaseSync } = require('node:sqlite');
const { openDatabase } = require('../src/storage/database');

(async () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(),'live-host-v1-'));
  const dbFile = path.join(folder,'studio.sqlite');
  const previous = new DatabaseSync(dbFile);
  previous.exec(`CREATE TABLE interactions (id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL, profile_id TEXT NOT NULL,viewer TEXT NOT NULL,
    input TEXT NOT NULL,answer TEXT NOT NULL,source TEXT NOT NULL,
    seconds REAL NOT NULL,mood TEXT NOT NULL);
    INSERT INTO interactions(created_at,profile_id,viewer,input,answer,source,seconds,mood)
    VALUES ('2026-12-13','country-push','Rani','Halo','Hai','model',1,'normal');`);
  previous.close();
  let db = openDatabase(dbFile);
  assert.equal(db.history()[0].viewer,'Rani');
  assert.equal(db.get('country-push').vision,'country-push');
  const zombie = db.get('zombie-runner');
  assert.equal(zombie.vision,'none');
  assert.equal(zombie.giftActions.length,8);
  assert.match(zombie.facts,/GG 1 = Babi/);
  assert.equal(zombie.giftActions.find(x => x.gifts.includes('Hand Heart')).action,'Meteor');
  const created = db.create({ name:'Flappy Bird', facts:'Penonton membantu burung melewati pipa.' });
  assert.equal(created.vision,'none');
  db.close();
  // Existing installations already have the previous built-in facts in SQLite.
  const old = new DatabaseSync(dbFile);
  old.prepare('UPDATE game_profiles SET facts=? WHERE id=?').run('Pemetaan lama: Rosa 10, Heart 1.','zombie-runner');
  old.close();
  db = openDatabase(dbFile);
  assert.match(db.get('zombie-runner').facts,/Rose 1 koin = Roket pendorong/);
  assert.doesNotMatch(db.get('zombie-runner').facts,/Rosa 10|Heart 1 = Babi/);
  assert.equal(db.get(created.id).name,'Flappy Bird');
  assert.throws(() => db.update('country-push',{name:'Salah',facts:'Ubah'}),/bawaan/);
  db.record({profileId:created.id,viewer:'Tes',input:'Belum ngantuk kak?',answer:'Belum, masih seru ngobrol.',source:'model'});
  const positive = db.history()[0];
  db.review(positive.id,'good');
  assert.equal(db.reviewedExamples(created.id,'Kak, belum ngantuk?')[0].answer,'Belum, masih seru ngobrol.');
  assert.equal(db.reviewedExamples('country-push','Kak, belum ngantuk?').length,0);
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
    assert.equal(list.profiles.find(x => x.id === 'zombie-runner').name,'Zombie Runner');
    const askZombie = async comment => {
      const response = await fetch(root+'/api/reply', { method:'POST', headers:{'content-type':'application/json'},
        body:JSON.stringify({gameProfileId:'zombie-runner',viewer:'Tes',comment}) });
      assert.equal(response.status,200);
      return response.json();
    };
    assert.match((await askZombie('Kak, ini game apa?')).answer,/Zombie Runner.*Pahlawan.*Penjahat/);
    assert.match((await askZombie('Hand Heart buat apa?')).answer,/Hand Heart.*Meteor.*Penjahat/);
    assert.match((await askZombie('GG buat apa?')).answer,/GG.*Babi.*Penjahat/);
    assert.match((await askZombie('Super GG buat apa?')).answer,/Super GG.*Tornado.*Pahlawan/);
    assert.match((await askZombie('Embrace Destiny buat apa?')).answer,/Embrace Destiny.*Mobil pemadam/);
    assert.match((await askZombie('Bouquet Flower buat apa?')).answer,/Bouquet Flower.*B-52/);
    assert.match((await askZombie('Gift apa yang memicu Tornado?')).answer,/Tornado.*Super GG/);
    assert.match((await askZombie('Rose buat apa?')).answer,/Rose.*Roket pendorong/);
    assert.doesNotMatch((await askZombie('Skor sekarang berapa?')).answer,/Indonesia|Malaysia/);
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
    const reviewed = await fetch(root+`/api/history/${history.history[0].id}/review`, { method:'PUT',
      headers:{'content-type':'application/json'}, body:JSON.stringify({rating:'good'}) });
    assert.equal(reviewed.status,200);
    assert.equal((await (await fetch(root+'/api/history')).json()).history[0].rating,'good');
    const askGame = async comment => (await (await fetch(root+'/api/reply', { method:'POST',
      headers:{'content-type':'application/json'}, body:JSON.stringify({gameProfileId:'country-push',viewer:'Tes',comment}) })).json());
    const original = await askGame('Game apa ini?');
    assert.match(original.answer,/Country Push/);
    let recent = (await (await fetch(root+'/api/history')).json()).history[0];
    const correction = 'Ini Country Push, pilih tim yang kamu suka ya.';
    const changed = await fetch(root+`/api/history/${recent.id}/review`, { method:'PUT',
      headers:{'content-type':'application/json'}, body:JSON.stringify({rating:'bad',correction}) });
    assert.equal(changed.status,200);
    assert.equal((await askGame('Game apa ini?')).answer,correction);
    await askGame('Skor sekarang berapa?');
    recent = (await (await fetch(root+'/api/history')).json()).history[0];
    await fetch(root+`/api/history/${recent.id}/review`, { method:'PUT',
      headers:{'content-type':'application/json'}, body:JSON.stringify({rating:'bad',correction:'Skor sekarang 99.'}) });
    assert.notEqual((await askGame('Skor sekarang berapa?')).answer,'Skor sekarang 99.');
    assert.equal((await fetch(root+'/app.js')).status,200);
    assert.equal((await fetch(root+'/app.css')).status,200);
    console.log('PASS: profil game, riwayat, koreksi respons, dan pengecualian data LIVE');
  } finally {
    server.kill();
    fs.rmSync(folder,{recursive:true,force:true});
  }
})().catch(err => { console.error(err); process.exitCode=1; });
