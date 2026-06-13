const { invoke } = window.__TAURI__.core;
const { listen } = window.__TAURI__.event;

let currentTab = "local";

// Status helpers
const ICONS = {
  ok: "✔️",
  error: "❌"
};

// DOM Elements
let statusBadge, setupSection, mainSection;
let btnInstallTools, installProgressContainer, installTaskName, installTaskPct, installBar, installMsg;
let ytUrl, timeStart, timeEnd, savePath, apiKey, btnBrowse, btnClip;
let povTracking, panSpeed, panVal, subColor, subSize, subFont, subOutlineColor, subMarginV, channelName;
let clipperProgressContainer, clipperBar, clipperTaskPct, clipperTaskName, logText;

// Steps indicators
let stepDl, stepStt, stepCrop, line1, line2;

async function checkSystemStatus() {
  try {
    statusBadge.textContent = "Mengecek Sistem...";
    statusBadge.className = "badge warning";
    
    const status = await invoke("check_status");
    
    // Update individual checklist items
    updateSetupItem("tool-ffmpeg", status.ffmpeg);
    updateSetupItem("tool-ytdlp", status.yt_dlp);
    updateSetupItem("tool-yunet", status.yunet);
    updateSetupItem("tool-whisper-cli", status.whisper_cli);
    updateSetupItem("tool-whisper-model", status.whisper_model);
    
    const allInstalled = status.ffmpeg && status.yt_dlp && status.yunet && status.whisper_model && status.whisper_cli;
    
    if (allInstalled) {
      setupSection.classList.add("hidden");
      mainSection.classList.remove("hidden");
      statusBadge.textContent = "Sistem Siap";
      statusBadge.className = "badge success";
    } else {
      setupSection.classList.remove("hidden");
      mainSection.classList.add("hidden");
      statusBadge.textContent = "Perkakas Kurang";
      statusBadge.className = "badge warning";
    }
  } catch (err) {
    showError("Gagal mengecek status sistem: " + err);
  }
}

function updateSetupItem(id, isInstalled) {
  const el = document.getElementById(id);
  if (!el) return;
  
  const icon = el.querySelector(".status-icon");
  if (isInstalled) {
    el.classList.add("ok");
    icon.textContent = ICONS.ok;
  } else {
    el.classList.remove("ok");
    icon.textContent = ICONS.error;
  }
}

async function installDependencies() {
  btnInstallTools.disabled = true;
  installProgressContainer.classList.remove("hidden");
  
  // Start listener for install progress
  const unlisten = await listen("tool-install-progress", (event) => {
    const payload = event.payload;
    
    installTaskName.textContent = payload.task.toUpperCase();
    installTaskPct.textContent = `${Math.round(payload.progress)}%`;
    installBar.style.width = `${payload.progress}%`;
    installMsg.textContent = payload.message;
    
    if (payload.task === "done") {
      setTimeout(() => {
        unlisten();
        installProgressContainer.classList.add("hidden");
        btnInstallTools.disabled = false;
        checkSystemStatus();
      }, 1500);
    }
  });
  
  try {
    await invoke("install_tools");
  } catch (err) {
    installMsg.textContent = "Error: " + err;
    installMsg.style.color = "var(--accent-red)";
    btnInstallTools.disabled = false;
  }
}

function appendLog(message) {
  logText.textContent += "\n" + message;
  const container = document.querySelector(".log-container");
  container.scrollTop = container.scrollHeight;
}

function resetClipperProgress() {
  clipperBar.style.width = "0%";
  clipperTaskPct.textContent = "0%";
  logText.textContent = "Inisialisasi pemrosesan...";
  
  stepDl.classList.add("active");
  stepStt.classList.remove("active");
  stepCrop.classList.remove("active");
  line1.classList.remove("active");
  line2.classList.remove("active");
}

