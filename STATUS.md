# Galactic War — STATUS (6 Des 2026, ~10:37 WIB)

## SUBMITTED — 6 Des 2026 10:35 WIB
- Submission ID: 01a2496c-1dd4-73cb-ba9d-539268a5b3a4, nama "GALACTIC WAR".
- Repo: https://github.com/Badutitem/galactic-war, commit c8def6c3546b59ef05908d5197e75052694af1dd.
- Claim code: AF-4BBXZ-P5QKC-WHYMZ-BH4SP (cuma entrant yang lihat, simpan baik-baik).
- Server: Round 1 lolos semua validity check, grading dev phase sedang jalan. Blind
  rounds: entry ini dihitung dari round 3 dari 4 (cutoff 6 Des 18:00 UTC / 7 Des
  01:00 WIB). Cek ronde: `makefun rounds best-space-exploration-game-20261204-1200`.
- Deadline entri: 7 Des 2026 19:00 WIB. Hasil: 24 Des 2026 12:00 UTC.
- Jalan submit: login make.fun TIDAK perlu approval user — submit langsung sign
  pakai keypair (perintah user 10:30 WIB "konek sendiri orang private key di elu").
  Dua kode login (SNWD-NNSL, GNZM-WLZC) kedaluwarsa tanpa di-approve; kode ketiga
  (HXPJ-DWZP) tidak dipakai. Submit pertama ditolak 422 (README + About), diperbaiki
  lalu diterima 202.
- Perbaikan sebelum submit: gemini-ref/ DIKELUARKAN dari repo (pindah ke
  ~/workspace/makefun/galactic-war-ref/) karena file referensi Gemini yang di-cp
  bikin thinking_reproduces gagal (59,7% unwritten); sesudah dibuang: 86,4%
  authored, 0,0% unwritten. main.ts dikasih header GALACTIC WAR (10 authored lines).
  .makefun/owner.json (wallet eu9wu...) + README berisi 3 badge make.fun + About
  repo (homepage make.fun, topik makefun) ditambahkan. Dossier tetap
  52be782443eabc7992e4cf531b2bf104cbb794252de2fafbc8a15eecf57c7280.
- Bundle transkrip: /tmp/gw-transcripts3.tar.gz (sha256
  1766c1ac121bdc6eab874f0841e22495fcf886be52b212cc0b48f376c76148ae), 9 sesi muse-app.
- Salvage Squad (space-salvage/) tetap cadangan, tidak disentuh.

## Visual v2 — SELESAI, terverifikasi
- User menolak visual v1 ("jelek banget") → redesign visual saja, game/mekanik TIDAK berubah.
- Yang diubah (ditulis sendiri di sesi builder v2, gaya ES-module game; cetak biru
  Gemini di gemini-ref/visual-v2/ hanya referensi teknik):
  - art.js: langit nebula dicat di tekstur dome 2048x1024 (gradien biru-violet, 3 awan
    besar cyan/magenta/gold, milky band + stardust, 1200 bintang cat), 3 billboard awan
    3D aditif yang mengikuti kamera, bintang 2 lapis 2710 dengan 4 tint, lampu naik
    (ambient 0.95 + hemisphere 1.35 + sun 1.85 + 2 rim), fog lebih terang, ACES exposure 1.24.
  - planets.js: tekstur 1024x512 digambar ulang — Kessar Prime laut hijau dulu baru
    daratan emas + garis pantai kuning pucat (blob hijau HILANG), Nyxara spiral tajam
    putih/cyan tanpa blur, ring Vaelora berpola lebih tebal/terang, shell Fresnel
    rim-glow + halo aditif per planet, emissive 0.24.
  - ships.js: hull extruded beveled, sayap tipis menyapu, kanopi faceted transparan
    biru-violet gelap (bukan kubah putih), nozzle emissive + plume 2 lapis.
  - main.js TIDAK disentuh — exposure 1.24 ada di art.js (renderer dibuat di sana).
- Nama/posisi/tier/kredit planet + warna/stat kapal TETAP seperti game v1 (sesuai
  NOTES.md di gemini-ref/visual-v2/ — file revisi Gemini pakai nama/warna lain,
  TIDAK diadopsi).
- Dossier sha256 52be782443eabc7992e4cf531b2bf104cbb794252de2fafbc8a15eecf57c7280 —
  byte-identical di 2 run. 14 source (108.897 B), 1 vendored three.min.js, 0 aset.
- Screenshots v2 (1280x720, 78-136 KB): cover lebih cerah/sinematik, blob Kessar
  hilang (daratan emas bergaris pantai jelas), spiral Nyxara tajam, kanopi gelap
  bukan telur. Map tidak berubah (canvas 2D, bukan bagian redesign).
- Tes: accept1-v2 (poll diskalakan ke laju SwiftShader hari ini ~0,13x) SEMUA LOLOS —
  5 kapal spawn+fire, turret/raider kill, capture + ring hijau, scan, crate cocok/
  ditolak, map + waypoint + garis 3D, win 5/5 wilayah 2800 cr, 0 console/page error,
  0 failed request. Fuel-0: lolos di tes fokus terpisah (fuel habis 4.035 ms,
  warning, kecepatan 13,1 → 12,7). accept2-v2: kalah hull 0 + kalah timer 0 lolos.
- CATATAN: SwiftShader di VM ini jalan ~3 fps (v1 3,5 fps — perlambatan BUKAN dari
  visual v2, tapi kondisi box). Di Chrome desktop dengan GPU game jalan normal;
  screenshot + dossier tidak terpengaruh.
- Commit v2: (lihat git log). Repo sudah push, entri sudah SUBMIT 6 Des 10:35 WIB
  (submission 01a2496c-1dd4-73cb-ba9d-539268a5b3a4, commit c8def6c).
- Salvage Squad (space-salvage/) tetap cadangan, tidak disentuh.

## v1 (riwayat)
- Game v1 selesai + terverifikasi parent 6 Des ~09:00 WIB, commit b270350.
- Dossier v1 sha256 5e3f8aaa814cf51a3955d1ec769f0f20dfffce3afaed4c6e1b1c189a666cf3ee.
- Screenshots v1 (78-106 KB): cover kuat tapi separuh atas gelap, battle kuat tapi
  blob hijau Kessar Prime kayak noda, danger bagus tapi pita Nyxara smeary, map bersih.
