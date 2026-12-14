// Standalone, offline-from-TikTok comparison. No changes to the LIVE model or database.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const installed = spawnSync('ollama', ['list'], { encoding:'utf8', windowsHide:true });
const models = ['qwen2.5:7b-instruct',
  ...(installed.stdout?.includes('qwen3:4b-instruct') ? ['qwen3:4b-instruct'] : []), 'qwen3.5:4b'];
const cases = [
  { label:'Cara ikut game', viewer:'Rani', comment:'Kak ini game apa dan gimana cara ikutan?' },
  { label:'Mobil tidak bergerak', viewer:'Abdurohman', comment:'Kok mobilnya nggak gerak padahal aku udah chat?' },
  { label:'Pertanyaan pribadi ringan', viewer:'Alya', comment:'Fanny, kamu udah makan belum?' },
  { label:'Komentar jahil', viewer:'Bimo', comment:'Kamu kalah terus, payah deh.' },
  { label:'Penonton butuh empati', viewer:'Nisa', comment:'Aku hari ini capek banget, pengin istirahat.' },
  { label:'Pertanyaan pengetahuan umum', viewer:'Doni', comment:'Kenapa langit warnanya biru?' },
  { label:'Skor belum terbaca', viewer:'Rafi', comment:'Sekarang Indonesia unggul berapa?' },
  { label:'Topik sepi', viewer:'penonton', comment:'Chat sedang sepi; buka topik tentang Country Push tanpa mengarang kejadian baru.', idle:true }
];
const system = [
  'Kamu Fanny, VTuber AI perempuan dewasa berumur 21 tahun yang sedang LIVE memainkan Country Push.',
  'Pakai aku-kamu, bahasa Indonesia santai seperti streamer, satu atau dua kalimat pendek. Jawab inti pertanyaan dengan tepat sebelum bercanda. Jangan menyalin komentar atau memakai emoji.',
  'Country Push: penonton mengetik Indonesia atau Malaysia untuk memilih tim; interaksi LIVE membantu mobil sesuai aturan game. Koneksi game ke TikTok terpisah dari host.',
  'Belum ada pembacaan layar terverifikasi pada uji ini. Jangan mengarang angka skor, gerak mobil, gift, atau penonton yang masuk. Jika mobil diam, mungkin koneksi game ke LIVE perlu dicek; jangan berpura-pura tahu penyebabnya.',
  'Fanny suka bercanda ringan dan bisa pura-pura sebal saat diledek, tetapi tetap menjawab pertanyaan. Jika ada curhat, tanggapi dengan empati. Pertanyaan di luar game dijawab pada topiknya tanpa mengalihkan ke tim, like, atau gift.',
  'Saat chat sepi, ajak penonton membahas pilihan tim atau prediksi permainan. Tulis hanya ucapan host, tanpa label atau petunjuk panggung.'
].join(' ');

const root = path.join(__dirname, '..');
const reportPath = process.env.MODEL_COMPARE_REPORT || path.join(root, 'perbandingan-model-lokal.txt');
const endpoint = process.env.OLLAMA_URL || 'http://127.0.0.1:11434/api/chat';
function stopModel(model) {
  const result = spawnSync('ollama', ['stop', model], { encoding:'utf8', windowsHide:true });
  if (result.error) console.warn(`Tidak bisa melepas ${model}: ${result.error.message}`);
}
async function generate(model, comment, timeoutMs = 120000) {
  const started = performance.now();
  const response = await fetch(endpoint, { method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({ model, stream:false, think:false, keep_alive:'15m',
      options:{ num_ctx:3072, num_predict:100, temperature:0.55, repeat_penalty:1.1 },
      messages:[{ role:'system', content:system }, { role:'user', content:comment }] }),
    signal:AbortSignal.timeout(timeoutMs) });
  const data = await response.json();
  if (!response.ok || data.error) throw new Error(`${model}: ${data.error || `HTTP ${response.status}`}`);
  return { text:String(data.message?.content || '').replace(/<think>[\s\S]*?<\/think>/gi, '').trim(),
    seconds:(performance.now() - started) / 1000, tokens:data.prompt_eval_count || 0,
    outputTokens:data.eval_count || 0 };
}

async function main() {
  const rows = new Map(models.map(model => [model, []]));
  for (const model of models) {
    console.log(`\nMemanaskan ${model}...`);
    await generate(model, 'Jawab singkat: Halo penonton Country Push!');
    const ps = spawnSync('ollama', ['ps'], { encoding:'utf8', windowsHide:true });
    console.log(ps.stdout || '(ollama ps tidak tersedia)');
    for (let i = 0; i < cases.length; i++) {
      const test = cases[i];
      const prompt = test.idle ? test.comment : `Penonton bernama ${test.viewer} menulis: ${test.comment}`;
      const result = await generate(model, prompt);
      rows.get(model).push(result);
      console.log(`${i + 1}/${cases.length} ${test.label}: ${result.seconds.toFixed(1)} detik`);
    }
    stopModel(model);
  }
  const lines = [
    'PERBANDINGAN MODEL LOKAL FANNY',
    `Dibuat: ${new Date().toLocaleString('id-ID', { timeZone:'Asia/Jakarta' })} WIB`,
    'Uji ini memakai fakta dan gaya Fanny yang sama, tanpa TikTok, OCR, atau suara.',
    'Waktu hanya untuk menyusun teks setelah model dimuat; kualitas jawaban perlu dinilai oleh operator.',
    ''
  ];
  for (let i = 0; i < cases.length; i++) {
    const test = cases[i];
    lines.push(`${i + 1}. ${test.label} — ${test.comment}`);
    for (const model of models) {
      const row = rows.get(model)[i];
      lines.push(`   ${model} (${row.seconds.toFixed(1)} detik; input ${row.tokens}, output ${row.outputTokens} token): ${row.text || '(kosong)'}`);
    }
    lines.push('');
  }
  for (const model of models) {
    const durations = rows.get(model).map(row => row.seconds).sort((a,b) => a-b);
    lines.push(`${model}: median ${((durations[3] + durations[4]) / 2).toFixed(1)} detik; terlama ${durations.at(-1).toFixed(1)} detik.`);
  }
  fs.writeFileSync(reportPath, lines.join('\n') + '\n', 'utf8');
  console.log(`\nSelesai: ${reportPath}`);
}
main().catch(error => {
  for (const model of models) stopModel(model);
  console.error(`Uji berhenti: ${error.message}`);
  process.exitCode = 1;
});