async function startClipperProcess() {
  const url = ytUrl.value.trim();
  const start = timeStart.value.trim();
  const end = timeEnd.value.trim();
  const path = savePath.value.trim();
  const key = apiKey.value.trim();
  const cName = channelName.value.trim();
  const isPov = povTracking.checked;
  const rawPan = parseFloat(panSpeed.value);
  const alpha = rawPan / 100; // e.g. 5 / 100 = 0.05
  const sColor = subColor.value;
  const sSize = parseInt(subSize.value) || 24;
  const sFont = subFont.value || "Arial";
  const sOutlineColor = subOutlineColor.value;
  const sMarginV = parseInt(subMarginV.value) || 50;
  
  // Validation
  if (!url) {
    alert("Masukkan URL YouTube terlebih dahulu!");
    return;
  }
  if (!start || !end) {
    alert("Tentukan rentang waktu potongan video!");
    return;
  }
  if (!path) {
    alert("Pilih folder tujuan hasil ekspor!");
    return;
  }
  if (currentTab === "cloud" && !key) {
    alert("Masukkan Groq API Key untuk transkripsi Cloud!");
    return;
  }
  
  btnClip.disabled = true;
  clipperProgressContainer.classList.remove("hidden");
  resetClipperProgress();
  
  // Listen for progress updates
  const unlisten = await listen("clipper-progress", (event) => {
    const payload = event.payload;
    
    appendLog(`[${payload.task.toUpperCase()}] ${payload.message}`);
    
    let displayPct = payload.progress;
    
    // Step state machine based on task type
    if (payload.task === "download") {
      clipperTaskName.textContent = "Mengunduh Video YouTube...";
      stepDl.classList.add("active");
      
      // Parse real yt-dlp percentage if available
      const dlMatch = payload.message.match(/\[download\]\s+([\d\.]+)%/);
      if (dlMatch && dlMatch[1]) {
        displayPct = parseFloat(dlMatch[1]);
      }
    } else if (payload.task === "transcribe") {
      clipperTaskName.textContent = "Membuat Subtitel Otomatis...";
      stepDl.classList.add("active");
      line1.classList.add("active");
      stepStt.classList.add("active");
    } else if (payload.task === "render") {
      clipperTaskName.textContent = "Memproses Reframing (Smart POV)...";
      stepDl.classList.add("active");
      line1.classList.add("active");
      stepStt.classList.add("active");
      line2.classList.add("active");
      stepCrop.classList.add("active");
    } else if (payload.task === "done") {
      clipperTaskName.textContent = "Klip Sukses Dibuat!";
      displayPct = 100;
      btnClip.disabled = false;
      unlisten();
      setTimeout(() => {
        alert(`Klip video berhasil disimpan ke:\n${payload.message}`);
      }, 500);
    } else if (payload.task === "error") {
      clipperTaskName.textContent = "Terjadi Kesalahan";
      btnClip.disabled = false;
      unlisten();
      alert("Error: " + payload.message);
    }
    
    // Apply final calculated progress
    clipperBar.style.width = `${displayPct}%`;
    clipperTaskPct.textContent = `${Math.round(displayPct)}%`;
  });
  
  // Format target output filename
  // Save as klipku_clip_TIMESTAMP.mp4 inside the selected folder
  const timestamp = Math.floor(Date.now() / 1000);
  const outPath = `${path}\\klipku_clip_${timestamp}.mp4`;
  
  try {
    await invoke("start_clipper", {
      url,
      startTime: start,
      endTime: end,
      apiType: currentTab,
      apiKey: currentTab === "cloud" ? key : null,
      apiModel: currentTab === "cloud" ? "whisper-large-v3-turbo" : null,
      savePath: outPath,
      subtitleColor: sColor,
      subtitleSize: sSize,
      subtitleFont: sFont,
      subtitleOutlineColor: sOutlineColor,
      subtitleMarginV: sMarginV,
      isPov: isPov,
      alpha: alpha,
      channelName: cName
    });
  } catch (err) {
    appendLog(`[ERROR] Gagal menjalankan clipper: ${err}`);
    clipperTaskName.textContent = "Gagal memproses";
    btnClip.disabled = false;
  }
}

function showError(msg) {
  console.error(msg);
  statusBadge.textContent = "Error";
  statusBadge.className = "badge error";
}

// Initial setup
window.addEventListener("DOMContentLoaded", () => {
  // Elements binding
  statusBadge = document.getElementById("status-badge");
  setupSection = document.getElementById("setup-section");
  mainSection = document.getElementById("main-section");
  
  btnInstallTools = document.getElementById("btn-install-tools");
  installProgressContainer = document.getElementById("install-progress-container");
  installTaskName = document.getElementById("install-task-name");
  installTaskPct = document.getElementById("install-task-pct");
  installBar = document.getElementById("install-bar");
  installMsg = document.getElementById("install-msg");
  
  ytUrl = document.getElementById("yt-url");
  timeStart = document.getElementById("time-start");
  timeEnd = document.getElementById("time-end");
  savePath = document.getElementById("save-path");
  apiKey = document.getElementById("api-key");
  btnBrowse = document.getElementById("btn-browse");
  btnClip = document.getElementById("btn-clip");
  channelName = document.getElementById("channel-name");
  
  povTracking = document.getElementById("pov-tracking");
  panSpeed = document.getElementById("pan-speed");
  panVal = document.getElementById("pan-val");
  subColor = document.getElementById("sub-color");
  subSize = document.getElementById("sub-size");
  subFont = document.getElementById("sub-font");
  subOutlineColor = document.getElementById("sub-outline-color");
  subMarginV = document.getElementById("sub-margin-v");
  
  clipperProgressContainer = document.getElementById("clipper-progress-container");
  clipperBar = document.getElementById("clipper-bar");
  clipperTaskPct = document.getElementById("clipper-task-pct");
  clipperTaskName = document.getElementById("clipper-task-name");
  logText = document.getElementById("log-text");
  
  stepDl = document.getElementById("step-dl");
  stepStt = document.getElementById("step-stt");
  stepCrop = document.getElementById("step-crop");
  line1 = document.getElementById("line-1");
  line2 = document.getElementById("line-2");

  // Tab control
  const tabs = document.querySelectorAll(".tab-btn");
  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      tabs.forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      
      currentTab = tab.dataset.tab;
      document.querySelectorAll(".tab-content").forEach(content => {
        content.classList.remove("active");
      });
      document.getElementById(`tab-${currentTab}`).classList.add("active");
    });
  });

  // Slider control
  panSpeed.addEventListener("input", () => {
    const val = (parseFloat(panSpeed.value) / 100).toFixed(2);
    panVal.textContent = `Halus (${val})`;
  });

  // Native File Picker Browse Folder
  btnBrowse.addEventListener("click", async () => {
    try {
      const folder = await invoke("select_folder");
      savePath.value = folder;
    } catch (err) {
      console.log("Folder browser canceled", err);
    }
  });

  // Clipper Execution
  btnClip.addEventListener("click", startClipperProcess);

  // Install tools triggers
  btnInstallTools.addEventListener("click", installDependencies);

  // Run initial checklist
  checkSystemStatus();
});
