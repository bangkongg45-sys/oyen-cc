// Mainan di halaman Oyen CC. Gak ada yang dikirim ke mana pun.
const $ = (s) => document.querySelector(s);
const oyen = $('#oyen'), omongan = $('#omongan'), rekam = $('#rekam'), pupil = $('#pupil');

const KATA = [
  'ADUH! Oke, kamu serius ternyata.',
  'Pencet lagi, aku kabur ke genteng sebelah.',
  'Subscriber satu? Itu aku. SAMA-SAMA.',
  'Aku gak galak. Alisku emang dari sononya.',
  'Mic-mu udah nyala belum? CEK DULU!',
  'Watermark? Itu makanan apa?',
  'Yang ditonton itu kamu, bukan aku. GAS!',
];
let ke = 0, mulai = 0, jam = null;

oyen.addEventListener('click', () => {
  if (jam) { omongan.textContent = 'Zzz... lagi rekam, jangan diganggu...'; return; }
  omongan.textContent = KATA[ke++ % KATA.length];
  oyen.classList.remove('kaget');
  void oyen.offsetWidth; // ulang animasinya
  oyen.classList.add('kaget');
});

// Contoh sifat di aplikasi: waktu rekam, Oyen tidur
rekam.addEventListener('click', () => {
  const on = !jam;
  rekam.setAttribute('aria-pressed', on);
  oyen.classList.toggle('tidur', on);
  const teks = rekam.querySelector('span');
  if (on) {
    mulai = Date.now();
    const tik = () => { const s = Math.floor((Date.now() - mulai) / 1000); teks.textContent = `Berhenti ${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
    tik();
    jam = setInterval(tik, 500);
    omongan.textContent = 'Aku tidur dulu biar HP-mu ringan. Mainnya yang bagus!';
  } else {
    clearInterval(jam);
    jam = null;
    teks.textContent = 'Coba rekam';
    omongan.textContent = 'KELAR! Kamu yang main, aku yang capek.';
  }
});

// Matanya ngikutin kursor atau jari
addEventListener('pointermove', (e) => {
  const r = oyen.getBoundingClientRect();
  const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height * 0.44), d = Math.hypot(x, y) || 1;
  const k = Math.min(1, d / 160);
  pupil.setAttribute('transform', `translate(${((x / d) * 8 * k).toFixed(1)} ${((y / d) * 4 * k).toFixed(1)})`);
}, { passive: true });

document.querySelectorAll('.cip').forEach((b) => b.addEventListener('click', () => {
  const on = b.getAttribute('aria-pressed') !== 'true';
  b.setAttribute('aria-pressed', on);
  $('#l-' + b.dataset.l).toggleAttribute('hidden', !on);
}));

// Pola mirip QR, cuma hiasan: sengaja gak bisa discan
let kotak = '';
for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) {
  const sudut = [[0, 0], [8, 0], [0, 8]].find(([a, b]) => x >= a && x < a + 5 && y >= b && y < b + 5);
  const hitam = sudut ? [0, 4].includes(x - sudut[0]) || [0, 4].includes(y - sudut[1]) || (x - sudut[0] === 2 && y - sudut[1] === 2) : (x * 7 + y * 5 + x * y) % 3 === 0;
  if (hitam) kotak += `<rect x="${539 + x * 6}" y="${176 + y * 6.6}" width="6.2" height="6.8"/>`;
}
$('#kotak-qr').innerHTML = kotak;
