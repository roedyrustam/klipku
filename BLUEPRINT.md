# Blueprint Proyek: KlipKu

Aplikasi desktop pemotong video otomatis berbasis Rust & Tauri v2 yang dirancang secara ringan, cepat, dan handal.

- **Versi**: v0.1.0 (MVP)
- **Terakhir Diperbarui**: 2026-06-13
- **Teknologi Utama**: Rust, Tauri v2, HTML5/CSS3/JS, FFmpeg, yt-dlp, YuNet ONNX, Whisper.cpp

---

## 1. Arsitektur Sistem

KlipKu menggabungkan UI modern berbasis Webview dengan performa backend native Rust yang tinggi melalui Tauri v2.

```
┌─────────────────────────────────────────────────────────┐
│                    FRONTEND (HTML/JS/CSS)               │
│  - Form Input & Settings                                │
│  - Setup Checklist Overlay                              │
│  - Realtime Progress Monitor                            │
└──────────────────────────┬──────────────────────────────┘
                           │ IPC (Tauri Command Invocation)
                           ▼
┌─────────────────────────────────────────────────────────┐
│                    BACKEND (Rust)                       │
│  - lib.rs: Command Handler                              │
│  - utils.rs: Download Helper & Path Resolver            │
│  - downloader.rs: yt-dlp Execution                      │
│  - transcriber.rs: Audio Waveform & Whisper.cpp         │
│  - reframe.rs: Tract ONNX YuNet Face Detection          │
│  - renderer.rs: Stream Video Cropper & Subtitle Burner  │
└──────────────────────────┬──────────────────────────────┘
                           │ Stdout/Stdin Process Pipe
                           ▼
┌─────────────────────────────────────────────────────────┐
│                    SYSTEM BINARIES & AI                 │
│  - ffmpeg.exe & ffprobe.exe (Video/Audio Manipulation)  │
│  - yt-dlp.exe (YouTube Downloader Segment)             │
│  - whisper-cli.exe & ggml-tiny.bin (Offline STT)       │
└─────────────────────────────────────────────────────────┘
```

---

## 2. Modul Fitur Utama

### A. Modul Downloader (`downloader.rs`)
- Menggunakan `yt-dlp` untuk mengunduh bagian segmen spesifik menggunakan parameter `--download-sections`.
- Secara otomatis menggabungkan video dan audio yang diunduh ke format kontainer MP4 menggunakan opsi `-f bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4] / bv+ba/b` agar downstream decoding berjalan dengan lancar.

### B. Modul Transkripsi (`transcriber.rs`)
- **Ekstraksi Audio**: Menggunakan FFmpeg untuk mengubah stream audio video masukan ke berkas PCM WAV 16kHz mono 16-bit (`audio.wav`) yang siap dibaca Whisper.
- **Transkripsi Lokal**: Memanggil `whisper-cli.exe` secara lokal dengan model `ggml-tiny.bin` untuk memproses transkripsi dan menghasilkan file SRT secara offline.
- **Transkripsi Cloud**: Memanggil endpoint REST Groq/OpenAI dengan format respons `srt` untuk mendapatkan file SRT subtitle dengan latensi super rendah (< 1 detik).

### C. Modul Smart POV (`reframe.rs` & `renderer.rs`)
- **Deteksi Wajah**: Membaca stream frame RGB24 (raw video) via stdout pipe dari FFmpeg. Menggunakan runtime model `tract-onnx` (pure Rust) untuk mendeteksi koordinat wajah menggunakan model YuNet ONNX (~330KB) secara real-time.
- **Camera Panning (Smoothing)**: Menggunakan algoritma Exponential Moving Average (EMA) dengan parameter smoothing `alpha` untuk meredam gerakan kamera horizontal (crop start X-offset) agar transisi crop vertical terasa halus seperti panning kamera profesional.
- **Streaming Crop**: Memotong koordinat frame di memori RAM dan mengalirkan raw video frame berukuran 9:16 (lebar = tinggi * 9 / 16) langsung ke stdin encoder FFmpeg tanpa menulis berkas sementara ke disk storage.
- **Subtitle Burn-In**: Membakar file subtitle SRT langsung ke video output menggunakan filter `-vf "subtitles=temp_subs.srt"` di FFmpeg writer.

---

## 3. Struktur Direktori Data Aplikasi

Seluruh binary portabel, model AI, dan berkas pemrosesan sementara disimpan di folder data lokal pengguna:
`C:\Users\<Username>\AppData\Local\com.roedy.tauri-app\`
- `bin/`: Menyimpan `ffmpeg.exe`, `ffprobe.exe`, `yt-dlp.exe`, dan `whisper-cli.exe`.
- `models/`: Menyimpan `face_detection_yunet_2023mar.onnx` dan `ggml-tiny.bin`.
