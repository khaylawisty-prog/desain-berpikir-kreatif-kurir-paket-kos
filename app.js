import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getDatabase, ref, set, onValue } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

// Ganti dengan konfigurasi dari Firebase Console milikmu
const firebaseConfig = {
  apiKey: "ISI_API_KEY_KAMU",
  databaseURL: "https://NAMA-PROJECT-KAMU-default-rtdb.firebaseio.com",
  projectId: "NAMA-PROJECT-KAMU"
};

// Password Smart Box per kamar (kamar lain tidak bisa dibuka tanpa password kamarnya)
const AKUN_KAMAR = {
  kamar_01: { label: "Kamar 01", password: "box01password" },
  kamar_02: { label: "Kamar 02", password: "box02password" },
  kamar_03: { label: "Kamar 03", password: "box03password" },
  kamar_04: { label: "Kamar 04", password: "box04password" },
  kamar_05: { label: "Kamar 05", password: "box05password" }
};

const STORAGE_NAMA_KEY = "smartbox_saved_nama_v1";
const STORAGE_PIN_KEY = "smartbox_saved_pins_v1";

let db = null;
const isConfigured = !firebaseConfig.apiKey.includes("ISI_API_KEY");

if (isConfigured) {
  const app = initializeApp(firebaseConfig);
  db = getDatabase(app);
}

// State
let namaPenghuniAktif = "";
let kamarAktifId = null;
let kamarAktifLabel = "";
let adaPaket = false;
let pinAktif = "1234";
let pinTerlihat = false;
let passwordTerlihat = false;
let timerPintu = null;
let timerNotif = null;
let unsubPaket = null;
let unsubPin = null;

// Elemen DOM
const notifPaketBanner = document.getElementById("notifPaketBanner");
const notifPaketJudul = document.getElementById("notifPaketJudul");
const notifPaketPesan = document.getElementById("notifPaketPesan");
const btnTutupNotif = document.getElementById("btnTutupNotif");

const judulUtama = document.getElementById("judulUtama");
const subjudulUtama = document.getElementById("subjudulUtama");

const btnTema = document.getElementById("btnTema");
const iconTema = document.getElementById("iconTema");
const labelTema = document.getElementById("labelTema");

const halamanLogin = document.getElementById("halamanLogin");
const formLogin = document.getElementById("formLogin");
const inputNamaPenghuni = document.getElementById("inputNamaPenghuni");
const selectKamar = document.getElementById("selectKamar");
const inputPasswordBox = document.getElementById("inputPasswordBox");
const btnTogglePass = document.getElementById("btnTogglePass");
const iconMataPass = document.getElementById("iconMataPass");
const pesanErrorLogin = document.getElementById("pesanErrorLogin");

const halamanKontrol = document.getElementById("halamanKontrol");
const statusPaketBadge = document.getElementById("statusPaketBadge");
const statusPaketText = document.getElementById("statusPaketText");
const statusPaketDesc = document.getElementById("statusPaketDesc");
const btnSimulasiPaket = document.getElementById("btnSimulasiPaket");

const statusPintuBadge = document.getElementById("statusPintuBadge");
const statusPintuText = document.getElementById("statusPintuText");
const doorProgressBar = document.getElementById("doorProgressBar");
const btnBukaPintu = document.getElementById("btnBukaPintu");
const btnBukaText = document.getElementById("btnBukaText");

const pinMaskDisplay = document.getElementById("pinMaskDisplay");
const btnTogglePin = document.getElementById("btnTogglePin");
const iconMata = document.getElementById("iconMata");
const inputPinBaru = document.getElementById("inputPinBaru");
const btnSimpanPin = document.getElementById("btnSimpanPin");

const logList = document.getElementById("logList");

// --- Simpan & Muat Nama & PIN di localStorage ---
function simpanNamaPenghuni(nama) {
  try {
    localStorage.setItem(STORAGE_NAMA_KEY, nama);
  } catch {
    // Abaikan jika penyimpanan browser diblokir
  }
}

function ambilNamaPenghuni() {
  try {
    return localStorage.getItem(STORAGE_NAMA_KEY) || "";
  } catch {
    return "";
  }
}

