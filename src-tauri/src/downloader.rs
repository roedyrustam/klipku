use std::path::Path;
use std::process::Stdio;
use tokio::process::Command;

pub async fn download_youtube_segment(
    url: &str,
    start_time: &str,
    end_time: &str,
    output_path: &Path,
    yt_dlp_path: &Path,
    ffmpeg_path: &Path,
    mut progress_callback: impl FnMut(String) + Send + 'static,
) -> Result<(), String> {
    let section_arg = format!("*{}-{}", start_time, end_time);
    
    // We prefer mp4 container format for easy downstream parsing
    let format_filter = "bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4] / bv+ba/b";
    
    let max_retries = 3;
    let mut attempt = 0;
    
    loop {
        attempt += 1;
        
        let mut cmd = Command::new(yt_dlp_path);
        cmd.args(&[
            "--download-sections", &section_arg,
            "--force-keyframes-at-cuts",
            "-f", format_filter,
            "--js-runtimes", "node",
            "--concurrent-fragments", "4",
            "--no-playlist",
            "-o", &output_path.to_string_lossy(),
            url
        ]);
        
        // If ffmpeg_path contains a parent directory, it's a specific path.
        // If it's just "ffmpeg" or "ffmpeg.exe", it's in the system PATH, and we should omit --ffmpeg-location
        // so yt-dlp can find it automatically.
        if ffmpeg_path.parent().map(|p| !p.as_os_str().is_empty()).unwrap_or(false) {
            cmd.arg("--ffmpeg-location");
            cmd.arg(ffmpeg_path);
        }
        
        cmd.stdout(Stdio::piped());
        cmd.stderr(Stdio::piped());
        
        let mut child = match cmd.spawn() {
            Ok(c) => c,
            Err(e) => {
                if attempt >= max_retries {
                    return Err(format!("Gagal menjalankan yt-dlp setelah {} percobaan: {}", max_retries, e));
                }
                progress_callback(format!("[Peringatan] Gagal spawn yt-dlp (Percobaan {}/{}). Mencoba lagi...", attempt, max_retries));
                tokio::time::sleep(tokio::time::Duration::from_secs(2)).await;
                continue;
            }
        };
        
        // Read stderr/stdout to report status
        let stdout = child.stdout.take().unwrap();
        let stderr = child.stderr.take().unwrap();
        
        let (tx, mut rx) = tokio::sync::mpsc::channel(100);
        let tx1 = tx.clone();
        let tx2 = tx;
        
        tokio::spawn(async move {
            let mut reader = tokio::io::BufReader::new(stdout);
            let mut line = String::new();
            use tokio::io::AsyncBufReadExt;
            while let Ok(bytes) = reader.read_line(&mut line).await {
                if bytes == 0 { break; }
                let _ = tx1.send(line.clone()).await;
                line.clear();
            }
        });
        
        tokio::spawn(async move {
            let mut reader = tokio::io::BufReader::new(stderr);
            let mut line = String::new();
            use tokio::io::AsyncBufReadExt;
            while let Ok(bytes) = reader.read_line(&mut line).await {
                if bytes == 0 { break; }
                let _ = tx2.send(format!("[STDERR] {}", line)).await;
                line.clear();
            }
        });
        
        while let Some(line) = rx.recv().await {
            let trimmed = line.trim();
            if !trimmed.is_empty() {
                if trimmed.contains("[download]") || trimmed.contains("ERROR") || trimmed.contains("[STDERR]") {
                    progress_callback(trimmed.to_string());
                }
            }
        }
        
        let status = child.wait().await.map_err(|e| format!("Error menunggu proses yt-dlp: {}", e))?;
        
        if status.success() {
            return Ok(());
        } else {
            if attempt >= max_retries {
                return Err(format!("yt-dlp gagal mengunduh setelah {} percobaan.", max_retries));
            }
            
            // Clean up potentially corrupted partial file
            let _ = tokio::fs::remove_file(output_path).await;
            
            progress_callback(format!("[Peringatan] Download gagal atau terputus (Percobaan {}/{}). Mengulang dalam 3 detik...", attempt, max_retries));
            tokio::time::sleep(tokio::time::Duration::from_secs(3)).await;
        }
    }
}
