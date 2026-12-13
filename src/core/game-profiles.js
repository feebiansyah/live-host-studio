const defaultProfiles = [
  {
    id: 'country-push',
    name: 'Country Push',
    facts: 'Country Push. Penonton mengetik Indonesia atau Malaysia untuk memilih tim. Like dan gift memicu event bus sesuai aturan yang ditampilkan di game. Jangan menyebut angka atau efek gift yang belum diberikan.',
    vision: 'country-push',
    teams: ['Indonesia', 'Malaysia'],
    joinLine: 'Lagi Country Push nih, kamu mau dukung tim yang mana?',
    idleTopics: [
      'Ajak penonton memilih Indonesia atau Malaysia lewat komentar tanpa mengaku ada penonton baru.',
      'Bahas persaingan dua tim tanpa menebak skor atau gerakan saat ini.',
      'Ajak tap layar dengan santai tanpa menjanjikan efek game.',
      'Ajak penonton menebak tim mana yang akan unggul tanpa mengarang kejadian.',
      'Sebut gift sebagai pilihan untuk meramaikan permainan, tanpa memaksa.'
    ]
  },
  {
    id: 'general',
    name: 'Game bebas',
    facts: 'Game belum dijelaskan. Jawab pertanyaan tentang cara bermain hanya berdasarkan informasi yang diisi operator. Jangan mengaku melihat layar atau menebak skor.',
    vision: 'none',
    teams: [],
    joinLine: 'Welcome, lagi santai main game sambil ngobrol nih.',
    idleTopics: [
      'Ajak yang menonton cerita tentang game yang sedang dimainkan tanpa mengarang kejadian.',
      'Tanya pendapat penonton tentang permainan ini secara santai.',
      'Ajak tap layar jika suka obrolannya, tanpa klaim efek game.',
      'Ajak penonton memberi ide topik chat, jangan minta gift berulang.'
    ]
  }
];

function validateProfile(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Profil game tidak valid.');
  const name = String(value.name || '').trim();
  const facts = String(value.facts || '').trim();
  if (!name || name.length > 60 || !facts || facts.length > 800) throw new Error('Isi nama (maksimal 60) dan fakta game (maksimal 800 karakter).');
  const topics = Array.isArray(value.idleTopics) ? value.idleTopics : [];
  const idleTopics = topics.map(x => String(x).trim()).filter(Boolean);
  if (idleTopics.length > 10 || idleTopics.some(x => x.length > 180)) throw new Error('Topik game terlalu panjang.');
  return { name, facts, vision:'none', teams:[], joinLine:String(value.joinLine || '').trim().slice(0, 120), idleTopics };
}

module.exports = { defaultProfiles, validateProfile };
