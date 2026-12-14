// Verify the real browser idle timer with an active LIVE and a busy join queue.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const script = fs.readFileSync(path.join(__dirname, '../public/app.js'), 'utf8');
const start = script.indexOf("    const idleStatus = document.getElementById('idleStatus');");
const end = script.indexOf('    // A game profile is a durable', start);
assert.ok(start >= 0 && end > start);
let tick;
let now = 100000;
const state = { textContent:'' };
const button = { disabled:false };
const reactionQueue = [{ type:'join' }];
const calls = [];
const context = {
  document:{ getElementById:() => state },
  setInterval(fn) { tick = fn; },
  Date:{ now:() => now }, Math,
  hostPaused:false, liveConnected:true, previewMode:{checked:false}, idleChat:{checked:true},
  button, speaking:false, pendingAutoChat:null, reactionQueue,
  pendingScoreReaction:null, pendingCarReaction:null, pendingBarReaction:null,
  lastChatAt:0, lastHostSpokeAt:30000, lastIdleAttemptAt:0,
  idleInterval:{}, setting:() => 40,
  nextIdlePrompt:() => 'Topik game', answerComment(...args) { calls.push(args); button.disabled = true; }
};
vm.runInNewContext(script.slice(start,end), context);
tick();
assert.equal(calls.length, 1, 'a waiting join alone must not silence idle game commentary');
assert.match(state.textContent, /menyiapkan komentar/);
button.disabled = false;
now += 2000;
tick();
assert.equal(calls.length, 1, 'do not start another idle response while previous attempt is recent');
reactionQueue.push({ type:'gift' });
now += 50000;
tick();
assert.equal(calls.length, 1, 'gift response takes priority over idle commentary');
assert.match(state.textContent, /event LIVE/);
reactionQueue.pop();
context.lastChatAt = now;
tick();
assert.equal(calls.length, 1, 'a recent real chat takes priority');
now += 8000;
tick();
assert.equal(calls.length, 2);
console.log('PASS: idle comments survive queued joins, yield to gift/chat, and respect retry delay');
