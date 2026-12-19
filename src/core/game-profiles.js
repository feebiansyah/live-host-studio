const defaultProfiles = [
  {
    id: 'country-push',
    name: 'Country Push',
    facts: 'Country Push. Penonton mengetik Indonesia atau Malaysia untuk memilih tim. Like dan gift memicu event bus sesuai aturan yang ditampilkan di game. Jangan menyebut angka atau efek gift yang belum diberikan.',
    vision: 'country-push',
    teams: ['Indonesia', 'Malaysia'],
    joinLine: 'Lagi Country Push nih, kamu mau dukung tim yang mana?',
    idleTopics: [
      'Ajak penonton memilih tim Indonesia atau Malaysia lewat komentar.',
      'Bahas persaingan dua tim di Country Push tanpa menebak skor atau gerakan saat ini.',
      'Ajak penonton menebak ronde berikutnya tanpa mengarang kejadian layar.'
    ]
  },
  {
    id: 'zombie-runner',
    name: 'Zombie Runner',
    facts: 'Zombie Runner di Asure: gerombolan zombie berlari menuju tujuan. Aksi Pahlawan membantu laju gerombolan; aksi Penjahat menghambatnya. Gift yang diatur operator: Rose 1 koin = Roket pendorong (Pahlawan); GG 1 = Babi (Penjahat); Embrace Destiny 20 = Mobil pemadam (Pahlawan); Perfume 20 = Kereta barang (Penjahat); Doughnut 30 = Helikopter penyelamat (Pahlawan); Bouquet Flower 30 = B-52 (Penjahat); Super GG 100 = Tornado (Pahlawan); Hand Heart 100 = Meteor (Penjahat). Like dan chat dapat dikonfigurasi di Asure, tetapi aturan spesifiknya belum diberikan. Host tidak melihat jarak, kemenangan, atau akibat aksi di layar.',
    vision: 'none',
    teams: [],
    joinLine: 'Lagi Zombie Runner nih; kamu mau bantu zombie maju atau ganggu dengan rintangan?',
    idleTopics: [
      'Ajak penonton memilih jadi Pahlawan yang membantu gerombolan zombie atau Penjahat yang menghambatnya. Jangan mengaku ada gift baru.',
      'Tanya penonton menurut mereka roket pendorong atau tornado lebih seru dilihat di Zombie Runner. Jangan mengaku keduanya sedang muncul.',
      'Bahas kemungkinan gerombolan zombie berhasil melaju kalau ada bantuan dan rintangan, sebagai prediksi saja tanpa menebak kondisi layar.',
      'Ajak penonton menyebut aksi Pahlawan atau Penjahat favoritnya dari fakta profil Zombie Runner.'
    ],
    giftActions: [
      { gifts:['Rose'], action:'Roket pendorong', side:'Pahlawan', coins:1 },
      { gifts:['GG'], action:'Babi', side:'Penjahat', coins:1 },
      { gifts:['Embrace Destiny'], action:'Mobil pemadam', side:'Pahlawan', coins:20 },
      { gifts:['Perfume'], action:'Kereta barang', side:'Penjahat', coins:20 },
      { gifts:['Doughnut'], action:'Helikopter penyelamat', side:'Pahlawan', coins:30 },
      { gifts:['Bouquet Flower'], action:'B-52', side:'Penjahat', coins:30 },
      { gifts:['Super GG'], action:'Tornado', side:'Pahlawan', coins:100 },
      { gifts:['Hand Heart'], action:'Meteor', side:'Penjahat', coins:100 }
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
      'Ajak penonton membahas cara bermain game dari fakta profil tanpa mengarang kejadian layar.',
      'Ajak penonton memprediksi langkah berikutnya di game tanpa mengarang skor.',
      'Tanyakan pilihan strategi penonton untuk permainan ini, tetap fokus pada game.'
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
