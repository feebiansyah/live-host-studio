// Simulate chat and gifts arriving continuously: both must get a turn.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../public/app.js'), 'utf8');
function section(from, to) {
  const start = source.indexOf(from);
  const end = source.indexOf(to, start);
  assert(start >= 0 && end > start);
  return source.slice(start, end);
}

let now = 100000;
const button = {disabled:false};
const gift = {type:'gift',viewer:'Alya',at:now};
const queue = [gift];
const calls = [];
const context = {
  Date:{now:()=>now}, document:{getElementById:()=>({checked:true})},
  setInterval:()=>{}, hostPaused:false, liveConnected:true, previewMode:{checked:false},
  reactionQueue:queue, button, speaking:false, lastChatAt:now,
  lastReactionAt:0, lastJoinGreetingAt:0, pendingAutoChat:{viewer:'Rani',comment:'Halo Fanny',at:now},
  lastAuto:0, autoGifts:{checked:true},autoFollows:{checked:true},autoLikes:{checked:true},autoJoins:{checked:true},
  reactionLine:()=>({line:'Makasih ya!',mood:'excited'}), answer:{textContent:''},status:{textContent:''},
  speak:async line=>{calls.push(`gift:${line}`);},
  answerComment:(viewer,comment)=>{calls.push(`chat:${viewer}:${comment}`);button.disabled=true;}
};
vm.createContext(context);
vm.runInContext(section('    function speakReactionIfReady()', '    setInterval(speakReactionIfReady',),context);
vm.runInContext(section('    function maybeAnswerPendingChat()', '    setInterval(maybeAnswerPendingChat'),context);
context.maybeAnswerPendingChat();
assert.deepEqual(calls,[], 'ready gift should go first');
context.speakReactionIfReady();
assert.deepEqual(calls,['gift:Makasih ya!'], 'recent chat must not block an urgent gift');
(async()=>{
  await new Promise(setImmediate);
  assert.equal(button.disabled,false);
  now += 16000;
  queue.push({ ...gift, at:now });
  context.maybeAnswerPendingChat();
  assert.deepEqual(calls,['gift:Makasih ya!','chat:Rani:Halo Fanny'],
    'a new gift must not starve pending chat during gift cooldown');
  console.log('PASS: busy LIVE alternates gift and chat without queue starvation');
})().catch(err=>{console.error(err);process.exitCode=1});
