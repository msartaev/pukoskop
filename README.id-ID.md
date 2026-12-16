<img align="right" src="public/puff.svg" width="114" alt="">

# Kentutologi

[English](README.md) · [Русский](README.ru-RU.md) · [Español](README.es-ES.md) · **Bahasa Indonesia** · [简体中文](README.zh-CN.md)

**Sekali kentut, empat hidangan.** Rekam beberapa detik dan lihat apa saja yang kamu makan hari ini. Sup kacang polong berisi musik? Sedikit kaviar kalajengking lapar? Si kucing minta dicatat bahwa kali ini bukan dia pelakunya.

**[Coba Kentutologi →](https://msartaev.github.io/pukoskop/id.html)**

## Cara mencoba

1. Ketuk **Coba demo bersuara** untuk mencoba tanpa mikrofon. Kalau mau menaikkan volume, risiko ditanggung sendiri.
2. Untuk membuat laporanmu sendiri, ketuk **Rekam kentut**. Waktumu tujuh detik. Ketuk **Selesai** untuk berhenti lebih awal atau pilih berkas audio berdurasi maksimal satu menit dengan ukuran hingga 10 MB.
3. Lihat durasi, tingkat suara tertinggi, jumlah letupan, dan menu harianmu. Kamu bisa mengganti bahasa langsung di layar hasil. Cerita, hidangan, dan porsinya tetap sama.

Tombol **Bagikan** mengirim gambar PNG berukuran 1080 × 1350 dengan pesan “Coba Kentutologi, yuk!” dan tautan ke versi bahasa yang sama. Kalau aplikasi obrolan menghilangkan keterangannya, ketuk **Salin undangan beserta tautan**. Kalau browser tidak mendukung berbagi berkas, kamu bisa mengunduh kartunya.

## Yang tersimpan di perangkatmu

Browser memproses audio di memori. Rekaman berhenti saat kamu meninggalkan tab. Kentutologi tidak mengunggah rekaman atau menyimpan laporanmu. Jika penyimpanan lokal tersedia, aplikasi mengingat bahasa pilihanmu dan nomor cerita yang baru muncul. [Halaman utama](https://msartaev.github.io/pukoskop/) mengutamakan bahasa pilihanmu, lalu bahasa browser, dan terakhir bahasa Inggris. Tautan yang dibagikan membuka versi bahasanya sendiri tanpa mengubah pilihanmu.

Total publik hanya mencakup laporan yang selesai dari mikrofon dan file. Demo tidak ikut dihitung. Hanya versi GitHub Pages yang mengirim jenis aktivitas ke penghitung. Data yang disimpan berupa jumlah harian menurut waktu Moskow untuk kunjungan, laporan selesai (termasuk demo), demo yang dimulai, dan ketukan Bagikan. Browser mengingat waktu terakhir aplikasi dibuka. Jika jaraknya kurang dari 30 menit, kunjungan tetap dihitung sekali.

Aplikasi ini gratis dan tidak memerlukan akun. Untuk menampilkan tautan dukungan sukarela, isi profil publik Boosty di [src/config.ts](src/config.ts) lalu bangun ulang aplikasi.

## Cara kerja

- Penganalisis mengukur puncak sinyal dalam dBFS dan menghitung amplitudo RMS setiap 20 milidetik. Jeda minimal 120 milidetik memisahkan dua letupan.
- Ada tujuh kategori suara dengan delapan cerita di setiap kategori. Urutannya diacak tanpa pengulangan dalam satu putaran. Saat putaran baru dimulai, empat cerita terakhir dihindari. Demo memutar tujuh suara sintetis secara bergantian dengan variasi nada dan warna suara.
- Katalog memuat 32 kelompok, masing-masing berisi delapan bahan dan delapan cara penyajian. Totalnya 2.048 kombinasi. Audio yang sama menghasilkan menu dan berat yang sama. Dua demo pertama memiliki menu khusus. Berat gabungan empat porsi maksimal 5 kg.

## Menjalankan aplikasi secara lokal

Siapkan Node.js 20 atau lebih baru, npm, dan server web lokal. Jika Python 3 sudah terpasang, jalankan perintah berikut dari direktori utama repositori.

```sh
npm ci
npm test
python3 -m http.server 8080 --bind 127.0.0.1
```

Buka [aplikasi lokal](http://127.0.0.1:8080/dist/id.html) atau [uji audio di browser](http://127.0.0.1:8080/tests/audio.html). Pengujian memakai sinyal sintetis dan berkas WAV tanpa meminta akses mikrofon. Perekaman langsung memerlukan HTTPS atau localhost.

| Perintah | Fungsi |
| --- | --- |
| `npm run typecheck` | Memeriksa tipe TypeScript dalam mode ketat tanpa menghasilkan berkas |
| `npm run build` | Membangun aplikasi dan halaman dalam lima bahasa di `dist/` |
| `npm test` | Membangun aplikasi dan menjalankan pengujian Node.js |
| `npm run deploy` | Menjalankan pengujian dan menerbitkan hasilnya ke `gh-pages` |

Kode sumber ada di cabang `main`. GitHub Pages menayangkan situs dari direktori utama cabang `gh-pages`. Buat commit terlebih dahulu. Skrip memeriksa alamat repositori dan memastikan semua perubahan sudah tersimpan dalam commit, lalu menyalin cabang publikasi ke direktori sementara dan mengirim perubahan tanpa menulis ulang riwayat. Kamu perlu izin tulis ke repositori.

## Panduan proyek

- [audio.ts](src/audio.ts) dan [capture.ts](src/capture.ts) menangani masukan audio. [sound.ts](src/sound.ts) mengukur sinyal, membuat suara demo, dan memilih porsi.
- [events.ts](src/events.ts) dan [pantry.ts](src/pantry.ts) memuat cerita dan resep. Pastikan urutan entri di [en.ts](src/en.ts), [es.ts](src/es.ts), [id.ts](src/id.ts), dan [zh.ts](src/zh.ts) sama dengan urutan aslinya.
- [copy.ts](src/copy.ts), [language.ts](src/language.ts), dan [reports.ts](src/reports.ts) mengatur terjemahan dan pilihan bahasa.
- [app.ts](src/app.ts), [display.ts](src/display.ts), [card.ts](src/card.ts), dan [share.ts](src/share.ts) mengatur antarmuka, bentuk gelombang, kartu, dan undangan. Aplikasi tidak memerlukan dependensi tambahan saat dijalankan.

## Sumber dan lisensi

Sebagian nama makanan dan nilai energi berasal dari [FoodData Central, SR Legacy, April 2018](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip) milik Departemen Pertanian Amerika Serikat, dengan lisensi CC0 1.0. Data diakses pada 16 Desember 2026. Jika tersedia, kolom ketiga pada entri makanan berisi FDC ID. Nilai energi menggunakan ID zat gizi 1008. Katalog disertakan dalam aplikasi.

Fon Manrope menggunakan lisensi [SIL Open Font License 1.1](public/OFL.txt).
