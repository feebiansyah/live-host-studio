    const idle = document.getElementById('idle');
    const talk = document.getElementById('talk');
    const happy = document.getElementById('happy');
    const happyClosed = document.getElementById('happyClosed');
    const surprised = document.getElementById('surprised');
    const surprisedClosed = document.getElementById('surprisedClosed');
    const status = document.getElementById('status');
    const answer = document.getElementById('answer');
    const button = document.getElementById('ask');
    const liveStatus = document.getElementById('liveStatus');
    const messages = document.getElementById('messages');
    const idleChat = document.getElementById('idleChat');
    const modelSelect = document.getElementById('model');
    const personaInput = document.getElementById('persona');
    const hostNameInput = document.getElementById('hostName');
    const hostAgeInput = document.getElementById('hostAge');
    const hostBioInput = document.getElementById('hostBio');
    const hostSpeechInput = document.getElementById('hostSpeech');
    const hostReactionsInput = document.getElementById('hostReactions');
    const feedbackStatus = document.getElementById('feedbackStatus');
    const correction = document.getElementById('correction');
    const screenVideo = document.getElementById('screenVideo');
    const screenCanvas = document.getElementById('screenCanvas');
    const screenPreview = document.getElementById('screenPreview');
    const screenStatus = document.getElementById('screenStatus');
    const visionResult = document.getElementById('visionResult');
    const scoreAreas = { left:null, right:null };
    let manualWins = false;
    let autoBoxMisses = 0;
    let screenStream = null;
    let selectingScore = null;
    let dragStart = null;
    let tentativeArea = null;
    let readingScore = false;
    let candidateScore = null;
    let candidateCount = 0;
    let verifiedScore = null;
    let lastVerifiedScore = null;
    let pendingScoreReaction = null;
    let candidateCars = null;
    let carReads = 0;
    let verifiedCars = null;
    let lastVerifiedCars = null;
    let pendingCarReaction = null;
    let candidateBar = null;
    let barReads = 0;
    let verifiedBar = null;
    let lastVerifiedBar = null;
    let pendingBarReaction = null;
    let lastScoreReactionAt = 0;
    function activeScores() { return verifiedScore && Date.now() - verifiedScore.at < 45000 ? verifiedScore : null; }
    function activeScene() {
      const bar = verifiedBar && Date.now() - verifiedBar.at < 45000 ? verifiedBar : null;
      const cars = verifiedCars && Date.now() - verifiedCars.at < 45000 ? verifiedCars : null;
      return bar || cars ? { leader:bar?.leader || null, carsIndonesia:cars?.indonesia ?? null, carsMalaysia:cars?.malaysia ?? null,
        at:Math.min(bar?.at || Date.now(), cars?.at || Date.now()) } : null;
    }
    function resetScores() {
      candidateScore = null;
      candidateCount = 0;
      verifiedScore = null;
      lastVerifiedScore = null;
      pendingScoreReaction = null;
      autoBoxMisses = 0;
      candidateCars = null;
      carReads = 0;
      verifiedCars = null;
      lastVerifiedCars = null;
      pendingCarReaction = null;
      candidateBar = null;
      barReads = 0;
      verifiedBar = null;
      lastVerifiedBar = null;
      pendingBarReaction = null;
      visionResult.textContent = 'Data layar direset. Menunggu dua pembacaan skor yang sama sebelum dipakai host.';
    }
    function updateScoreButtons() {
      const active = Boolean(screenStream);
      document.getElementById('stopGame').disabled = !active;
      document.getElementById('autoWins').disabled = !active;
      document.getElementById('markLeft').disabled = !active;
      document.getElementById('markRight').disabled = !active;
      document.getElementById('readScores').disabled = !active || readingScore || (manualWins && (!scoreAreas.left || !scoreAreas.right));
      document.getElementById('sayScores').disabled = (!activeScores() && !activeScene()) || readingScore;
    }
    function stopGameCapture() {
      if (screenStream) screenStream.getTracks().forEach(track => track.stop());
      screenStream = null;
      screenVideo.srcObject = null;
      screenPreview.hidden = true;
      selectingScore = null;
      dragStart = null;
      tentativeArea = null;
      manualWins = false;
      scoreAreas.left = scoreAreas.right = null;
      resetScores();
      updateScoreButtons();
      screenStatus.textContent = 'Pembacaan game dihentikan.';
      visionResult.textContent = 'Scan berhenti. Host tidak memakai skor layar yang lama.';
    }
    function drawScoreAreas() {
      if (!screenStream || !screenCanvas.width) return;
      const ctx = screenCanvas.getContext('2d');
      ctx.clearRect(0, 0, screenCanvas.width, screenCanvas.height);
      for (const [side, area] of Object.entries(scoreAreas)) {
        if (!area) continue;
        ctx.strokeStyle = side === 'left' ? '#ff426a' : '#68a0ff';
        ctx.lineWidth = Math.max(2, screenCanvas.width / 320);
        ctx.strokeRect(area.x, area.y, area.w, area.h);
      }
      if (tentativeArea && selectingScore) {
        ctx.strokeStyle = selectingScore === 'left' ? '#ff426a' : '#68a0ff';
        ctx.lineWidth = Math.max(2, screenCanvas.width / 320);
        ctx.strokeRect(tentativeArea.x, tentativeArea.y, tentativeArea.w, tentativeArea.h);
      }
    }
    let activeProfile = { id:'country-push', name:'Country Push', vision:'country-push', idleTopics:[] };
    function isCountryPush() { return activeProfile.vision === 'country-push'; }
    function detectWinAreas() {
      const w = screenVideo.videoWidth, h = screenVideo.videoHeight;
      const topH = Math.min(h, Math.round(w * 0.17));
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = topH;
      const ctx = canvas.getContext('2d', { willReadFrequently:true });
      ctx.drawImage(screenVideo, 0, 0, w, topH, 0, 0, w, topH);
      return findWinBoxes(ctx.getImageData(0, 0, w, topH).data, w, topH);
    }
    function setAutoWins() {
      manualWins = false;
      const boxes = isCountryPush() ? detectWinAreas() : null;
      scoreAreas.left = boxes?.left || null;
      scoreAreas.right = boxes?.right || null;
      drawScoreAreas();
      resetScores();
      updateScoreButtons();
      screenStatus.textContent = boxes ? 'Kotak Wins ditemukan otomatis. Klik Baca skor sekarang; tandai manual bila posisinya keliru.'
        : 'Kotak Wins belum ditemukan. Pastikan jendela Country Push terlihat, atau tandai kedua angka Wins manual.';
      visionResult.textContent = boxes ? 'Area angka Wins ditemukan. Ini belum hasil OCR; tunggu dua pembacaan yang sama.'
        : 'Area Wins belum ditemukan otomatis. Tandai kedua angka manual atau tampilkan papan skor penuh.';
    }
    document.getElementById('pickGame').addEventListener('click', async () => {
      if (!isCountryPush()) { screenStatus.textContent = 'Game ini belum punya pembaca layar. Host tetap memakai fakta game untuk menjawab chat.'; return; }
      if (!navigator.mediaDevices?.getDisplayMedia) { screenStatus.textContent = 'Browser ini tidak mendukung pemilihan jendela game.'; return; }
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({ video:{ frameRate:10 }, audio:false });
        stopGameCapture();
        screenStream = stream;
        screenVideo.srcObject = stream;
        stream.getVideoTracks()[0].addEventListener('ended', () => { if (screenStream === stream) stopGameCapture(); });
        await screenVideo.play();
        screenCanvas.width = screenVideo.videoWidth;
        screenCanvas.height = screenVideo.videoHeight;
        screenPreview.hidden = false;
        setAutoWins();
      } catch (err) { screenStatus.textContent = `Gagal memilih jendela: ${err.message}`; }
    });
    document.getElementById('stopGame').addEventListener('click', stopGameCapture);
    document.getElementById('autoWins').addEventListener('click', setAutoWins);
    for (const [buttonId, side] of [['markLeft','left'],['markRight','right']]) {
      document.getElementById(buttonId).addEventListener('click', () => {
        if (!manualWins) { scoreAreas.left = scoreAreas.right = null; manualWins = true; resetScores(); }
        selectingScore = side;
        tentativeArea = null;
        drawScoreAreas();
        updateScoreButtons();
        screenStatus.textContent = `Tarik kotak tepat pada angka Wins ${side === 'left' ? 'Indonesia (merah)' : 'Malaysia (biru)'} di bagian atas.`;
      });
    }
    function canvasPoint(event) {
      const rect = screenCanvas.getBoundingClientRect();
      return { x:Math.max(0,Math.min(screenCanvas.width,(event.clientX-rect.left)*screenCanvas.width/rect.width)),
        y:Math.max(0,Math.min(screenCanvas.height,(event.clientY-rect.top)*screenCanvas.height/rect.height)) };
    }
    screenCanvas.addEventListener('pointerdown', event => {
      if (!selectingScore || !screenStream) return;
      dragStart = canvasPoint(event);
      screenCanvas.setPointerCapture(event.pointerId);
    });
    screenCanvas.addEventListener('pointermove', event => {
      if (!dragStart || !selectingScore) return;
      const end = canvasPoint(event);
      tentativeArea = { x:Math.min(dragStart.x,end.x), y:Math.min(dragStart.y,end.y), w:Math.abs(end.x-dragStart.x), h:Math.abs(end.y-dragStart.y) };
      drawScoreAreas();
    });
    screenCanvas.addEventListener('pointerup', event => {
      if (!dragStart || !selectingScore) return;
      const end = canvasPoint(event);
      const area = { x:Math.floor(Math.min(dragStart.x,end.x)), y:Math.floor(Math.min(dragStart.y,end.y)),
        w:Math.ceil(Math.abs(end.x-dragStart.x)), h:Math.ceil(Math.abs(end.y-dragStart.y)) };
      dragStart = null;
      tentativeArea = null;
      if (area.w < 8 || area.h < 8 || area.w > screenCanvas.width * 0.18 || area.h > screenCanvas.height * 0.13) {
        drawScoreAreas();
        screenStatus.textContent = 'Kotak harus kecil, hanya mengelilingi angka Wins (misalnya angka 0), tanpa kotak tim, ikon, atau langit. Coba tarik lagi.';
        return;
      }
      scoreAreas[selectingScore] = area;
      selectingScore = null;
      drawScoreAreas();
      resetScores();
      updateScoreButtons();
      screenStatus.textContent = scoreAreas.left && scoreAreas.right ? 'Dua angka Wins sudah ditandai. Klik Baca skor sekarang.' : 'Area pertama tersimpan. Tandai angka Wins tim lainnya.';
      visionResult.textContent = scoreAreas.left && scoreAreas.right
        ? 'Area manual siap. Klik Baca skor; hasil belum terverifikasi.' : 'Tandai angka tim kedua untuk mulai OCR.';
    });
    function scoreImage(area, gray = false) {
      const canvas = document.createElement('canvas');
      const factor = Math.min(3, 800 / Math.max(area.w,area.h));
      canvas.width = Math.max(1,Math.ceil(area.w * factor));
      canvas.height = Math.max(1,Math.ceil(area.h * factor));
      const ctx = canvas.getContext('2d');
      if (gray) ctx.filter = 'grayscale(1)';
      ctx.drawImage(screenVideo,area.x,area.y,area.w,area.h,0,0,canvas.width,canvas.height);
      return gray ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.78);
    }
    function hudCenters() {
      return (scoreAreas.left.y + scoreAreas.left.h / 2 + scoreAreas.right.y + scoreAreas.right.h / 2) / 2;
    }
    function carAreas() {
      const w = screenVideo.videoWidth, h = screenVideo.videoHeight;
      const y = Math.round(hudCenters() + h * 0.053);
      const boxH = Math.round(h * 0.044);
      return { left:{ x:Math.round(w * 0.052), y, w:Math.round(w * 0.048), h:boxH },
        right:{ x:Math.round(w * 0.895), y, w:Math.round(w * 0.055), h:boxH } };
    }
    function currentBar() {
      const w = screenVideo.videoWidth, h = screenVideo.videoHeight;
      const y = Math.round(hudCenters() + h * 0.082);
      if (y < 5 || y + 5 >= h) return null;
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = 11;
      const ctx = canvas.getContext('2d', { willReadFrequently:true });
      ctx.drawImage(screenVideo, 0, y - 5, w, 11, 0, 0, w, 11);
      return readHudBar(ctx.getImageData(0, 0, w, 11).data, w, 11);
    }
    async function readGameScores() {
      if (readingScore || !screenStream || !screenVideo.videoWidth || (manualWins && (!scoreAreas.left || !scoreAreas.right))) return;
      readingScore = true;
      updateScoreButtons();
      const stream = screenStream;
      screenStatus.textContent = 'Sedang membaca dua angka skor…';
      visionResult.textContent = 'OCR sedang membaca angka Wins…';
      try {
        if (!manualWins) {
          const boxes = isCountryPush() ? detectWinAreas() : null;
          if (!boxes) {
            autoBoxMisses++;
            if (!scoreAreas.left || !scoreAreas.right || autoBoxMisses > 3) {
              screenStatus.textContent = 'Kotak Wins belum ditemukan. Pastikan seluruh papan skor terlihat, atau tandai kedua angka Wins manual.';
              visionResult.textContent = activeScores() ? 'Pencarian area gagal; skor terverifikasi terakhir masih berlaku sebentar.'
                : 'Scan gagal: area Wins belum ditemukan. Host tidak akan menyebut skor.';
              return;
            }
            screenStatus.textContent = 'Pencarian kotak sesaat gagal; mencoba posisi Wins terakhir.';
          } else {
            autoBoxMisses = 0;
            scoreAreas.left = boxes.left;
            scoreAreas.right = boxes.right;
            drawScoreAreas();
          }
        }
        const countryPush = document.getElementById('extraHud').checked && isCountryPush();
        const bar = countryPush ? currentBar() : null;
        const cars = countryPush ? carAreas() : null;
        const response = await fetch('/api/game/score', { method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({left:scoreImage(scoreAreas.left),right:scoreImage(scoreAreas.right),
            leftGray:scoreImage(scoreAreas.left,true),rightGray:scoreImage(scoreAreas.right,true),
            autoWins:!manualWins,leftHint:manualWins ? null : scoreAreas.left.oneHint,
            rightHint:manualWins ? null : scoreAreas.right.oneHint,
            ...(cars ? { countLeft:scoreImage(cars.left),countRight:scoreImage(cars.right),
              countLeftGray:scoreImage(cars.left,true),countRightGray:scoreImage(cars.right,true) } : {})}) });
        const data = await response.json();
        if (stream !== screenStream) return;
        if (!response.ok) throw new Error(data.error || 'Pembaca skor gagal.');
        const winsReadable = Number.isInteger(data.left.score) && Number.isInteger(data.right.score);
        if (winsReadable) {
          const key = `${data.left.score}:${data.right.score}`;
          candidateCount = key === candidateScore ? candidateCount + 1 : 1;
          candidateScore = key;
          if (candidateCount >= 2) {
            verifiedScore = { indonesia:data.left.score, malaysia:data.right.score, at:Date.now() };
            if (lastVerifiedScore && Date.now() - lastVerifiedScore.at < 60000 &&
                (lastVerifiedScore.indonesia !== verifiedScore.indonesia || lastVerifiedScore.malaysia !== verifiedScore.malaysia) &&
                liveConnected && document.getElementById('scoreReactions').checked) {
              pendingScoreReaction = { before:lastVerifiedScore, after:verifiedScore, at:Date.now() };
            }
            lastVerifiedScore = verifiedScore;
          }
        } else { candidateScore = null; candidateCount = 0; if (!activeScores()) verifiedScore = null; }
        if (Number.isInteger(data.countLeft?.score) && Number.isInteger(data.countRight?.score)) {
          const carKey = `${data.countLeft.score}:${data.countRight.score}`;
          carReads = carKey === candidateCars ? carReads + 1 : 1;
          candidateCars = carKey;
          if (carReads >= 2) {
            const next = { indonesia:data.countLeft.score, malaysia:data.countRight.score, at:Date.now() };
            if (lastVerifiedCars && Date.now() - lastVerifiedCars.at < 60000 &&
                (lastVerifiedCars.indonesia !== next.indonesia || lastVerifiedCars.malaysia !== next.malaysia) &&
                liveConnected && document.getElementById('scoreReactions').checked)
              pendingCarReaction = { before:lastVerifiedCars, after:next, at:Date.now() };
            verifiedCars = next;
            lastVerifiedCars = next;
          }
        } else { candidateCars = null; carReads = 0; if (verifiedCars && Date.now() - verifiedCars.at >= 45000) verifiedCars = null; }
        if (bar) {
          barReads = bar.leader === candidateBar ? barReads + 1 : 1;
          candidateBar = bar.leader;
          if (barReads >= 2) verifiedBar = { ...bar, at:Date.now() };
          if (verifiedBar) {
            if (lastVerifiedBar && Date.now() - lastVerifiedBar.at < 60000 &&
                lastVerifiedBar.leader !== verifiedBar.leader && verifiedBar.leader !== 'imbang' &&
                liveConnected && document.getElementById('scoreReactions').checked && !pendingScoreReaction)
              pendingBarReaction = { from:lastVerifiedBar.leader, to:verifiedBar.leader, at:Date.now() };
            lastVerifiedBar = verifiedBar;
          }
        } else { candidateBar = null; barReads = 0; if (verifiedBar && Date.now() - verifiedBar.at >= 45000) verifiedBar = null; }
        const barText = countryPush ? verifiedBar
          ? ` Dorongan ${verifiedBar.leader === 'imbang' ? 'masih seimbang' : `${verifiedBar.leader === 'indonesia' ? 'Indonesia' : 'Malaysia'} unggul`}.`
          : ' Penanda VS belum terbaca.' : '';
        const carText = verifiedCars ? ` Mobil pendorong ${verifiedCars.indonesia}-${verifiedCars.malaysia}.` : '';
        const winsText = winsReadable
          ? `Terbaca Wins Indonesia ${data.left.score}, Malaysia ${data.right.score}. ${candidateCount >= 2 ? 'Terverifikasi.' : 'Menunggu satu pembacaan sama lagi.'}`
          : manualWins ? 'Angka Wins belum jelas. Tandai ulang kotak manual tepat pada angka Wins.'
            : 'Angka Wins otomatis belum jelas. Tandai kedua angka Wins manual jika tetap gagal.';
        screenStatus.textContent = `${winsText}${barText}${carText}`;
        visionResult.textContent = candidateCount >= 2 && activeScores()
          ? `OCR terverifikasi pukul ${new Date(verifiedScore.at).toLocaleTimeString('id-ID')}: Wins Indonesia ${verifiedScore.indonesia}, Malaysia ${verifiedScore.malaysia}.${carText}${barText}`
          : winsReadable ? `OCR sementara: Indonesia ${data.left.score}, Malaysia ${data.right.score}. Menunggu satu pembacaan sama lagi.`
            : activeScores() ? 'OCR saat ini belum jelas; skor terakhir masih berlaku sebentar.'
              : 'OCR belum berhasil membaca kedua angka Wins. Host tidak akan menebak skor.';
      } catch (err) { if (stream === screenStream) {
        screenStatus.textContent = err.message;
        visionResult.textContent = `Scan gagal: ${err.message}`;
      } }
      finally { readingScore = false; updateScoreButtons(); }
    }
    document.getElementById('readScores').addEventListener('click', readGameScores);
    setInterval(() => { if (document.getElementById('autoScores').checked) readGameScores(); },8000);
    document.getElementById('game').addEventListener('input', resetScores);
    document.getElementById('extraHud').addEventListener('change', resetScores);
    let lastAnswered = null;
    let examples;
    try { examples = JSON.parse(localStorage.getItem('vtuberExamples') || '[]'); }
    catch { examples = []; }
    if (!Array.isArray(examples)) examples = [];
    function showExampleCount(message = '') { feedbackStatus.textContent = `${message}${message ? ' ' : ''}${examples.length} contoh tersimpan di browser ini.`; }
    function saveExample(newAnswer) {
      if (!lastAnswered) { showExampleCount('Buat jawaban komentar dulu.'); return; }
      const newText = String(newAnswer || '').trim();
      if (!newText || newText.length > 220) { showExampleCount('Jawaban koreksi masih kosong atau terlalu panjang.'); return; }
      examples = [{ comment: lastAnswered.comment.slice(0, 120), answer: newText }, ...examples]
        .filter((item, index, all) => all.findIndex(other => other.comment.toLowerCase() === item.comment.toLowerCase()) === index).slice(0, 12);
      localStorage.setItem('vtuberExamples', JSON.stringify(examples));
      correction.value = '';
      showExampleCount('Contoh disimpan.');
    }
    document.getElementById('saveGood').addEventListener('click', () => saveExample(lastAnswered?.answer));
    document.getElementById('saveCorrection').addEventListener('click', () => saveExample(correction.value));
    document.getElementById('clearExamples').addEventListener('click', () => {
      examples = [];
      localStorage.removeItem('vtuberExamples');
      showExampleCount('Semua contoh di browser ini dihapus.');
    });
    showExampleCount();
    // The comparison selected Qwen 3 for this host. Migrate the previous
    // default once; a later manual selection remains the operator's choice.
    if (localStorage.getItem('vtuberModelDefaultV2') !== 'qwen3:4b-instruct') {
      const previousModel = localStorage.getItem('vtuberModel');
      if (!previousModel || previousModel === 'qwen2.5:7b-instruct')
        localStorage.setItem('vtuberModel', 'qwen3:4b-instruct');
      localStorage.setItem('vtuberModelDefaultV2', 'qwen3:4b-instruct');
    }
    modelSelect.value = localStorage.getItem('vtuberModel') || 'qwen3:4b-instruct';
    // Apply the requested Fanny profile once, including on browsers that had
    // an older name saved. Later edits continue to persist normally.
    if (localStorage.getItem('vtuberProfileVersion') !== 'fanny-v1') {
      for (const [field, key] of [[personaInput,'vtuberPersona'],[hostNameInput,'vtuberHostName'],[hostAgeInput,'vtuberHostAge'],[hostBioInput,'vtuberHostBio'],[hostSpeechInput,'vtuberHostSpeech'],[hostReactionsInput,'vtuberHostReactions']])
        localStorage.setItem(key, field.defaultValue);
      localStorage.setItem('vtuberProfileVersion', 'fanny-v1');
    }
    personaInput.value = localStorage.getItem('vtuberPersona') ?? personaInput.value;
    hostNameInput.value = localStorage.getItem('vtuberHostName') ?? hostNameInput.defaultValue;
    for (const [field, key] of [[hostAgeInput,'vtuberHostAge'],[hostBioInput,'vtuberHostBio'],[hostSpeechInput,'vtuberHostSpeech'],[hostReactionsInput,'vtuberHostReactions']]) {
      field.value = localStorage.getItem(key) || '';
      field.addEventListener('input', () => localStorage.setItem(key, field.value));
    }
    modelSelect.addEventListener('change', () => localStorage.setItem('vtuberModel', modelSelect.value));
    personaInput.addEventListener('change', () => localStorage.setItem('vtuberPersona', personaInput.value));
    hostNameInput.addEventListener('input', () => localStorage.setItem('vtuberHostName', hostNameInput.value));
    const voiceSelect = document.getElementById('voice');
    const voiceHint = document.getElementById('voiceHint');
    const engine = document.getElementById('engine');
    engine.value = localStorage.getItem('vtuberEngine') === 'chrome' ? 'chrome' : 'edge';
    function updateEngine() {
      localStorage.setItem('vtuberEngine', engine.value);
      document.getElementById('browserSettings').hidden = engine.value === 'edge';
      voiceHint.textContent = engine.value === 'edge'
        ? 'Gadis Neural memakai internet dan tidak meniru rekaman referensi. Klik Dengar contoh suara untuk mencoba.'
        : voiceHint.textContent;
    }
    engine.addEventListener('change', () => {
      updateEngine();
      if (engine.value === 'chrome') loadVoices();
    });
    updateEngine();
    const savedVoice = localStorage.getItem('vtuberVoice') || '';
    function loadVoices() {
      if (!('speechSynthesis' in window)) {
        voiceSelect.disabled = true;
        voiceHint.textContent = 'Browser ini tidak menyediakan suara.';
        return;
      }
      const voices = speechSynthesis.getVoices();
      const indonesian = voices.filter(v => /^id([-_]|$)/i.test(v.lang));
      const options = indonesian.length ? indonesian : voices;
      const chosen = voiceSelect.value || savedVoice;
      voiceSelect.replaceChildren();
      for (const v of options) {
        const option = document.createElement('option');
        option.value = v.voiceURI;
        option.textContent = `${v.name} (${v.lang})`;
        voiceSelect.append(option);
      }
      if (options.some(v => v.voiceURI === chosen)) voiceSelect.value = chosen;
      if (engine.value !== 'chrome') return;
      voiceHint.textContent = !voices.length
        ? 'Daftar suara sedang dimuat; coba beberapa detik lagi.'
        : indonesian.length
          ? `${indonesian.length} suara bahasa Indonesia tersedia. Pilih lalu dengarkan contoh.`
          : 'Belum ada suara bahasa Indonesia di browser ini. Suara lain mungkin salah melafalkan bahasa Indonesia.';
    }
    voiceSelect.addEventListener('change', () => localStorage.setItem('vtuberVoice', voiceSelect.value));
    if ('speechSynthesis' in window) {
      speechSynthesis.addEventListener('voiceschanged', loadVoices);
      loadVoices();
    } else loadVoices();
    document.getElementById('previewVoice').addEventListener('click', () => speak('Halo semuanya, aku siap nemenin kalian main hari ini. Yuk, ngobrol di chat!').catch(err => { status.textContent = `Gagal: ${err.message}`; }));
    let lastAuto = 0;
    let lastActivity = Date.now();
    let lastHostSpokeAt = Date.now();
    let lastIdleAttemptAt = 0;
    let pendingAutoChat = null;
    let liveConnected = false;
    const previewMode = document.getElementById('previewMode');
    const simulationStatus = document.getElementById('simulationStatus');
    let speaking = false;
    const reactionQueue = [];
    const viewerLikes = new Map();
    let lastReactionAt = 0;
    let lastChatAt = 0;
    let followTurn = 0;
    let joinTurn = 0;
    let lastJoinGreetingAt = 0;
    let currentMood = 'normal';
    let idleTurn = 0;
    let mouthTimer;
    let expressionTimer;
    let currentAudio;
    let currentSoundUrl;
    let cancelSpeaking;
    let audioGeneration = 0;
    let pauseEpoch = 0;
    let hostPaused = false;
    const pauseHost = document.getElementById('pauseHost');
    function updateAutomationSummary() {
      const labels = [['auto','chat'],['autoGifts','gift'],['autoLikes','like'],['autoFollows','follow'],['autoJoins','join'],['idleChat','obrolan sepi']];
      const enabled = labels.filter(([id]) => document.getElementById(id).checked).map(([,label]) => label);
      document.getElementById('automationSummary').textContent = hostPaused ? 'Fanny dijeda. Event LIVE tetap terlihat.' :
        enabled.length ? `Respons otomatis: ${enabled.join(', ')}.` : 'Semua respons otomatis dimatikan di Pengaturan lanjutan.';
    }
    pauseHost.addEventListener('click', () => {
      hostPaused = !hostPaused;
      pauseHost.textContent = hostPaused ? 'Lanjutkan Fanny' : 'Jeda Fanny';
      pauseHost.setAttribute('aria-pressed', String(hostPaused));
      pauseHost.classList.toggle('paused', hostPaused);
      const state = document.getElementById('hostState');
      state.textContent = hostPaused ? 'Dijeda' : 'Siap';
      state.classList.toggle('paused', hostPaused);
      if (hostPaused) {
        pauseEpoch++;
        reactionQueue.length = 0;
        pendingAutoChat = pendingScoreReaction = pendingCarReaction = pendingBarReaction = null;
        stopSound();
        status.textContent = 'Fanny dijeda. Event LIVE masih terlihat, tetapi tidak dijawab otomatis.';
      } else lastHostSpokeAt = Date.now();
      updateAutomationSummary();
    });
    function avatarEvent(speaking) {
      fetch('/api/avatar', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({speaking, mood:currentMood}) }).catch(() => {});
    }
    function showFace(face) {
      for (const image of [idle, talk, happy, happyClosed, surprised, surprisedClosed]) image.hidden = image !== face;
    }
    function showTalk(on) {
      if (currentMood === 'hype') return showFace(on ? surprised : surprisedClosed);
      if (currentMood === 'excited') return showFace(on ? happy : happyClosed);
      showFace(on ? talk : idle);
    }
    function resetExpression() {
      currentMood = 'normal';
      document.querySelector('.avatar').dataset.mood = 'normal';
      showFace(idle);
    }
    function stopSound({ preserveExpression = false } = {}) {
      audioGeneration++;
      if (cancelSpeaking) { const done = cancelSpeaking; cancelSpeaking = null; done(); }
      speechSynthesis.cancel();
      if (currentAudio) { currentAudio.pause(); currentAudio.src = ''; currentAudio = null; }
      if (currentSoundUrl) { URL.revokeObjectURL(currentSoundUrl); currentSoundUrl = null; }
      clearInterval(mouthTimer);
      clearTimeout(expressionTimer);
      speaking = false;
      if (!preserveExpression) { resetExpression(); avatarEvent(false); }
    }
    function startTalking() {
      speaking = true;
      clearTimeout(expressionTimer);
      status.textContent = 'Sedang berbicara…';
      document.querySelector('.avatar').dataset.mood = currentMood;
      avatarEvent(true);
      showTalk(true);
      let mouthOpen = true;
      mouthTimer = setInterval(() => { mouthOpen = !mouthOpen; showTalk(mouthOpen); }, 170);
    }
    function finishTalking() {
      speaking = false;
      lastActivity = Date.now();
      lastHostSpokeAt = lastActivity;
      clearInterval(mouthTimer);
      avatarEvent(false);
      if (currentMood !== 'excited' && currentMood !== 'hype') resetExpression();
      else {
        showFace(currentMood === 'hype' ? surprisedClosed : happyClosed);
        expressionTimer = setTimeout(resetExpression, 1600);
      }
      status.textContent = 'Selesai.';
    }
    function previewExpression(mood) {
      if (speaking) return;
      clearTimeout(expressionTimer);
      currentMood = mood;
      document.querySelector('.avatar').dataset.mood = mood;
      showFace(mood === 'hype' ? surprisedClosed : happyClosed);
      avatarEvent(false);
      expressionTimer = setTimeout(resetExpression, 1600);
    }
    document.getElementById('previewHappy').addEventListener('click', () => previewExpression('excited'));
    document.getElementById('previewSurprised').addEventListener('click', () => previewExpression('hype'));
    async function speakEdge(text, generation) {
      let response;
      for (let attempt = 0; attempt < 2; attempt++) {
        if (generation !== audioGeneration || hostPaused) return;
        status.textContent = attempt ? 'Suara online terputus; mencoba sekali lagi…' : 'Membuat suara Gadis Neural…';
        try {
          response = await fetch('/api/edge', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, mood:currentMood }), signal:AbortSignal.timeout(32000)
          });
          if (generation !== audioGeneration || hostPaused) return;
          if (response.ok) break;
          if (![429, 502, 503, 504].includes(response.status) || attempt) {
            const data = await response.json().catch(() => ({}));
            throw new Error(data.error || 'Suara online gagal dibuat.');
          }
        } catch (err) {
          if (attempt || (response && ![429, 502, 503, 504].includes(response.status))) throw err;
        }
        await new Promise(resolve => setTimeout(resolve, 900));
      }
      if (generation !== audioGeneration || hostPaused) return;
      currentSoundUrl = URL.createObjectURL(await response.blob());
      if (generation !== audioGeneration || hostPaused) { URL.revokeObjectURL(currentSoundUrl); currentSoundUrl = null; return; }
      const player = new Audio(currentSoundUrl);
      currentAudio = player;
      let completed = false;
      try {
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('Pemutaran suara terlalu lama.')), 35000);
          cancelSpeaking = () => { clearTimeout(timer); resolve(); };
          player.onplay = () => { if (generation === audioGeneration) startTalking(); };
          player.onended = () => { clearTimeout(timer); resolve(); };
          player.onerror = () => { clearTimeout(timer); reject(new Error('Audio tidak bisa diputar.')); };
          player.play().catch(err => { clearTimeout(timer); reject(err); });
        });
        completed = true;
      } finally {
        if (generation === audioGeneration) {
          cancelSpeaking = null;
          player.pause();
          player.src = '';
          currentAudio = null;
          URL.revokeObjectURL(currentSoundUrl);
          currentSoundUrl = null;
          if (completed) finishTalking();
          else { speaking = false; clearInterval(mouthTimer); resetExpression(); avatarEvent(false); }
        }
      }
    }
    async function speak(text, mood = 'normal') {
      stopSound();
      const generation = audioGeneration;
      currentMood = ['normal', 'excited', 'hype', 'soft', 'annoyed'].includes(mood) ? mood : 'normal';
      if (engine.value === 'edge') {
        try { return await speakEdge(text,generation); }
        catch (err) {
          if (generation !== audioGeneration || hostPaused) return;
          console.warn('Gadis Neural gagal; mencoba suara browser:', err);
          if (!('speechSynthesis' in window)) throw err;
          status.textContent = 'Suara online gagal; memakai suara browser cadangan…';
          await speakBrowser(text, generation);
          if (generation === audioGeneration) status.textContent = 'Selesai dengan suara browser cadangan.';
          return;
        }
      }
      return speakBrowser(text, generation);
    }
    async function speakBrowser(text, generation) {
      if (!('speechSynthesis' in window)) throw new Error('Suara browser tidak tersedia.');
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'id-ID';
      utterance.rate = { normal:1.03, excited:1.09, hype:1.15, soft:0.94, annoyed:1.1 }[currentMood];
      utterance.pitch = { normal:1, excited:1.04, hype:1.08, soft:0.98, annoyed:1.02 }[currentMood];
      const voice = speechSynthesis.getVoices().find(v => v.voiceURI === voiceSelect.value) || speechSynthesis.getVoices().find(v => /^id([-_]|$)/i.test(v.lang));
      if (voice) utterance.voice = voice;
      let completed = false;
      try {
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('Suara browser tidak selesai dalam 35 detik.')), 35000);
          cancelSpeaking = () => { clearTimeout(timer); resolve(); };
          utterance.onstart = () => { if (generation === audioGeneration) startTalking(); };
          utterance.onend = () => { clearTimeout(timer); resolve(); };
          utterance.onerror = event => { clearTimeout(timer); reject(new Error(event.error || 'Browser gagal berbicara.')); };
          try { speechSynthesis.speak(utterance); }
          catch (err) { clearTimeout(timer); reject(err); }
        });
        completed = true;
      } finally {
        if (generation === audioGeneration) {
          cancelSpeaking = null;
          if (completed) finishTalking();
          else { speechSynthesis.cancel(); speaking = false; clearInterval(mouthTimer); resetExpression(); avatarEvent(false); }
        }
      }
    }
    async function answerComment(viewer, comment, idlePrompt = false, gameEvent = false) {
      const chatAtStart = lastChatAt;
      const reactionAtStart = lastReactionAt;
      const requestEpoch = pauseEpoch;
      button.disabled = true;
      stopSound();
      status.textContent = 'AI sedang menyusun jawaban…';
      let generated = false;
      try {
        const response = await fetch('/api/reply', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ gameProfileId:activeProfile.id, persona: personaInput.value, hostName: hostNameInput.value,
            hostAge:hostAgeInput.value, hostBio:hostBioInput.value, hostSpeech:hostSpeechInput.value, hostReactions:hostReactionsInput.value,
            model: modelSelect.value, viewer, comment, idle: idlePrompt, event:gameEvent, examples, scores:activeScores(), scene:activeScene() }),
          signal:AbortSignal.timeout(43000)
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Tidak bisa menghubungi AI.');
        if ((hostPaused || pauseEpoch !== requestEpoch) && (idlePrompt || liveConnected)) return;
        if (idlePrompt && (lastChatAt !== chatAtStart || lastReactionAt !== reactionAtStart)) return;
        answer.textContent = data.answer;
        generated = true;
        if (!idlePrompt) lastAnswered = { comment, answer: data.answer };
        status.textContent = `AI menjawab dalam ${data.seconds || '?'} detik.`;
        await speak(data.answer, data.mood);
      } catch (err) {
        status.textContent = generated
          ? `Gagal mengucapkan jawaban: ${err.message}. Teks jawaban tetap terlihat di bawah.`
          : `Gagal membuat jawaban: ${err.message}`;
        lastHostSpokeAt = Date.now();
      }
      finally { button.disabled = false; setTimeout(maybeAnswerPendingChat, 0); }
    }
    button.addEventListener('click', () => answerComment(document.getElementById('viewer').value, document.getElementById('comment').value));
    previewMode.addEventListener('change', () => {
      if (previewMode.checked && liveConnected) {
        previewMode.checked = false;
        simulationStatus.textContent = 'Putuskan koneksi LIVE dahulu sebelum tes lokal.';
        return;
      }
      lastHostSpokeAt = Date.now();
      if (!previewMode.checked) reactionQueue.length = 0;
      simulationStatus.textContent = previewMode.checked
        ? 'Tes lokal aktif; host membuka topik otomatis sesuai jeda yang dipilih.'
        : 'Tes lokal dihentikan.';
    });
    document.getElementById('simulateChat').addEventListener('click', async event => {
      if (liveConnected || button.disabled || speaking) { simulationStatus.textContent = 'Tunggu host selesai, atau putuskan koneksi LIVE dahulu.'; return; }
      const comment = document.getElementById('comment').value;
      const viewer = document.getElementById('viewer').value;
      const target = event.currentTarget;
      button.disabled = true;
      target.disabled = true;
      try {
        const response = await fetch('/api/memory/preview', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ comment }) });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Simulasi gagal.');
        simulationStatus.textContent = data.message;
        lastActivity = Date.now();
        await answerComment(viewer, comment);
      } catch (err) { simulationStatus.textContent = `Gagal: ${err.message}`; }
      finally { button.disabled = false; target.disabled = false; }
    });
    document.getElementById('simulateTopic').addEventListener('click', () => {
      if (liveConnected || button.disabled || speaking || reactionQueue.length) { simulationStatus.textContent = 'Tunggu host selesai atau putuskan koneksi LIVE dahulu.'; return; }
      simulationStatus.textContent = 'Host sedang membuka topik dari obrolan lokal bila tersedia.';
      lastHostSpokeAt = Date.now();
      answerComment('penonton', nextIdlePrompt(), true);
    });
    document.getElementById('simulateFollow').addEventListener('click', () => {
      if (liveConnected) { simulationStatus.textContent = 'Putuskan LIVE dahulu sebelum tes lokal.'; return; }
      if (!previewMode.checked) { previewMode.checked = true; previewMode.dispatchEvent(new Event('change')); }
      const viewer = document.getElementById('viewer').value.trim();
      if (!viewer) { simulationStatus.textContent = 'Isi Nama penonton dahulu.'; return; }
      simulationStatus.textContent = `Simulasi follow dari ${viewer} dimasukkan ke antrean reaksi.`;
      if (autoFollows.checked) enqueueReaction({ type:'follow', viewer });
      else simulationStatus.textContent = 'Centang Sapa penonton yang baru follow untuk mendengar reaksinya.';
    });
    document.getElementById('simulateJoin').addEventListener('click', () => {
      if (liveConnected) { simulationStatus.textContent = 'Putuskan LIVE dahulu sebelum tes lokal.'; return; }
      if (!previewMode.checked) { previewMode.checked = true; previewMode.dispatchEvent(new Event('change')); }
      const viewer = document.getElementById('viewer').value.trim();
      if (!viewer) { simulationStatus.textContent = 'Isi Nama penonton dahulu.'; return; }
      simulationStatus.textContent = `Simulasi ${viewer} masuk ke LIVE dimasukkan ke antrean sapaan.`;
      if (autoJoins.checked) enqueueReaction({ type:'join', viewer });
      else simulationStatus.textContent = 'Centang Sambut penonton yang masuk untuk mendengar sapaannya.';
    });
    const autoGifts = document.getElementById('autoGifts');
    const autoLikes = document.getElementById('autoLikes');
    const autoFollows = document.getElementById('autoFollows');
    const autoJoins = document.getElementById('autoJoins');
    for (const id of ['auto','autoGifts','autoLikes','autoFollows','autoJoins','idleChat','autoScores','extraHud','scoreReactions']) {
      const toggle = document.getElementById(id);
      const saved = localStorage.getItem(`vtuber-toggle-${id}`);
      if (saved === 'true' || saved === 'false') toggle.checked = saved === 'true';
      toggle.addEventListener('change', () => localStorage.setItem(`vtuber-toggle-${id}`, String(toggle.checked)));
      toggle.addEventListener('change', updateAutomationSummary);
    }
    updateAutomationSummary();
    const likeProgress = document.getElementById('likeProgress');
    const mediumGift = document.getElementById('mediumGift');
    const bigGift = document.getElementById('bigGift');
    const likeGoal = document.getElementById('likeGoal');
    const giftPrices = document.getElementById('giftPrices');
    giftPrices.value = localStorage.getItem('vtuber-giftPrices') || '';
    giftPrices.addEventListener('input', () => localStorage.setItem('vtuber-giftPrices', giftPrices.value));
    function manualGiftPrice(name) {
      const target = String(name || '').trim().toLocaleLowerCase('id');
      for (const line of giftPrices.value.split(/\r?\n/).slice(0, 60)) {
        const parts = line.match(/^\s*(.+?)\s*=\s*(\d+)\s*$/);
        if (parts && parts[1].trim().toLocaleLowerCase('id') === target) {
          const price = Number(parts[2]);
          return Number.isSafeInteger(price) && price > 0 && price <= 1000000 ? price : null;
        }
      }
      return null;
    }
    for (const input of [mediumGift, bigGift, likeGoal]) {
      const saved = Number(localStorage.getItem(`vtuber-${input.id}`));
      if (Number.isSafeInteger(saved) && saved >= Number(input.min) && saved <= Number(input.max)) input.value = saved;
      input.addEventListener('change', () => {
        const number = Math.min(Number(input.max), Math.max(Number(input.min), Math.floor(Number(input.value) || Number(input.defaultValue))));
        input.value = number;
        localStorage.setItem(`vtuber-${input.id}`, String(number));
      });
    }
    function setting(input) {
      return Math.min(Number(input.max), Math.max(Number(input.min), Math.floor(Number(input.value) || Number(input.defaultValue))));
    }
    function cleanName(value, fallback = 'kak') {
      return String(value || fallback).replace(/[^\p{Script=Latin}\p{Number} ._-]/gu, '').trim().slice(0, 35) || fallback;
    }
    function enqueueReaction(event) {
      if (hostPaused) return;
      const item = { ...event, at:Date.now() };
      const priority = { gift:0, follow:1, like:2, join:3 };
      const firstLowerPriority = reactionQueue.findIndex(entry => priority[entry.type] > priority[item.type]);
      if (firstLowerPriority < 0) reactionQueue.push(item);
      else reactionQueue.splice(firstLowerPriority, 0, item);
      if (reactionQueue.length > 8) reactionQueue.pop();
    }
    function reactionLine(item) {
      const who = cleanName(item.viewer);
      if (item.type === 'like') return { line:`Wah, makasih ${who}, sudah ${item.milestone} like! Semangatnya kerasa banget.`, mood:'excited' };
      if (item.type === 'follow') {
        if (!isCountryPush()) return { line:`Makasih udah follow, ${who}! Senang kamu mampir, lagi main ${activeProfile.name} sambil ngobrol nih.`, mood:'excited' };
        const lines = [
          `Eh, makasih udah follow, ${who}! Senang kamu mampir, lagi tim siapa nih?`,
          `Makasih follow-nya, ${who}! Selamat datang, ngobrol aja bareng aku ya.`,
          `Wah, ${who} baru follow! Makasih ya, semoga betah main bareng di sini.`
        ];
        return { line:lines[followTurn++ % lines.length], mood:'excited' };
      }
      if (item.type === 'join') {
        if (!isCountryPush()) return { line:`Halo ${who}, welcome! ${activeProfile.joinLine || `Lagi main ${activeProfile.name} sambil ngobrol nih.`}`, mood:'normal' };
        const lines = [
          `Eh, ${who} masuk! Welcome ya, pilih tim Indonesia atau Malaysia di chat kalau mau ikutan.`,
          `Halo ${who}, selamat datang! Lagi Country Push nih, kamu mau dukung tim yang mana?`,
          `${who}, welcome ke live! Santai aja, kalau mau ikut main tinggal pilih tim di chat.`
        ];
        return { line:lines[joinTurn++ % lines.length], mood:'normal' };
      }
      const gift = cleanName(item.giftName, 'hadiah');
      const mapped = activeProfile.giftActions?.find(rule => rule.gifts.some(name =>
        name.toLocaleLowerCase('id') === gift.toLocaleLowerCase('id')));
      if (mapped) {
        const line = mapped.side === 'Pahlawan'
          ? `Wah, ${who} kirim ${gift} buat ${mapped.action}, aksi Pahlawan! Makasih udah bantu gerombolan zombie.`
          : `Eh, ${who} kirim ${gift} buat ${mapped.action}, aksi Penjahat! Kamu mau ngerjain zombie ya?`;
        return { line, mood:mapped.coins >= 100 ? 'hype' : mapped.coins >= 20 ? 'excited' : 'normal' };
      }
      const total = Number.isSafeInteger(item.totalCoins) && item.totalCoins > 0 ? item.totalCoins : null;
      const high = Math.max(setting(bigGift), setting(mediumGift) + 1);
      const countText = item.count > 1 ? `${item.count} ${gift}` : gift;
      if (total >= high) return { line:`Wah, ${who}! ${countText}, total ${total} koin! Makasih banyak, kamu bikin aku kaget!`, mood:'hype' };
      if (total >= setting(mediumGift)) return { line:`Wah, makasih banyak ${who} buat ${countText}${total ? `, total ${total} koin` : ''}! Seru banget!`, mood:'excited' };
      return { line:`Makasih ya ${who} buat ${countText}! Senang kamu ikut meramaikan live.`, mood:'normal' };
    }
    function speakReactionIfReady() {
      if (hostPaused) { reactionQueue.length = 0; return; }
      if (!liveConnected && !previewMode.checked) { reactionQueue.length = 0; return; }
      for (let i = reactionQueue.length - 1; i >= 0; i--) {
        const item = reactionQueue[i];
        const enabled = { gift:autoGifts.checked, follow:autoFollows.checked, like:autoLikes.checked, join:autoJoins.checked }[item.type];
        if (Date.now() - item.at > (item.type === 'join' ? 45000 : 60000) || !enabled) reactionQueue.splice(i, 1);
      }
      if (!reactionQueue.length || button.disabled || speaking || Date.now() - lastReactionAt < 20000 ||
          (reactionQueue[0].type !== 'gift' && Date.now() - lastChatAt < 4000)) return;
      // A real chat takes precedence over social acknowledgements; gifts still go first.
      if (pendingAutoChat && reactionQueue[0].type !== 'gift') return;
      if (reactionQueue[0].type === 'join' && Date.now() - lastJoinGreetingAt < 35000) return;
      const item = reactionQueue.shift();
      const { line, mood } = reactionLine(item);
      lastReactionAt = Date.now();
      if (item.type === 'join') lastJoinGreetingAt = lastReactionAt;
      button.disabled = true;
      answer.textContent = line;
      speak(line, mood).catch(err => { status.textContent = `Gagal mengucapkan reaksi: ${err.message}`; })
        .finally(() => { button.disabled = false; });
    }
    setInterval(speakReactionIfReady, 2000);
    autoGifts.addEventListener('change', () => { if (!autoGifts.checked) {
      for (let i = reactionQueue.length - 1; i >= 0; i--) if (reactionQueue[i].type === 'gift') reactionQueue.splice(i, 1);
    } });
    autoLikes.addEventListener('change', () => { if (!autoLikes.checked) {
      viewerLikes.clear();
      for (let i = reactionQueue.length - 1; i >= 0; i--) if (reactionQueue[i].type === 'like') reactionQueue.splice(i, 1);
    } });
    autoFollows.addEventListener('change', () => { if (!autoFollows.checked) {
      for (let i = reactionQueue.length - 1; i >= 0; i--) if (reactionQueue[i].type === 'follow') reactionQueue.splice(i, 1);
    } });
    autoJoins.addEventListener('change', () => { if (!autoJoins.checked) {
      for (let i = reactionQueue.length - 1; i >= 0; i--) if (reactionQueue[i].type === 'join') reactionQueue.splice(i, 1);
    } });
    document.getElementById('sayScores').addEventListener('click', async () => {
      const scores = activeScores();
      const scene = activeScene();
      if (!scores && !scene) {
        screenStatus.textContent = 'Tunggu hingga angka Wins atau indikator game terverifikasi, lalu coba lagi.';
        updateScoreButtons();
        return;
      }
      if (button.disabled || speaking) { screenStatus.textContent = 'Host masih berbicara atau menjawab komentar. Tunggu sebentar.'; return; }
      const line = scores ? scores.indonesia === scores.malaysia
        ? `Angka Wins Indonesia ${scores.indonesia}, Malaysia ${scores.malaysia}. Masih imbang nih.`
        : scores.indonesia > scores.malaysia
          ? `Angka Wins Indonesia ${scores.indonesia}, Malaysia ${scores.malaysia}. Indonesia unggul kemenangan.`
          : `Angka Wins Malaysia ${scores.malaysia}, Indonesia ${scores.indonesia}. Malaysia unggul kemenangan.` : '';
      const cars = scene?.carsIndonesia != null && scene?.carsMalaysia != null
        ? ` Mobil pendorong Indonesia ${scene.carsIndonesia}, Malaysia ${scene.carsMalaysia}.` : '';
      const push = scene?.leader === 'imbang' ? ' Dorongan kedua tim masih seimbang.'
        : scene?.leader ? ` Dorongan ${scene.leader === 'indonesia' ? 'Indonesia' : 'Malaysia'} sedang unggul.` : '';
      pendingScoreReaction = null;
      pendingCarReaction = null;
      pendingBarReaction = null;
      lastScoreReactionAt = Date.now();
      button.disabled = true;
      const description = (line + cars + push).trim();
      answer.textContent = description;
      try { await speak(description); }
      catch (err) { status.textContent = `Gagal membacakan skor: ${err.message}`; }
      finally { button.disabled = false; updateScoreButtons(); }
    });
    function reactToScoreChange() {
      if (hostPaused) { pendingScoreReaction = pendingCarReaction = pendingBarReaction = null; return; }
      if (pendingScoreReaction && Date.now() - pendingScoreReaction.at > 40000) pendingScoreReaction = null;
      if (pendingBarReaction && Date.now() - pendingBarReaction.at > 40000) pendingBarReaction = null;
      if (pendingCarReaction && Date.now() - pendingCarReaction.at > 40000) pendingCarReaction = null;
      if (!pendingScoreReaction && !pendingBarReaction && !pendingCarReaction) return;
      if (!liveConnected || !document.getElementById('scoreReactions').checked ||
          (pendingScoreReaction && !activeScores())) {
        pendingScoreReaction = null; pendingCarReaction = null; pendingBarReaction = null; return;
      }
      if (pendingBarReaction && !activeScene()?.leader) pendingBarReaction = null;
      if (pendingCarReaction && activeScene()?.carsIndonesia == null) pendingCarReaction = null;
      if (!pendingScoreReaction && !pendingBarReaction && !pendingCarReaction) return;
      if (button.disabled || speaking || reactionQueue.length || pendingAutoChat || Date.now() - lastActivity < 8000 || Date.now() - lastScoreReactionAt < 30000) return;
      let change;
      if (pendingScoreReaction) {
        const { before, after } = pendingScoreReaction;
        change = `Angka Wins Indonesia ${before.indonesia} menjadi ${after.indonesia}; Malaysia ${before.malaysia} menjadi ${after.malaysia}.`;
        pendingScoreReaction = null;
        pendingCarReaction = null;
        pendingBarReaction = null;
      } else if (pendingCarReaction) {
        const { before, after } = pendingCarReaction;
        change = `Mobil pendorong Indonesia ${before.indonesia} menjadi ${after.indonesia}; Malaysia ${before.malaysia} menjadi ${after.malaysia}. Jangan mengarang siapa yang mengirim atau penyebabnya.`;
        pendingCarReaction = null;
        pendingBarReaction = null;
      } else {
        const { to } = pendingBarReaction;
        change = `Penanda VS pada bar bergerak ke sisi ${to === 'indonesia' ? 'Malaysia, sehingga dorongan Indonesia unggul' : 'Indonesia, sehingga dorongan Malaysia unggul'}. Belum tentu ada pemenang ronde.`;
        pendingBarReaction = null;
      }
      lastScoreReactionAt = Date.now();
      lastSceneCommentaryAt = lastScoreReactionAt;
      lastSceneCommentaryKey = currentSceneKey();
      answerComment('penonton', change, true, true);
    }
    setInterval(reactToScoreChange, 3000);
    for (const img of [idle, talk]) img.addEventListener('error', () => { status.textContent = 'Gambar tidak ditemukan. Masukkan diam.png dan bicara.png ke folder yang sama dengan start-host.bat.'; });
    async function liveAction(endpoint, payload) {
      liveStatus.textContent = 'Memproses koneksi…';
      try {
        const response = await fetch(endpoint, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload) });
        const data = await response.json();
        liveStatus.textContent = data.message || data.error || 'Tidak ada respons.';
        if (response.ok) {
          liveConnected = endpoint.endsWith('/connect');
          if (!liveConnected) { pendingScoreReaction = null; pendingAutoChat = null; reactionQueue.length = 0; viewerLikes.clear(); likeProgress.textContent = 'Belum ada event like yang terbaca dalam sesi ini.'; }
          else { if (previewMode.checked) reactionQueue.length = 0; previewMode.checked = false; lastHostSpokeAt = Date.now(); }
          lastActivity = Date.now();
        }
      } catch (err) { liveStatus.textContent = `Gagal: ${err.message}`; }
    }
    document.getElementById('connect').addEventListener('click', () => liveAction('/api/live/connect', { username:document.getElementById('username').value }));
    document.getElementById('disconnect').addEventListener('click', () => liveAction('/api/live/disconnect', {}));
    fetch('/api/live/status').then(r => r.json()).then(s => { if (s.username) { liveConnected = true; previewMode.checked = false; liveStatus.textContent = `Terhubung ke LIVE @${s.username}.`; } }).catch(() => {});
    const events = new EventSource('/api/events');
    events.onmessage = ({data}) => {
      const event = JSON.parse(data);
      if (event.type === 'status') {
        liveStatus.textContent = event.message;
        if (event.message.includes('terputus') || event.message.includes('dihentikan')) { liveConnected = false; pendingScoreReaction = null; pendingAutoChat = null; reactionQueue.length = 0; viewerLikes.clear(); likeProgress.textContent = 'Belum ada event like yang terbaca dalam sesi ini.'; }
        if (event.message.startsWith('Terhubung ke LIVE')) {
          liveConnected = true;
          if (previewMode.checked) reactionQueue.length = 0;
          previewMode.checked = false;
          lastHostSpokeAt = Date.now();
        }
        return;
      }
      if (event.type === 'follow') {
        lastActivity = Date.now();
        const row = document.createElement('div');
        row.className = 'message';
        row.textContent = `@${event.viewer} baru follow`;
        messages.prepend(row);
        while (messages.children.length > 12) messages.lastElementChild.remove();
        if (autoFollows.checked) enqueueReaction(event);
        return;
      }
      if (event.type === 'join') {
        lastActivity = Date.now();
        document.getElementById('joinStatus').textContent = `${event.viewer} masuk ke LIVE.`;
        if (autoJoins.checked && cleanName(event.viewer) !== 'kak' &&
            !reactionQueue.some(item => item.type === 'join' && item.viewer === event.viewer) &&
            reactionQueue.filter(item => item.type === 'join').length < 2)
          enqueueReaction(event);
        return;
      }
      if (event.type === 'gift') {
        lastActivity = Date.now();
        const unitCoins = Number.isSafeInteger(event.unitCoins) && event.unitCoins > 0
          ? event.unitCoins : manualGiftPrice(event.giftName);
        const giftEvent = { ...event, totalCoins:unitCoins ? unitCoins * event.count : null };
        const row = document.createElement('div');
        row.className = 'message';
        row.textContent = `Gift dari @${event.viewer}: ${event.count} ${event.giftName}${giftEvent.totalCoins ? ` (${giftEvent.totalCoins} koin)` : ' (harga belum tersedia)'}`;
        messages.prepend(row);
        while (messages.children.length > 12) messages.lastElementChild.remove();
        if (autoGifts.checked) enqueueReaction(giftEvent);
        return;
      }
      if (event.type === 'like') {
        lastActivity = Date.now();
        if (!autoLikes.checked) { likeProgress.textContent = 'Event like masuk; centang reaksi like jika ingin host berterima kasih.'; return; }
        const viewer = String(event.viewer || '').trim();
        if (!viewer || viewer === 'penonton') { likeProgress.textContent = 'Event like masuk, tetapi nama penonton tidak tersedia.'; return; }
        const now = Date.now();
        const prior = viewerLikes.get(viewer);
        const count = prior && now - prior.at <= 90000 ? prior.count + event.count : event.count;
        const goal = setting(likeGoal);
        const milestone = Math.floor(count / goal) * goal;
        likeProgress.textContent = `@${viewer}: ${count} like terbaca dari target ${goal} dalam rangkaian ini.`;
        viewerLikes.delete(viewer);
        viewerLikes.set(viewer, { count, at:now });
        if (viewerLikes.size > 100) viewerLikes.delete(viewerLikes.keys().next().value);
        if (milestone >= goal && milestone > (prior && now - prior.at <= 90000 ? prior.milestone || 0 : 0)) {
          viewerLikes.get(viewer).milestone = milestone;
          const row = document.createElement('div');
          row.className = 'message';
          row.textContent = `@${viewer} mencapai ${milestone} like (event teramati)`;
          messages.prepend(row);
          while (messages.children.length > 12) messages.lastElementChild.remove();
          enqueueReaction({ type:'like', viewer, milestone });
        } else if (prior && now - prior.at <= 90000) viewerLikes.get(viewer).milestone = prior.milestone || 0;
        return;
      }
      if (event.type !== 'chat') return;
      lastActivity = Date.now();
      const row = document.createElement('div');
      row.className = 'message';
      const text = document.createElement('span');
      text.textContent = `@${event.viewer}: ${event.comment}`;
      const reply = document.createElement('button');
      reply.textContent = 'Jawab';
      reply.addEventListener('click', () => {
        document.getElementById('viewer').value = event.viewer;
        document.getElementById('comment').value = event.comment;
        button.click();
      });
      row.append(text, reply);
      messages.prepend(row);
      while (messages.children.length > 12) messages.lastElementChild.remove();
      const teamCommand = /^(indonesia|malaysia|1|2)$/i.test(event.comment.trim());
      if (!teamCommand) lastChatAt = lastActivity;
      const now = Date.now();
      if (!hostPaused && document.getElementById('auto').checked && !teamCommand) {
        if (reactionQueue.some(item => item.type !== 'join') || button.disabled || speaking || now - lastAuto < 15000) pendingAutoChat = { viewer:event.viewer, comment:event.comment, at:now };
        else { pendingAutoChat = null; lastAuto = now; reply.click(); }
      }
    };
    events.onerror = () => { liveStatus.textContent = 'Koneksi lokal terputus. Periksa jendela start-host.bat.'; };
    function maybeAnswerPendingChat() {
      if (!pendingAutoChat) return;
      if (hostPaused || !liveConnected || !document.getElementById('auto').checked || Date.now() - pendingAutoChat.at > 45000) { pendingAutoChat = null; return; }
      const giftReady = reactionQueue.some(item => item.type === 'gift') && Date.now() - lastReactionAt >= 20000;
      if (button.disabled || speaking || giftReady || Date.now() - lastAuto < 15000) return;
      const { viewer, comment } = pendingAutoChat;
      pendingAutoChat = null;
      lastAuto = Date.now();
      answerComment(viewer, comment);
    }
    setInterval(maybeAnswerPendingChat, 2000);
    const idleInterval = document.getElementById('idleInterval');
    const memoryStatus = document.getElementById('memoryStatus');
    document.getElementById('forgetChat').addEventListener('click', async () => {
      if (button.disabled) { memoryStatus.textContent = 'Tunggu hingga host selesai menyusun jawaban.'; return; }
      try {
        const response = await fetch('/api/memory/clear', { method:'POST' });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Gagal melupakan obrolan.');
        pendingAutoChat = null;
        memoryStatus.textContent = data.message;
      } catch (err) { memoryStatus.textContent = `Gagal: ${err.message}`; }
    });
    const savedIdleInterval = Number(localStorage.getItem('vtuber-idleInterval'));
    if (Number.isSafeInteger(savedIdleInterval) && savedIdleInterval >= 25 && savedIdleInterval <= 120) idleInterval.value = savedIdleInterval;
    idleInterval.addEventListener('change', () => {
      idleInterval.value = Math.min(120, Math.max(25, Math.floor(Number(idleInterval.value) || 40)));
      localStorage.setItem('vtuber-idleInterval', idleInterval.value);
    });
    const idlePrompts = [
      'Ajak penonton memilih tim Indonesia atau Malaysia di Country Push. Jangan menyebut skor jika belum terverifikasi.',
      'Ajak penonton menebak tim mana yang akan lebih kuat mendorong mobil. Jangan mengaku mobil bergerak saat ini.',
      'Bahas persaingan Indonesia dan Malaysia sebagai prediksi ronde berikutnya, bukan kejadian yang sedang terlihat.',
      'Ajak penonton memilih tim di komentar dan menjelaskan alasannya. Tetap fokus pada Country Push.',
      'Bahas kemungkinan tim tertinggal bisa membalikkan ronde tanpa mengarang siapa yang sekarang tertinggal.',
      'Ajak penonton memperhatikan mobil pendorong dan penanda VS, tanpa menyebut angka atau arah bila belum terbaca.'
    ];
    let lastSceneCommentaryAt = 0;
    let lastSceneCommentaryKey = '';
    function currentSceneKey() {
      const scores = activeScores(), scene = activeScene();
      if (!scores && !scene) return '';
      return JSON.stringify({ wins:scores ? [scores.indonesia,scores.malaysia] : null,
        cars:scene?.carsIndonesia != null && scene?.carsMalaysia != null ? [scene.carsIndonesia,scene.carsMalaysia] : null,
        leader:scene?.leader || null });
    }
    function nextIdlePrompt() {
      const key = currentSceneKey();
      const now = Date.now();
      if (key && (key !== lastSceneCommentaryKey || now - lastSceneCommentaryAt >= 150000)) {
        lastSceneCommentaryAt = now;
        lastSceneCommentaryKey = key;
        const scores = activeScores(), scene = activeScene();
        const facts = [scores ? `Wins Indonesia ${scores.indonesia}, Malaysia ${scores.malaysia}` : '',
          scene?.carsIndonesia != null && scene?.carsMalaysia != null
            ? `mobil pendorong Indonesia ${scene.carsIndonesia}, Malaysia ${scene.carsMalaysia}` : '',
          scene?.leader ? `arah dorongan ${scene.leader}` : ''].filter(Boolean).join('; ');
        return `Data HUD yang baru terverifikasi: ${facts}. Komentari keadaan Country Push ini dengan satu kalimat natural, ajak penonton ikut ngobrol. Jangan mengaku ada mobil bergerak, gift, pemenang baru, atau perubahan skor tanpa data.`;
      }
      if (!isCountryPush()) {
        const topics = activeProfile.idleTopics?.length ? activeProfile.idleTopics : [
          `Bahas cara bermain ${activeProfile.name} berdasarkan fakta profil saja; jangan mengaku melihat kejadian layar.`,
          `Ajak penonton memprediksi langkah berikutnya dalam ${activeProfile.name} tanpa mengarang kejadian.`
        ];
        return topics[idleTurn++ % topics.length];
      }
      return idlePrompts[idleTurn++ % idlePrompts.length];
    }
    const idleStatus = document.getElementById('idleStatus');
    setInterval(() => {
      if (hostPaused) { idleStatus.textContent = 'Fanny dijeda. Klik Lanjutkan Fanny agar bicara otomatis.'; return; }
      if (!liveConnected && !previewMode.checked) { idleStatus.textContent = 'Komentar game otomatis aktif saat LIVE terhubung atau tes lokal dijalankan.'; return; }
      if (!idleChat.checked) { idleStatus.textContent = 'Komentar game saat chat sepi dimatikan di Pengaturan lanjutan.'; return; }
      if (button.disabled || speaking) { idleStatus.textContent = 'Fanny sedang membuat jawaban atau berbicara.'; return; }
      if (pendingAutoChat || reactionQueue.some(item => item.type !== 'join') ||
          pendingScoreReaction || pendingCarReaction || pendingBarReaction) {
        idleStatus.textContent = 'Menunggu respons chat atau event LIVE yang lebih penting.';
        return;
      }
      const wait = Math.max(8000 - (Date.now() - lastChatAt),
        setting(idleInterval) * 1000 - (Date.now() - lastHostSpokeAt),
        10000 - (Date.now() - lastIdleAttemptAt));
      if (wait > 0) { idleStatus.textContent = `Komentar game berikutnya sekitar ${Math.ceil(wait / 1000)} detik lagi.`; return; }
      lastIdleAttemptAt = Date.now();
      idleStatus.textContent = 'Fanny sedang menyiapkan komentar tentang game…';
      answerComment('penonton', nextIdlePrompt(), true);
    }, 2000);

    // A game profile is a durable, explicit source of game facts. Vision is an
    // adapter: custom games never inherit Country Push's HUD or claims.
    const gameProfileSelect = document.getElementById('gameProfile');
    const gameProfileStatus = document.getElementById('gameProfileStatus');
    const gameFacts = document.getElementById('game');
    const newGameName = document.getElementById('newGameName');
    let gameProfiles = [];
    function chooseGameProfile(id) {
      const profile = gameProfiles.find(item => item.id === id) || gameProfiles[0];
      if (!profile) return;
      const previousId = activeProfile.id;
      activeProfile = profile;
      gameProfileSelect.value = profile.id;
      gameFacts.value = profile.facts;
      newGameName.value = profile.builtIn ? '' : profile.name;
      document.getElementById('countryPushScoreTools').hidden = !isCountryPush();
      document.getElementById('visionHelp').textContent = isCountryPush()
        ? 'Country Push: pilih jendela Asure. Pembaca mengenali Wins, mobil pendorong, dan arah bar VS. Jika gagal, tandai angka Wins manual.'
        : profile.id === 'zombie-runner'
          ? 'Zombie Runner: Fanny mengenali aksi dari gift yang diterima. Pembaca layar belum tersedia, jadi jarak dan hasil permainan belum bisa disebut.'
          : `Belum ada pembaca layar untuk ${profile.name}. Host tetap dapat menjawab chat sesuai fakta game di bawah; tidak akan mengaku melihat skor.`;
      if (!isCountryPush()) visionResult.textContent = `Belum ada pembaca layar untuk ${profile.name}. Host memakai fakta profil saja.`;
      document.getElementById('pickGame').disabled = !isCountryPush();
      document.getElementById('updateGameProfile').disabled = profile.builtIn;
      document.getElementById('deleteGameProfile').disabled = profile.builtIn;
      if (previousId !== profile.id) { stopGameCapture(); resetScores(); }
      localStorage.setItem('studio-game-profile', profile.id);
      gameProfileStatus.textContent = `${profile.name} aktif. ${profile.builtIn ? 'Simpan sebagai profil baru jika ingin mengubah fakta.' : 'Perubahan fakta perlu disimpan agar dipakai host.'}`;
    }
    async function loadGameProfiles(preferred) {
      const response = await fetch('/api/game-profiles');
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal memuat game.');
      gameProfiles = data.profiles;
      gameProfileSelect.replaceChildren(...gameProfiles.map(profile => {
        const option = document.createElement('option'); option.value = profile.id; option.textContent = profile.name; return option;
      }));
      chooseGameProfile(preferred || localStorage.getItem('studio-game-profile'));
    }
    gameProfileSelect.addEventListener('change', () => chooseGameProfile(gameProfileSelect.value));
    gameFacts.addEventListener('input', () => { gameProfileStatus.textContent = 'Fakta diubah. Simpan profil agar host memakai perubahan ini.'; });
    async function writeGameProfile(method, url, body) {
      try {
        const response = await fetch(url, { method, headers:{ 'Content-Type':'application/json' }, body:body && JSON.stringify(body) });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Gagal menyimpan profil game.');
        await loadGameProfiles(data.profile?.id || 'country-push');
        gameProfileStatus.textContent = 'Profil game tersimpan di laptop ini.';
      } catch (err) { gameProfileStatus.textContent = `Gagal: ${err.message}`; }
    }
    document.getElementById('saveGameProfile').addEventListener('click', () => writeGameProfile('POST','/api/game-profiles',
      {name:newGameName.value, facts:gameFacts.value, idleTopics:[]}));
    document.getElementById('updateGameProfile').addEventListener('click', () => writeGameProfile('PUT',`/api/game-profiles/${activeProfile.id}`,
      {name:newGameName.value, facts:gameFacts.value, idleTopics:activeProfile.idleTopics, joinLine:activeProfile.joinLine}));
    document.getElementById('deleteGameProfile').addEventListener('click', () => {
      if (activeProfile.builtIn || !confirm(`Hapus profil ${activeProfile.name}?`)) return;
      writeGameProfile('DELETE',`/api/game-profiles/${activeProfile.id}`);
    });
    loadGameProfiles().catch(err => { gameProfileStatus.textContent = `Gagal membuka database game: ${err.message}`; });

    const historyList = document.getElementById('historyList');
    const historyStatus = document.getElementById('historyStatus');
    async function saveReview(id, rating, correction = '') {
      const response = await fetch(`/api/history/${id}/review`, { method:'PUT',
        headers:{'Content-Type':'application/json'}, body:JSON.stringify({ rating,correction }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Penilaian gagal disimpan.');
      return data.review;
    }
    async function loadHistory() {
      try {
        const response = await fetch('/api/history');
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Gagal membaca riwayat.');
        historyList.replaceChildren(...data.history.map(item => {
          const row = document.createElement('article'); row.className = 'history-item';
          const meta = document.createElement('small');
          meta.textContent = `${new Date(item.created_at).toLocaleString('id-ID')} · ${item.profile_id} · ${item.source} · ${item.seconds} detik`;
          const input = document.createElement('p'); input.textContent = `${item.viewer}: ${item.input}`;
          const reply = document.createElement('strong'); reply.textContent = `Fanny: ${item.answer}`;
          const review = document.createElement('p'); review.className = 'review-status';
          review.textContent = item.rating === 'good' ? 'Ditandai bagus.' : item.correction
            ? `Koreksi tersimpan: ${item.correction}` : item.rating === 'bad' ? 'Kurang pas. Tulis koreksi jika ingin Fanny menirunya nanti.' : '';
          const actions = document.createElement('div'); actions.className = 'action-row';
          const good = document.createElement('button'); good.type = 'button'; good.textContent = 'Bagus';
          const bad = document.createElement('button'); bad.type = 'button'; bad.className = 'subtle'; bad.textContent = 'Kurang pas';
          const editor = document.createElement('div'); editor.className = 'review-editor'; editor.hidden = true;
          const label = document.createElement('label'); label.textContent = 'Fanny seharusnya menjawab:';
          const corrected = document.createElement('textarea'); corrected.maxLength = 220; corrected.rows = 2;
          corrected.placeholder = 'Tulis jawaban yang ingin diucapkan Fanny untuk pertanyaan ini.';
          corrected.value = item.correction || '';
          let currentReview = { rating:item.rating, correction:item.correction || '' };
          const save = document.createElement('button'); save.type = 'button'; save.textContent = 'Simpan koreksi';
          const run = async (rating, answer = '') => {
            try {
              const value = await saveReview(item.id,rating,answer);
              currentReview = value;
              if (rating === 'good') corrected.value = '';
              review.textContent = value.correction ? `Koreksi tersimpan: ${value.correction}` :
                rating === 'good' ? 'Ditandai bagus.' : 'Ditandai kurang pas. Tambahkan koreksi agar jawaban berikutnya terbantu.';
              historyStatus.textContent = 'Penilaian tersimpan di laptop ini.';
            } catch (err) { historyStatus.textContent = `Gagal: ${err.message}`; }
          };
          good.addEventListener('click', () => { editor.hidden = true; run('good'); });
          bad.addEventListener('click', () => { editor.hidden = false;
            if (currentReview.rating !== 'bad' || !currentReview.correction) run('bad'); });
          save.addEventListener('click', () => {
            if (!corrected.value.trim()) { historyStatus.textContent = 'Isi koreksi dulu, atau cukup tandai Kurang pas.'; return; }
            run('bad',corrected.value.trim());
          });
          label.append(corrected); editor.append(label,save); actions.append(good,bad);
          row.append(meta,input,reply,review,actions,editor); return row;
        }));
        historyStatus.textContent = `${data.history.length} respons terbaru ditampilkan.`;
      } catch (err) { historyStatus.textContent = `Gagal: ${err.message}`; }
    }
    document.getElementById('refreshHistory').addEventListener('click', loadHistory);
    document.getElementById('clearHistory').addEventListener('click', async () => {
      if (!confirm('Hapus seluruh riwayat respons di laptop ini?')) return;
      await fetch('/api/history', { method:'DELETE' });
      loadHistory();
    });
    document.getElementById('historyDrawer').addEventListener('toggle', event => { if (event.currentTarget.open) loadHistory(); });
