# KlipKu ⚡

Aplikasi desktop pemotong video YouTube otomatis yang **sangat cepat**, **ringan**, dan **powerful** menggunakan backend **Rust** dan antarmuka **Tauri v2**. 

Aplikasi ini secara otomatis memotong video dari format landscape (16:9) ke format vertical (9:16) untuk TikTok/Reels/Shorts dengan fitur pelacakan wajah aktif (Smart POV), menanamkan teks subtitle otomatis (Auto Subtitles), dan memungkinkan kustomisasi metadata video (Copyright/Author).

---

## 🌟 Fitur Utama

1. **Ultra-Fast YouTube Clipper**: Unduh segmen waktu spesifik dari video YouTube secara langsung tanpa mengunduh keseluruhan video. Kini dilengkapi dengan teknologi *Concurrent Fragments* untuk mempercepat unduhan.
2. **Smart Reframe (Auto POV)**: Deteksi wajah subjek menggunakan AI model YuNet ONNX (pure Rust). Pemotongan gambar (crop) bergeser secara mulus (smooth camera panning) untuk selalu memosisikan wajah subjek di tengah layar.
3. **Optimized Native Rendering (Fast-Path)**: Jika Auto POV dimatikan, KlipKu akan memanfaatkan *native crop filter* milik FFmpeg yang mampu merender video **ratusan kali lipat lebih cepat** dibandingkan memprosesnya via memori CPU.
4. **Auto Subtitles (Speech-to-Text)**:
   - **Mode Offline (Lokal)**: Transkripsi lokal aman tanpa internet menggunakan `whisper.cpp` (Model ggml-tiny) dengan dukungan **CPU Multi-Threading Dinamis**.
   - **Mode Online (Cloud API)**: Transkripsi instan dengan akurasi super tinggi menggunakan API Groq Cloud (Whisper Large V3).
5. **Kustomisasi Metadata Copyright**: Tanamkan secara permanen nama Channel Anda ke dalam identitas file video (*Artist*, *Copyright*, *Title*).
6. **Desain UI Premium & Modern**: Dibangun dengan antarmuka gelap (*dark mode*) yang memukau, glassmorphism, dan *glow effect*.

---

## 🛠️ Prasyarat Sistem

1. **Windows 10/11** (64-bit)
2. **Rust & Cargo** (Untuk build dari source code)
3. **Node.js** (Versi LTS) - **Sangat Penting!**
   > *Catatan: Node.js wajib terinstal pada sistem Anda agar `yt-dlp` dapat mengeksekusi JavaScript dari server YouTube untuk mendekode file video.*

---

## 🚀 Cara Menjalankan Aplikasi (Mode Pengembang)

1. *Clone* repositori ini dan pastikan Anda berada di direktori `C:\klipku`.
2. Pasang dependensi NodeJS untuk frontend UI:
   ```bash
   npm install
   ```
3. Mulai aplikasi melalui Tauri CLI:
   ```bash
   npm run tauri dev
   ```

### Setup Otomatis pada Penggunaan Pertama
Saat pertama kali dijalankan, KlipKu akan mendeteksi apabila perangkat eksternal (*dependencies*) belum lengkap. Anda cukup mengklik tombol **"Pasang Semua Perkakas"** di aplikasi, dan sistem akan mengunduh secara otomatis:
- `ffmpeg.exe` & `ffprobe.exe`
- `yt-dlp.exe`
- `whisper-cli.exe`
- Model Deteksi Wajah YuNet (ONNX)
- Model Transkripsi Lokal Whisper (Tiny)

Semua perkakas akan disimpan secara aman dan diisolasi di dalam direktori `AppData\Local\com.klipku.app\bin`.

---

## 📐 Arsitektur Teknis Singkat
- **Frontend**: Vanilla HTML/JS dengan CSS Murni (Modern UI Design, Glassmorphism). Berkomunikasi dengan sistem menggunakan Tauri IPC (`window.__TAURI__.core.invoke`).
- **Backend**: Rust.
  - `downloader.rs`: Menggunakan Subprocess untuk memanggil `yt-dlp` (dengan flag `--js-runtimes node`) dan me-*relay* progress *stderr* asinkron melalui saluran *channel* MPSC `tokio`.
  - `renderer.rs`: Dua jalur komputasi (Fast Path Native FFmpeg & CPU Rawvideo dengan Tract ONNX) agar memaksimalkan potensi CPU sesuai kebutuhan.
  - `transcriber.rs`: Mendukung API Multipart ke *Cloud API*, maupun memanggil proses sub-sistem Whisper C++ dengan pendeteksian otomatis *Thread CPU*.

---

## 📄 Lisensi
Dikembangkan secara lokal untuk keperluan penggunaan pribadi, otomasi kliping YouTube, maupun profesional pembuatan konten. Hak Cipta dilindungi.
