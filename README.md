<div align="center">
  <img src="public/assets/aistudio/Logo-SK-Sri-Pulai-Perdana-01_51d67197.jpg" alt="Logo SK Sri Pulai Perdana" width="110" />
  <h1>SISTEM e-TASMIK · SK Sri Pulai Perdana</h1>
  <p><strong>Kod Sekolah: JBA1137</strong> · Sistem Pengurusan &amp; Pemantauan Bacaan al-Quran serta Iqra</p>
</div>

---

## Cara Papar Secara Percuma di GitHub Pages (2 Pilihan)

Repositori ini kini menyokong kedua-dua cara paparan terus di GitHub Pages supaya ia dapat dibuka secara langsung di pelayar:

### Pilihan 1 (Paling Pantas — Folder `/docs` Siap Dibina)
Folder `/docs` dalam repositori ini sudah mengandungi hasil binaan statik lengkap (`index.html`, `404.html`, `.nojekyll`, aset gambar, dan kod JS/CSS):

1. Muat naik (*push*) semua fail ke repositori GitHub anda (cawangan `main`).
2. Di GitHub, buka **Settings** &rarr; **Pages**.
3. Pada **Build and deployment** &rarr; **Source**, pilih **Deploy from a branch**.
4. Pilih **Branch: `main`** dan folder **`/docs`**, kemudian klik **Save**.
5. Tunggu 1–2 minit dan buka URL GitHub Pages yang diberikan:
   `https://<nama-pengguna>.github.io/<nama-repositori>/`

### Pilihan 2 (Binaan Automatik Melalui GitHub Actions)
1. Di GitHub, buka **Settings** &rarr; **Pages** &rarr; **Source** dan pilih **GitHub Actions**.
2. Setiap kali kod dikemas kini ke `main`, workflow `.github/workflows/deploy.yml` akan membina dan menerbitkan aplikasi secara automatik.

---

## Wajib: Aktifkan Log Masuk Google Firebase untuk Domain GitHub Pages

Kerana GitHub Pages adalah pengehosan statik percuma tanpa pelayan Node.js, log masuk pada GitHub Pages menggunakan **Akaun Google (Firebase)** untuk menyimpan dan menyegerakkan data guru, murid, dan tasmik secara masa nyata:

1. Buka [Firebase Console](https://console.firebase.google.com/) dan pilih projek **`gen-lang-client-0758010401`**.
2. Pergi ke **Authentication** &rarr; **Settings** &rarr; **Authorized domains**.
3. Klik **Add domain** dan masukkan domain GitHub Pages anda (contoh: `<nama-pengguna>.github.io`).

---

## Ringkasan Ciri Utama

- **Pentadbir**: Mengurus guru, murid, kelas, sesi akademik, akaun pengguna, rekod audit, sandaran JSON, dan tetapan sekolah.
- **Guru Tasmik**: Merekod sesi tasmik harian, menilai bacaan (Tajwid, Fasahah, Kelancaran, Adab), serta menyemak bacaan murid di rumah.
- **Murid**: Melihat tahap bacaan terkini, sejarah tasmik, penilaian guru, dan menghantar rekod bacaan di rumah.

---

## Menjalankan Secara Tempatan / Pelayan Penuh

```bash
npm install
npm run dev
```

Untuk membina semula folder `/docs` bagi GitHub Pages selepas mengubah kod:

```bash
npm run build:pages
```
