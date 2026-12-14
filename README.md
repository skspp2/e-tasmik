<div align="center">
  <img src="public/assets/aistudio/Logo-SK-Sri-Pulai-Perdana-01_51d67197.jpg" alt="Logo SK Sri Pulai Perdana" width="110" />
  <h1>SISTEM e-TASMIK · SK Sri Pulai Perdana</h1>
  <p><strong>Kod Sekolah: JBA1137</strong> · Sistem Pengurusan &amp; Pemantauan Bacaan al-Quran serta Iqra</p>
</div>

---

## Ringkasan Sistem

**SISTEM e-TASMIK** dibangunkan untuk memudahkan pengurusan rekod tasmik harian, penilaian berkala, laporan prestasi, dan pemantauan bacaan kendiri murid di rumah merentas tiga peranan:

- **Pentadbir**: Mengurus guru, murid, kelas, sesi akademik, akaun pengguna, rekod audit, dan tetapan sekolah.
- **Guru Tasmik**: Merekod sesi tasmik murid, menilai bacaan (Tajwid, Fasahah, Kelancaran, Adab), serta menyemak bacaan murid di rumah.
- **Murid**: Melihat tahap bacaan terkini, sejarah tasmik, penilaian guru, dan menghantar rekod bacaan di rumah untuk disemak guru.

---

## Kenapa Kod Sumber Tidak Terus Papar Jika Dibuka Terus di GitHub?

Aplikasi ini dibina menggunakan **React, TypeScript, Vite, dan Tailwind CSS**. Fail mentah seperti `.tsx` tidak boleh dijalankan terus oleh pelayar web tanpa proses binaan (`npm run build`) untuk menghasilkan fail statik dalam folder `dist/`. Selain itu, URL projek GitHub Pages menggunakan sub-laluan seperti `https://nama-pengguna.github.io/nama-repositori/`.

Repositori ini kini telah dilengkapkan dengan:
1. **Aliran Kerja GitHub Actions** (`.github/workflows/deploy.yml`) yang membina folder `dist/` secara automatik dan menerbitkannya ke **GitHub Pages (Percuma)**.
2. **Laluan asas dinamik (`VITE_BASE_PATH`)** supaya logo sekolah, aset imej, skrip, dan gaya CSS dimuatkan dengan betul di URL GitHub Pages.
3. **Penghalaan `HashRouter` automatik** pada domain `*.github.io` (beserta salinan `404.html`) supaya muat semula halaman tidak menghasilkan ralat 404.
4. **Pengesanan pengehosan statik pada skrin log masuk** supaya paparan GitHub Pages terus menggunakan **Log Masuk Akaun Google (Firebase)** kerana GitHub Pages tidak menjalankan pelayan Node.js (`server.ts`).

---

## Cara Papar Secara Percuma Melalui GitHub Pages

1. **Muat naik / Push semua fail** ke repositori GitHub anda pada cawangan `main` (atau `master`).
2. Di GitHub, buka tab **Settings** &rarr; **Pages**.
3. Pada bahagian **Build and deployment** &rarr; **Source**, pilih **GitHub Actions**.
4. Pergi ke tab **Actions** dan pastikan workflow **Deploy ke GitHub Pages** berjaya dijalankan (`Success`).
5. Buka pautan URL percuma yang dipaparkan oleh GitHub Pages:
   `https://<nama-pengguna>.github.io/<nama-repositori>/`

### Penting: Aktifkan Log Masuk Google Firebase pada Domain GitHub Pages

Untuk membolehkan guru, pentadbir, dan murid log masuk serta berkongsi data secara masa nyata melalui pautan GitHub Pages:

1. Buka [Firebase Console](https://console.firebase.google.com/) dan pilih projek **`gen-lang-client-0758010401`**.
2. Pergi ke **Authentication** &rarr; **Settings** &rarr; **Authorized domains**.
3. Klik **Add domain** dan masukkan domain GitHub Pages anda (contoh: `<nama-pengguna>.github.io`).

---

## Menjalankan Secara Tempatan / Pelayan Penuh (Pilihan)

Jika anda menjalankan sistem bersama pelayan Node.js (`server.ts`) untuk sokongan kata laluan peranan tempatan di samping Firebase:

```bash
npm install
npm run dev
```

Untuk membina versi produksi:

```bash
npm run build
npm start
```
