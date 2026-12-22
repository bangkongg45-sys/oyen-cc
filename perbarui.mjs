// Ambil aplikasi terbaru ke folder unduh/ dan perbarui tombol di index.html.
// Jalankan tiap ada versi baru: node perbarui.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const WEB = import.meta.dirname, INDUK = path.dirname(WEB);
const manifest = fs.readFileSync(`${INDUK}/oyen-hp/AndroidManifest.xml`, 'utf8');
const vHp = manifest.match(/versionName="([\d.]+)"/)[1];
const vPrompter = fs.readFileSync(`${INDUK}/oyen-prompter/AndroidManifest.xml`, 'utf8').match(/versionName="([\d.]+)"/)[1];
const vPc = JSON.parse(fs.readFileSync(`${INDUK}/oyen-desktop/package.json`, 'utf8')).version;

// [penanda, asal, nama di website, tulisan tombol, versi]
const FILE = [
  ['hp', `${INDUK}/oyen-hp/hasil/Oyen-${vHp}.apk`, `Oyen-${vHp}.apk`, 'Unduh APK', vHp],
  ['pc', `${INDUK}/oyen-desktop/dist/Oyen-Studio-Setup.exe`, `Oyen-Studio-Setup-${vPc}.exe`, 'Unduh installer', vPc],
  ['prompter', `${INDUK}/oyen-prompter/hasil/Oyen-Prompter-${vPrompter}.apk`, `Oyen-Prompter-${vPrompter}.apk`, 'Unduh APK', vPrompter],
];

let html = fs.readFileSync(`${WEB}/index.html`, 'utf8');
const isi = FILE.map(([, asal]) => fs.readFileSync(asal)); // baca semua dulu: kalau ada yang hilang, gak ada yang berubah
fs.mkdirSync(`${WEB}/unduh`, { recursive: true });
for (const f of fs.readdirSync(`${WEB}/unduh`)) if (/^Oyen-.*\.(apk|exe)$/.test(f)) fs.unlinkSync(`${WEB}/unduh/${f}`); // versi lama

FILE.forEach(([id, , nama, tulisan, versi], i) => {
  const buf = isi[i];
  fs.writeFileSync(`${WEB}/unduh/${nama}`, buf);
  const mb = buf.length / 1048576;
  const ukuran = mb < 1 ? `${Math.round(buf.length / 1024)} KB` : `${mb.toFixed(mb < 10 ? 1 : 0).replace('.', ',')} MB`;
  const sidik = crypto.createHash('sha256').update(buf).digest('hex');
  const pola = new RegExp(`<!--${id}-->[\\s\\S]*?<!--/${id}-->`);
  if (!pola.test(html)) throw new Error(`Penanda ${id} hilang dari index.html`);
  html = html.replace(pola, () => `<!--${id}--><a class="btn utama" href="unduh/${nama}" download>${tulisan} <small>versi ${versi}, ${ukuran}</small></a>
    <details class="sidik"><summary>Sidik jari file (SHA-256)</summary><code>${sidik}</code></details><!--/${id}-->`);
  console.log(nama, ukuran);
});
fs.writeFileSync(`${WEB}/index.html`, html);
