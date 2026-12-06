# Visual v2 — catatan parent (6 Des 2026, ~09:40 WIB)

Sumber: AI Studio chat yang sama, Gemini 4 Hydrogen, Thinking High, 09:08-09:38 WIB. File di folder ini (art.js 19K, planets.js 11K, ships.js 20K, main.js 16K + PDF arsip chat). Semua lolos node --check, nol TODO/placeholder.

## Yang benar-benar berubah (visual saja, sesuai pesanan)
- art.js: nebula sky dome biru-violet pekat, 3 awan besar (cyan/magenta/gold), milky band, 2500+ bintang 2 lapis, ambient/hemisphere lebih terang, + createHaloTexture.
- planets.js: tekstur digambar ulang (daratan emas bersih, pita badai spiral tajam), rim-glow shell shader Fresnel + halo sprite aditif per planet.
- ships.js: hull beveled via ExtrudeGeometry, sayap tipis menyapu, kanopi faceted transparan biru-violet gelap (bukan kubah putih), nozzle emissive + plume 2 lapis.
- main.js: ACESFilmicToneMapping, exposure 1.24. Kamera FOV 52 + staging ?stage= sama.
- Gambar referensi: TIDAK ADA — Studio bilang tidak ada image tool di chat itu. Penilaian visual baru harus lewat screenshot render game, bukan gambar Gemini.

## TIGA ketidaksesuaian — builder v2 WAJIB tahu
1. **Nama planet + layout beda dari game sekarang.** File revisi (dan cetak biru asli) pakai Vaelora, Khorath (-295,-315, r32, tier 1, 380), Pyrrhos (425,-430, r35, tier 2, 520), Nyxis (-465,-610, r36, tier 3, 700), Solara (45,-935, r44, tier 3, 1000). Game sekarang (yang user lihat) pakai Vaelora, Kessar Prime, Threx Hollow, Nyxara, Solmere dengan posisi/tier/credit dari prompt Part 1 laporan pertama. Klaim agen browser "PLANET_DEFS persis sama" SALAH — dia cuma cek Vaelora. **Keputusan: game tetap pakai nama/posisi/tier/credit yang sekarang. Yang diambil dari revisi HANYA teknik visualnya.**
2. **Warna kapal beda.** Revisi + cetak biru asli: 0x22e6ff / 0xff4b3e / 0x34f59a / 0xb967ff / 0xffcc33. Game sekarang: 0x22e6ff / 0xff7a1a / 0x39e75f / 0xb06bff / 0xffd447 (dari prompt Part 1). **Tetap pakai warna game sekarang.**
3. **Gaya file beda.** Revisi = IIFE klasik, THREE global, tanpa import. Game sekarang = ES module (`import * as THREE from 'three'`). **Bukan drop-in — builder v2 menulis ulang bagian visualnya dalam gaya module game sekarang, di sesinya sendiri (aturan transcript gate sama seperti v1).**

## Akar masalah nama/warna
Teks prompt Part 1 di laporan pertama (Kessar Prime, Threx Hollow, Nyxara, Solmere, warna #ff7a1a dst) TIDAK cocok dengan file kode yang Gemini kirim di sesi yang sama (Khorath, Pyrrhos, Nyxis, Solara, warna #ff4b3e dst). Entah teksnya hasil rekonstruksi agen browser dari layar terpotong, entah Gemini sendiri tidak konsisten antara prompt dan kode. Yang jadi sumber otoritatif = file kode di disk (gemini-ref/code/). Game yang dibangun mengikuti teks Part 1 — dan itulah yang user lihat. Jangan ubah nama/warna tanpa kata user.
