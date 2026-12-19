const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../public/app.js'), 'utf8');
const start = source.indexOf('    async function speakEdge(');
const end = source.indexOf("    button.addEventListener('click', () => answerComment", start);
assert(start >= 0 && end > start);

async function scenario(edgeReplies, reply, { silentOnline = false, silentBrowser = false } = {}) {
  const answer = { textContent:'Jawaban lama' };
  const status = { textContent:'' };
  const button = { disabled:false };
  let browserSpoken = 0;
  let onlineAttempts = 0;
  const context = {
    answer, status, button, audioGeneration:0, hostPaused:false, currentMood:'normal',
    currentSoundUrl:null, currentAudio:null, cancelSpeaking:null, speaking:false,
    lastChatAt:0, lastReactionAt:0, pauseEpoch:0, lastAnswered:null,
    lastHostSpokeAt:0, activeProfile:{ id:'country-push' },
    personaInput:{value:''}, hostNameInput:{value:'Fanny'}, hostAgeInput:{value:'21'},
    hostBioInput:{value:''}, hostSpeechInput:{value:''}, hostReactionsInput:{value:''},
    modelSelect:{value:'local'}, examples:[],
    activeScores:()=>null, activeScene:()=>null, maybeAnswerPendingChat:()=>{},
    console:{ warn:()=>{} },
    engine:{value:'edge'}, voiceSelect:{value:''}, window:{speechSynthesis:{}},
    speechSynthesis:{cancel:()=>{}, getVoices:()=>[{lang:'id-ID',voiceURI:'test'}], speak:u=>{
      browserSpoken++; u.onstart(); if (!silentBrowser) u.onend();
    }},
    SpeechSynthesisUtterance:function(text){this.text=text;},
    stopSound:()=>{ context.audioGeneration++; },
    startTalking:()=>{}, finishTalking:()=>{status.textContent='Selesai.';},
    resetExpression:()=>{}, avatarEvent:()=>{}, clearInterval:()=>{},
    URL:{createObjectURL:()=> 'blob:test',revokeObjectURL:()=>{}},
    Audio:class { play(){this.onplay(); if (!silentOnline) this.onended(); return Promise.resolve();} pause(){} },
    AbortSignal, setTimeout:(fn,ms)=>setTimeout(fn,ms === 35000 ? 10 : ms), clearTimeout,
    fetch:async url=>{
      if (url === '/api/reply') return reply;
      onlineAttempts++;
      return edgeReplies.shift() || {ok:false,status:502,json:async()=>({error:'Offline'})};
    }
  };
  vm.createContext(context);
  vm.runInContext(source.slice(start,end), context);
  await context.answerComment('Rani', 'Halo');
  return { answer:answer.textContent, status:status.textContent, browserSpoken, onlineAttempts, disabled:button.disabled };
}

const failed = {ok:false,status:502,json:async()=>({error:'Suara online gagal'})};
const spoken = {ok:true,blob:async()=>({audio:'mp3'})};
const ai = {ok:true,json:async()=>({answer:'Halo Rani!',mood:'normal',seconds:1})};
(async()=>{
  const recovered = await scenario([failed,spoken],ai);
  assert.equal(recovered.answer,'Halo Rani!');
  assert.equal(recovered.onlineAttempts,2);
  assert.equal(recovered.browserSpoken,0);
  const fallback = await scenario([failed,failed],ai);
  assert.equal(fallback.answer,'Halo Rani!');
  assert.equal(fallback.browserSpoken,1);
  assert.match(fallback.status,/browser cadangan/);
  const stalledOnline = await scenario([spoken],ai,{silentOnline:true});
  assert.equal(stalledOnline.browserSpoken,1);
  assert.equal(stalledOnline.disabled,false);
  const stalledBrowser = await scenario([failed,failed],ai,{silentBrowser:true});
  assert.equal(stalledBrowser.disabled,false);
  assert.equal(stalledBrowser.answer,'Halo Rani!');
  assert.match(stalledBrowser.status,/Gagal mengucapkan jawaban/);
  const aiFailure = await scenario([], {ok:false,json:async()=>({error:'Ollama offline'})});
  assert.equal(aiFailure.answer,'Jawaban lama');
  assert.match(aiFailure.status,/Gagal membuat jawaban/);
  console.log('PASS: voice retries, browser fallback, and answer survives AI failure');
})().catch(err=>{console.error(err);process.exitCode=1});
