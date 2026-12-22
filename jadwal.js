// Halaman jadwal: baca window.ACARA (acara.js), tampilkan yang terdekat, hitung mundur, dan tombol kalender.
(() => {
  const JAM = 3600e3, MINGGU = 7 * 24 * JAM;
  const $ = (id) => document.getElementById(id);

  // Elemen dibuat lewat textContent, jadi isi acara gak pernah dibaca sebagai HTML
  const el = (tag, kelas, teks) => {
    const e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (teks != null) e.textContent = teks;
    return e;
  };

  // Jam ditulis dalam WIB, ditampilkan dalam jam HP pembaca (WITA/WIT ikut menyesuaikan)
  const fmt = (o) => new Intl.DateTimeFormat('id-ID', o);
  const HARI = fmt({ weekday: 'long' }), TGL = fmt({ day: 'numeric' }), BLN = fmt({ month: 'short' });
  const LENGKAP = fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const pukul = (d) => `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`;
  const zona = () => ({ '-420': 'WIB', '-480': 'WITA', '-540': 'WIT' })[new Date().getTimezoneOffset()] || 'jam perangkatmu';
  const rentang = (a) => `${pukul(a.awal)} sampai ${pukul(a.akhir)} ${zona()}`;

  function daftar(kini) {
    const hasil = [];
    for (const a of window.ACARA || []) {
      const cocok = /^(\d{4}-\d\d-\d\d) (\d\d:\d\d)$/.exec(a.mulai || '');
      let awal = cocok ? Date.parse(`${cocok[1]}T${cocok[2]}:00+07:00`) : NaN;
      if (!a.judul || Number.isNaN(awal)) { console.warn('Acara dilewati, cek judul dan mulai:', a); continue; }
      const lama = (a.jam > 0 ? a.jam : 2) * JAM;
      if (a.tiapMinggu && awal + lama <= kini) awal += Math.ceil((kini - awal - lama + 1) / MINGGU) * MINGGU;
      if (awal + lama > kini) hasil.push({ ...a, awal: new Date(awal), akhir: new Date(awal + lama) });
    }
    return hasil.sort((x, y) => x.awal - y.awal);
  }

  // ===== Kalender =====
  const utc = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const ics = (s) => String(s || '').replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');

  function unduhIcs(a) {
    const isi = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Oyen CC//Jadwal//ID', 'BEGIN:VEVENT',
      `UID:${utc(a.awal)}-${encodeURIComponent(a.judul)}@oyen-cc`, `DTSTAMP:${utc(new Date())}`,
      `DTSTART:${utc(a.awal)}`, `DTEND:${utc(a.akhir)}`, ...(a.tiapMinggu ? ['RRULE:FREQ=WEEKLY'] : []),
      `SUMMARY:${ics(a.judul)}`, `LOCATION:${ics(a.tempat)}`, `DESCRIPTION:${ics(a.catatan)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${ics(a.judul)}`, 'TRIGGER:-PT30M', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
    const url = URL.createObjectURL(new Blob([isi], { type: 'text/calendar' }));
    const t = el('a'); t.href = url; t.download = 'jadwal-oyen.ics';
    document.body.append(t); t.click(); t.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  function linkGoogle(a) {
    const p = new URLSearchParams({ action: 'TEMPLATE', text: a.judul, dates: `${utc(a.awal)}/${utc(a.akhir)}`, details: a.catatan || '', location: a.tempat || '' });
    if (a.tiapMinggu) p.set('recur', 'RRULE:FREQ=WEEKLY');
    return `https://calendar.google.com/calendar/render?${p}`;
  }

  function tombolKalender(a) {
    const kotak = el('div', 'kalender');
    const g = el('a', 'btn', 'Google Kalender');
    g.href = linkGoogle(a); g.target = '_blank'; g.rel = 'noopener noreferrer';
    const f = el('button', 'btn', 'File kalender');
    f.type = 'button'; f.onclick = () => unduhIcs(a);
    for (const b of [g, f]) b.setAttribute('aria-label', `${b.textContent}: ${a.judul}`);
    kotak.append(g, f);
    return kotak;
  }

  // ===== Tampilan =====
  const label = (a) => {
    const p = el('p', 'jenis');
    p.append(el('span', '', a.jenis || 'Acara'));
    if (a.tiapMinggu) p.append(el('span', '', 'Tiap minggu'));
    return p;
  };

  function gambarUtama(a) {
    const kiri = el('div', 'rincian');
    kiri.append(label(a), el('h2', '', a.judul), el('p', 'kapan', `${LENGKAP.format(a.awal)}, ${rentang(a)}`));
    if (a.tempat) kiri.append(el('p', 'tempat', a.tempat));
    if (a.catatan) kiri.append(el('p', '', a.catatan));
    kiri.append(tombolKalender(a));
    const kanan = el('div', 'mundur');
    kanan.id = 'mundur';
    $('terdekat').replaceChildren(kiri, kanan);
  }

  function gambarMundur(a, kini) {
    const kotak = $('mundur');
    if (a.awal <= kini) { kotak.replaceChildren(el('b', 'sekarang', 'Lagi mulai!'), el('span', '', `Sampai ${pukul(a.akhir)}`)); return; }
    const d = Math.ceil((a.awal - kini) / 1000);
    const bagian = [[Math.floor(d / 86400), 'hari'], [Math.floor(d / 3600) % 24, 'jam'], [Math.floor(d / 60) % 60, 'menit'], [d % 60, 'detik']];
    kotak.replaceChildren(el('span', 'judul-mundur', 'Mulai dalam'), ...bagian.map(([n, s]) => {
      const k = el('div', 'angka'); k.append(el('b', '', n), el('span', '', s)); return k;
    }));
  }

  function gambarBaris(a) {
    const li = el('li'), tgl = el('div', 'tanggal'), isi = el('div');
    tgl.append(el('span', '', HARI.format(a.awal)), el('b', '', TGL.format(a.awal)), el('span', '', BLN.format(a.awal)));
    isi.append(label(a), el('h3', '', a.judul), el('p', '', [rentang(a), a.tempat].filter(Boolean).join(', ')));
    if (a.catatan) isi.append(el('p', '', a.catatan));
    li.append(tgl, isi, tombolKalender(a));
    return li;
  }

  let terakhir = null;
  function segarkan() {
    const kini = Date.now(), semua = daftar(kini);
    const tanda = semua.map((a) => +a.awal + a.judul).join('|');
    if (tanda !== terakhir) { // susun ulang cuma kalau daftarnya berubah
      terakhir = tanda;
      $('kosong').hidden = semua.length > 0;
      $('terdekat').hidden = !semua.length;
      $('lainnya').hidden = semua.length < 2;
      if (semua.length) gambarUtama(semua[0]);
      $('daftar').replaceChildren(...semua.slice(1).map(gambarBaris));
    }
    if (semua.length) gambarMundur(semua[0], kini);
    return semua.length;
  }
  if (segarkan()) setInterval(segarkan, 1000);
})();
