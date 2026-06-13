# Changelog

Semua perubahan penting pada proyek **KlipKu** akan didokumentasikan di berkas ini.

## [v0.1.0] - 2026-06-13

### Added
- **Backend Rust (Tauri v2)**:
  - Modul `utils` untuk mendeteksi binary system PATH, unzipping via PowerShell, dan unduh data berprogress.
  - Modul `downloader` berbasis `yt-dlp` untuk mengunduh segmen video YouTube secara langsung.
  - Modul `transcriber` untuk ekstraksi audio WAV 16kHz dan transkripsi lokal via Whisper CLI / cloud via Groq API.
  - Modul `reframe` dengan deteksi wajah YuNet ONNX berbasis `tract-onnx` dan filter smoothing Exponential Moving Average (EMA).
  - Modul `renderer` untuk pemrosesan video frame-by-frame secara streaming dengan ffmpeg read/write pipes.
  - Tambahan perintah Tauri: `check_status`, `install_tools`, `start_clipper`, `select_folder`.
- **Frontend UI**:
  - Tampilan antarmuka berdesain gelap (dark mode) premium dengan glassmorphism dan background bercahaya (ambient glow).
  - Integrasi tab pilihan transkripsi Lokal (Offline) vs Cloud (Online).
  - Form input URL, timing, parameter smoothing, penunjuk visual ketersediaan sistem, dan panel konsol log.
  - Integrasi visual langkah-langkah progress bar clipper (Download -> Subtitel -> Auto POV).

### Fixed & Improved
- **Backend**:
  - Mengubah `crate-type` di `Cargo.toml` menjadi `["rlib"]` untuk menghindari error *linker* (`export ordinal too large`) pada MinGW/GNU toolchain di Windows.
  - Memperbaiki pengiriman parameter `is_pov` dan `alpha` dari antarmuka webview ke modul `renderer.rs`.
  - Mengimplementasikan sistem *Auto-Retry* (Maksimal 3x) pada `downloader.rs` untuk menangani kegagalan jaringan/timeout saat mengunduh video via `yt-dlp`.
- **Fitur Baru (Kustomisasi Subtitle)**:
  - Menambahkan opsi antarmuka untuk memilih "Jenis Font" (*Font Family*) seperti Arial, Impact, Comic Sans, dll.
  - Menambahkan opsi "Warna Garis Tepi" (Outline Color) beserta *shadow* bawaan (ASS format).
  - Menambahkan opsi "Posisi Y (Margin Bawah)" untuk mengubah jarak vertikal *subtitle* (MarginV di ASS format).
- **Optimasi Performa & Metadata (2026-06-13)**:
  - **FFmpeg Fast-Path**: Fitur rendering mem-bypass pembacaan RAW ke memori secara total jika `is_pov` dimatikan (memanfaatkan native ffmpeg crop filter, 100x lebih cepat).
  - **Multithreading**: Transkripsi lokal via Whisper CLI kini membaca jumlah *core/thread* CPU komputer otomatis, mengizinkan konversi yang jauh lebih cepat.
  - **Metadata Kustom**: Pengguna kini dapat mengetikkan nama channel mereka yang akan tersemat ke properti MP4 secara permanen (*Artist*, *Copyright*).
  - Memperbaiki dukungan JavaScript yt-dlp dengan mengaktifkan flag `--js-runtimes node` agar terhindar dari *HTTP 400 Bad Request* saat dekode video.
  - Meningkatkan kecepatan unduhan dengan `--concurrent-fragments 4`.