function muatSemuaPinTersimpan() {
  try {
    const raw = localStorage.getItem(STORAGE_PIN_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function simpanPinKamar(kamarId, pin) {
  if (!kamarId || !pin) return;
  const semua = muatSemuaPinTersimpan();
  semua[kamarId] = String(pin);
  try {
    localStorage.setItem(STORAGE_PIN_KEY, JSON.stringify(semua));
  } catch {
    // Abaikan jika penyimpanan browser diblokir
  }
}

function ambilPinKamar(kamarId) {
  if (!kamarId) return "1234";
  const semua = muatSemuaPinTersimpan();
  const tersimpan = semua[kamarId];
  return typeof tersimpan === "string" && tersimpan.length >= 4 ? tersimpan : "1234";
}

if (inputNamaPenghuni) {
  inputNamaPenghuni.value = ambilNamaPenghuni();
}

// --- 1. Tema Gelap & Terang ---
const svgBulan = `
  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
`;

const svgMatahari = `
  <circle cx="12" cy="12" r="4" />
  <path d="M12 2v2" />
  <path d="M12 20v2" />
  <path d="m4.93 4.93 1.41 1.41" />
  <path d="m17.66 17.66 1.41 1.41" />
  <path d="M2 12h2" />
  <path d="M20 12h2" />
  <path d="m6.34 17.66-1.41 1.41" />
  <path d="m19.07 4.93-1.41 1.41" />
`;

function setIconMata(el, terbuka) {
  if (!el) return;
  el.innerHTML = terbuka
    ? `
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    `
    : `
      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
      <line x1="2" y1="2" x2="22" y2="22" />
    `;
}

function terapkanTema(mode) {
  const isDark = mode === "dark";
  document.body.classList.toggle("dark-mode", isDark);
  if (labelTema) labelTema.textContent = isDark ? "Gelap" : "Terang";
  if (iconTema) iconTema.innerHTML = isDark ? svgBulan : svgMatahari;
  localStorage.setItem("smartbox_tema", mode);
}

btnTema.addEventListener("click", () => {
  const sedangDark = document.body.classList.contains("dark-mode");
  terapkanTema(sedangDark ? "light" : "dark");
});

terapkanTema(localStorage.getItem("smartbox_tema") || "dark");

// --- 2. Notifikasi Paket Datang ---
function tampilkanNotifPaketDatang() {
  if (!notifPaketBanner) return;
  notifPaketJudul.textContent = `Paket Datang — ${kamarAktifLabel || "Smart Box"}`;
  notifPaketPesan.textContent = `Kurir baru saja memasukkan paket untuk ${namaPenghuniAktif || "penghuni"}.`;
  notifPaketBanner.classList.remove("hidden");

  if (timerNotif) clearTimeout(timerNotif);
  timerNotif = setTimeout(() => {
    notifPaketBanner.classList.add("hidden");
  }, 6000);

  if ("Notification" in window && Notification.permission === "granted") {
    new Notification(notifPaketJudul.textContent, { body: notifPaketPesan.textContent });
  }
}

btnTutupNotif.addEventListener("click", () => {
  notifPaketBanner.classList.add("hidden");
});

// --- 3. Log Aktivitas ---
function tambahLog(pesan) {
  if (!logList) return;
  const now = new Date();
  const jam = String(now.getHours()).padStart(2, "0");
  const menit = String(now.getMinutes()).padStart(2, "0");
  const detik = String(now.getSeconds()).padStart(2, "0");
  const waktu = `${jam}.${menit}.${detik}`;

  const item = document.createElement("div");
  item.className = "log-item";
  item.innerHTML = `
    <span class="log-time">${waktu}</span>
    <span class="log-msg">${pesan}</span>
  `;
  logList.prepend(item);
}

function resetLog() {
  if (logList) logList.innerHTML = "";
}

// --- 4. Masuk Kamar ---
function tampilkanErrorLogin(teks) {
  pesanErrorLogin.textContent = teks;
  pesanErrorLogin.classList.remove("hidden");
}

function sembunyikanErrorLogin() {
  pesanErrorLogin.textContent = "";
  pesanErrorLogin.classList.add("hidden");
}

function bersihkanListenerFirebase() {
  if (typeof unsubPaket === "function") {
    unsubPaket();
    unsubPaket = null;
  }
  if (typeof unsubPin === "function") {
    unsubPin();
    unsubPin = null;
  }
}

function resetTimerPintu() {
  if (timerPintu) {
    clearInterval(timerPintu);
    timerPintu = null;
  }
  doorProgressBar.style.width = "0%";
  statusPintuBadge.className = "status-badge badge-terkunci";
  statusPintuText.textContent = "Terkunci";
  btnBukaText.textContent = "Buka Kunci Box (10s)";
  btnBukaPintu.disabled = false;
}

selectKamar.addEventListener("change", () => {
  sembunyikanErrorLogin();
  inputPasswordBox.value = "";
});

btnTogglePass.addEventListener("click", () => {
  passwordTerlihat = !passwordTerlihat;
  inputPasswordBox.type = passwordTerlihat ? "text" : "password";
  setIconMata(iconMataPass, passwordTerlihat);
});

formLogin.addEventListener("submit", (e) => {
  e.preventDefault();
  sembunyikanErrorLogin();

  const nama = inputNamaPenghuni.value.trim();
  const kamarId = selectKamar.value;
  const passwordInput = inputPasswordBox.value;

  if (!nama) {
    tampilkanErrorLogin("Masukkan nama penghuni terlebih dahulu.");
    return;
  }

  if (!kamarId || !AKUN_KAMAR[kamarId]) {
    tampilkanErrorLogin("Pilih nomor kamar terlebih dahulu.");
    return;
  }

  const akun = AKUN_KAMAR[kamarId];
  if (passwordInput !== akun.password) {
    tampilkanErrorLogin(`Password Smart Box untuk ${akun.label} salah. Kamar lain tidak bisa dibuka.`);
    return;
  }

  simpanNamaPenghuni(nama);

  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission().catch(() => {});
  }

  bersihkanListenerFirebase();
  resetTimerPintu();

  namaPenghuniAktif = nama;
  kamarAktifId = kamarId;
  kamarAktifLabel = akun.label;

  judulUtama.textContent = `Smart Box - ${kamarAktifLabel}`;
  subjudulUtama.textContent = `Status & Kontrol Akses · ${namaPenghuniAktif}`;

  halamanLogin.classList.add("hidden");
  halamanKontrol.classList.remove("hidden");

  inputPasswordBox.value = "";
  passwordTerlihat = false;
  inputPasswordBox.type = "password";
  setIconMata(iconMataPass, false);

  resetLog();
  adaPaket = false;
  renderStatusPaket(false);
  pinAktif = ambilPinKamar(kamarId);
  pinTerlihat = false;
  setIconMata(iconMata, false);
  renderPinAktif();
  tambahLog("Sistem siap digunakan.");

  if (db) {
    let pertamaKali = true;
    unsubPaket = onValue(ref(db, `${kamarAktifId}/ada_paket`), (snapshot) => {
      const statusDb = Boolean(snapshot.val());
      const sebelumnyaKosong = !adaPaket;
      renderStatusPaket(statusDb);

      if (!pertamaKali) {
        if (statusDb && sebelumnyaKosong) {
          tampilkanNotifPaketDatang();
          tambahLog("Kurir memasukkan paket baru.");
        } else if (!statusDb) {
          tambahLog("Paket telah diambil oleh penghuni.");
        }
      }
      pertamaKali = false;
    });

    unsubPin = onValue(ref(db, `${kamarAktifId}/pin`), (snapshot) => {
      const pinDb = snapshot.val();
      if (pinDb) {
        pinAktif = String(pinDb);
        simpanPinKamar(kamarAktifId, pinAktif);
        renderPinAktif();
      }
    });
  }
});

// --- 5. Status Paket + Notifikasi ---
function renderStatusPaket(ada) {
  adaPaket = Boolean(ada);
  if (adaPaket) {
    statusPaketBadge.className = "status-badge badge-ada";
    statusPaketText.textContent = "Ada Paket Masuk";
    statusPaketDesc.textContent = "Paket terdeteksi di dalam kotak";
  } else {
    statusPaketBadge.className = "status-badge badge-kosong";
    statusPaketText.textContent = "Kotak Kosong";
    statusPaketDesc.textContent = "Belum ada paket yang dimasukkan";
  }
}

btnSimulasiPaket.addEventListener("click", () => {
  if (!kamarAktifId) return;
  const statusBaru = !adaPaket;
  renderStatusPaket(statusBaru);

  if (db) {
    set(ref(db, `${kamarAktifId}/ada_paket`), statusBaru);
  } else if (statusBaru) {
    tampilkanNotifPaketDatang();
    tambahLog("Kurir memasukkan paket baru.");
  } else {
    tambahLog("Paket telah diambil oleh penghuni.");
  }
});

// --- 6. Buka Kunci Box 10 Detik ---
btnBukaPintu.addEventListener("click", () => {
  if (!kamarAktifId || timerPintu) return;

  const totalMs = 10000;
  const mulai = Date.now();

  btnBukaPintu.disabled = true;
  statusPintuBadge.className = "status-badge badge-terbuka";
  statusPintuText.textContent = "Terbuka (10s)";
  btnBukaText.textContent = "Kunci Terbuka (10s)...";
  doorProgressBar.style.width = "100%";
  tambahLog("Perintah buka kunci box (10 detik) dikirim.");

  if (db) {
    set(ref(db, `${kamarAktifId}/buka_pintu`), true);
  }

  timerPintu = setInterval(() => {
    const berlalu = Date.now() - mulai;
    const sisaMs = Math.max(0, totalMs - berlalu);
    const sisaDetik = Math.ceil(sisaMs / 1000);
    const persen = (sisaMs / totalMs) * 100;

    doorProgressBar.style.width = `${persen}%`;

    if (sisaMs > 0) {
      statusPintuText.textContent = `Terbuka (${sisaDetik}s)`;
      btnBukaText.textContent = `Kunci Terbuka (10s) · ${sisaDetik}s`;
    } else {
      clearInterval(timerPintu);
      timerPintu = null;

      doorProgressBar.style.width = "0%";
      statusPintuBadge.className = "status-badge badge-terkunci";
      statusPintuText.textContent = "Terkunci";
      btnBukaText.textContent = "Buka Kunci Box (10s)";
      btnBukaPintu.disabled = false;
      tambahLog("Kunci box kembali terkunci otomatis setelah 10 detik.");

      if (db) {
        set(ref(db, `${kamarAktifId}/buka_pintu`), false);
      }
    }
  }, 100);
});

// --- 7. Pengaturan PIN ---
function renderPinAktif() {
  if (pinTerlihat) {
    pinMaskDisplay.textContent = pinAktif;
    pinMaskDisplay.style.letterSpacing = "2px";
  } else {
    pinMaskDisplay.textContent = "• ".repeat(pinAktif.length).trim();
    pinMaskDisplay.style.letterSpacing = "1px";
  }
}

btnTogglePin.addEventListener("click", () => {
  pinTerlihat = !pinTerlihat;
  renderPinAktif();
  setIconMata(iconMata, pinTerlihat);
});

inputPinBaru.addEventListener("input", function () {
  this.value = this.value.replace(/[^0-9]/g, "");
});

btnSimpanPin.addEventListener("click", () => {
  if (!kamarAktifId) return;
  const pinBaru = inputPinBaru.value.trim();
  if (pinBaru.length < 4 || pinBaru.length > 8) {
    alert("Masukkan 4–8 angka numerik baru.");
    return;
  }

  pinAktif = pinBaru;
  simpanPinKamar(kamarAktifId, pinBaru);
  renderPinAktif();
  inputPinBaru.value = "";

  if (db) {
    set(ref(db, `${kamarAktifId}/pin`), pinBaru);
  }

  tambahLog(`PIN kamar diperbarui (${pinBaru.length} digit).`);
});