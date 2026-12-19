const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const profile = require('../src/core/game-profiles').defaultProfiles.find(item => item.id === 'zombie-runner');
const source = fs.readFileSync(path.join(__dirname,'../public/app.js'),'utf8');
const start = source.indexOf('    function reactionLine(item)');
const end = source.indexOf('    function speakReactionIfReady()',start);
assert(start >= 0 && end > start);
const context = {
  activeProfile:profile, cleanName:value=>value, isCountryPush:()=>false,
  setting:()=>10, bigGift:{},mediumGift:{}, followTurn:0,joinTurn:0,Math,Number
};
vm.createContext(context);
vm.runInContext(source.slice(start,end),context);
for (const rule of profile.giftActions) {
  const result = context.reactionLine({type:'gift',viewer:'Rani',giftName:rule.gifts[0],count:1});
  assert.match(result.line,new RegExp(rule.action,'i'),rule.gifts[0]);
  assert.match(result.line,new RegExp(rule.side,'i'),rule.gifts[0]);
  assert.doesNotMatch(result.line,/sudah muncul|berhasil|menang|skor/i,
    'a gift event alone does not confirm a visible game outcome');
}
assert.match(context.reactionLine({type:'gift',viewer:'Rani',giftName:'Rose',count:1}).line,/Roket pendorong/);
assert.match(context.reactionLine({type:'gift',viewer:'Rani',giftName:'GG',count:1}).line,/Babi/);
assert.match(context.reactionLine({type:'gift',viewer:'Rani',giftName:'Super GG',count:1}).line,/Tornado/);
assert.match(context.reactionLine({type:'gift',viewer:'Rani',giftName:'Hand Heart',count:1}).line,/Meteor/);
console.log('PASS: Zombie Runner gift reactions match all eight operator mappings');
