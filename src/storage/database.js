const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { defaultProfiles, validateProfile } = require('../core/game-profiles');

function openDatabase(file = process.env.STUDIO_DB_PATH || path.join(__dirname, '../../data/studio.sqlite')) {
  fs.mkdirSync(path.dirname(file), { recursive:true });
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS game_profiles (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, facts TEXT NOT NULL,
      vision TEXT NOT NULL, config TEXT NOT NULL, built_in INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS interactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT NOT NULL, profile_id TEXT NOT NULL,
      viewer TEXT NOT NULL, input TEXT NOT NULL, answer TEXT NOT NULL,
      source TEXT NOT NULL, seconds REAL NOT NULL, mood TEXT NOT NULL
    );`);
  const insert = db.prepare(`INSERT OR IGNORE INTO game_profiles (id,name,facts,vision,config,built_in)
    VALUES (?,?,?,?,?,1)`);
  for (const profile of defaultProfiles) {
    const { id,name,facts,vision,...config } = profile;
    insert.run(id,name,facts,vision,JSON.stringify(config));
  }
  const decode = row => row && ({id:row.id,name:row.name,facts:row.facts,vision:row.vision,
    ...JSON.parse(row.config), builtIn:row.built_in === 1});
  const get = id => decode(db.prepare('SELECT * FROM game_profiles WHERE id=?').get(id));
  return {
    list: () => db.prepare('SELECT * FROM game_profiles ORDER BY built_in DESC, name').all().map(decode),
    get,
    create: input => {
      const profile = validateProfile(input);
      const id = `game-${require('node:crypto').randomUUID()}`;
      const { name,facts,vision,...config } = profile;
      db.prepare('INSERT INTO game_profiles (id,name,facts,vision,config,built_in) VALUES (?,?,?,?,?,0)')
        .run(id,name,facts,vision,JSON.stringify(config));
      return get(id);
    },
    update: (id,input) => {
      const old = get(id);
      if (!old) throw new Error('Profil game tidak ditemukan.');
      if (old.builtIn) throw new Error('Profil bawaan tidak dapat diubah. Simpan sebagai profil baru.');
      const profile = validateProfile(input);
      const { name,facts,vision,...config } = profile;
      db.prepare('UPDATE game_profiles SET name=?,facts=?,vision=?,config=? WHERE id=?')
        .run(name,facts,vision,JSON.stringify(config),id);
      return get(id);
    },
    remove: id => {
      const old = get(id);
      if (!old) throw new Error('Profil game tidak ditemukan.');
      if (old.builtIn) throw new Error('Profil bawaan tidak dapat dihapus.');
      db.prepare('DELETE FROM game_profiles WHERE id=?').run(id);
    },
    setting: (key,fallback = null) => {
      const row = db.prepare('SELECT value FROM settings WHERE key=?').get(key);
      return row ? JSON.parse(row.value) : fallback;
    },
    setSetting: (key,value) => db.prepare('INSERT INTO settings(key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value')
      .run(key,JSON.stringify(value)),
    record: ({ profileId, viewer, input, answer, source, seconds = 0, mood = 'normal' }) => {
      db.prepare('INSERT INTO interactions(created_at,profile_id,viewer,input,answer,source,seconds,mood) VALUES (?,?,?,?,?,?,?,?)')
        .run(new Date().toISOString(),profileId,String(viewer).slice(0,40),String(input).slice(0,300),String(answer).slice(0,300),source,seconds,mood);
      db.exec('DELETE FROM interactions WHERE id NOT IN (SELECT id FROM interactions ORDER BY id DESC LIMIT 500)');
    },
    history: () => db.prepare('SELECT * FROM interactions ORDER BY id DESC LIMIT 80').all(),
    clearHistory: () => db.exec('DELETE FROM interactions'),
    close: () => db.close()
  };
}
module.exports = { openDatabase };
