# Server notifikasi (Firebase Cloud Functions)

Mengirim notifikasi push walaupun app tertutup:

| Function | Kapan jalan | Isi |
|---|---|---|
| `pengingat` | setiap 1 menit | pengingat baca harian tepat di jam pilihan tiap anggota (+ pengingat malam 20:00), undangan My 2027, kabar kebun gabungan |
| `kabarBerkat` | begitu `berkat/{uid}` berubah | permintaan doa baru, teman mendoakan pokok doamu, kata penyemangat, berkat baru (kalau diaktifkan), jawaban Tanya pemimpin (cara lama) |
| `kabarTanya` | begitu `tanya/{id}` dijawab | jawaban Tanya pemimpin |
| `kirimUji` | tombol "Kirim notifikasi uji" | push uji ke perangkat itu |

Semua kabar juga ditulis ke lonceng (`progress/{uid}.akt`), jadi isi lonceng dan push sama.
Selama server ini aktif, ia menulis `sys/fn` setiap 5 menit dan pengirim lama di GitHub Actions
(`scripts/send-reminders.mjs`) otomatis diam, jadi tidak ada notifikasi ganda.

## Memasang / memperbarui (dari laptop, tanpa memasang apa pun)

Perlu paket **Blaze** di Firebase. Lalu:

1. Buka https://shell.cloud.google.com dengan akun Google pemilik project.
2. Tempel perintah ini, lalu Enter:

   ```
   rm -rf Bible-reading-schedule && git clone https://github.com/elizavetras-bit/Bible-reading-schedule.git && cd Bible-reading-schedule/functions && npm ci && cd .. && npx -y firebase-tools@latest deploy --only functions --project bible-reading-schedule-59cd4
   ```

3. Kalau ada pertanyaan, tekan Enter (jawaban bawaan). Kalau pemasangan pertama gagal dengan pesan
   tentang "Eventarc" atau "permission", tunggu 5 menit lalu jalankan perintah yang sama lagi.

## Uji di komputer sendiri (emulator)

`firebase emulators:start --only firestore,functions` dengan konfigurasi yang punya bagian `firestore`.
Di emulator, push tidak dikirim ke FCM tapi ditulis ke koleksi `_uji`; token yang diawali `mati` dianggap kedaluwarsa.
