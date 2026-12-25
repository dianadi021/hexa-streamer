# 📌 CONTEXT.md — Domain State & Verification Contract (`hexa-streamer`)

> **Aturan Mutlak:** Dokumen ini adalah *Single Source of Truth* spesifik proyek `hexa-streamer` (`streamer-multichannel` & `streamer-multichannel-v2`). Disusun pada fase Planning (`sdlc-planning`) dan menjadi referensi *immutable* selama fase Delivery (`sdlc-delivery`).

---

## 1. Stack & Verification Commands
Perintah otomatis yang wajib dijalankan di working directory `/home/wannacry021/Public/Project/Skuad/hexa-streamer`:

- **Stack Utama:** Node.js + Axios + Dotenv + FFmpeg child process orchestrator + PM2 (`ecosystem.config.js`) + Docker Compose
- **Typecheck / Static Analysis:**
  - `node --check streamer-multichannel/src/index-multi.js`
  - `node --check streamer-multichannel/monitor.js`
  - `node --check streamer-multichannel-v2/src/index-multi.js`
  - `node --check streamer-multichannel-v2/monitor.js`
- **Linter / Formatter Check:** `node --check streamer-multichannel/get-youtube-token.js`
- **Backend Automated Test:** Verifikasi sintaks & dry-run konfigurasi proses worker [ASUMSI: belum ada test runner unit terpisah di `package.json`]
- **Client / UI Automated Test:** N/A (Background streaming service / daemon)
- **UI Design System / Base Components Path:** N/A

---

## 2. Isolasi Data & Otorisasi (Multi-Tenancy / Ownership)
- **Kunci Isolasi Utama:** Kredensial OAuth2 YouTube / RTMP stream key per channel yang dimuat dari environment variable (`.env`).
- **Aturan Keamanan Secret:** Stream key, OAuth client secret, dan refresh token dilarang keras ditulis ke log stdout/PM2 atau di-commit ke git (§4.3).

---

## 3. Domain Entities & Boundaries
| Modul / Komponen | File Kunci | Strategi Konkurensi / Lifecycle | Keterangan |
|---|---|---|---|
| Multi-Channel Stream Orchestrator | `streamer-multichannel*/src/index-multi.js` | Isolasi proses child FFmpeg per channel + graceful shutdown (`SIGTERM`/`SIGINT`) | Worker utama streaming paralel |
| Process & Resource Monitor | `streamer-multichannel*/monitor.js` | Polling non-blocking & auto-recovery via PM2 | Pemantau kesehatan stream |
| YouTube OAuth Token Helper | `streamer-multichannel*/get-youtube-token.js` | CLI one-shot token exchange | Utilitas otorisasi token API YouTube |

---

## 4. Critical Business Invariants
1. **Zero Zombie Process:** Setiap child process (FFmpeg/worker) yang di-spawn wajib dibersihkan saat proses utama menerima sinyal `SIGINT`/`SIGTERM` agar tidak meninggalkan orphan process yang menghabiskan CPU/bandwidth.
2. **Anti-Command Injection:** Argumen yang diteruskan ke process spawn wajib berupa array argumen terpisah (`spawn(cmd, args)`), dilarang konkatenasi shell string mentah dari input eksternal.
3. **Resiliensi & Backoff:** Saat stream ke endpoint RTMP/API gagal, retry wajib menggunakan *exponential backoff* dan batas maksimum percobaan agar tidak memicu *tight loop* atau pemblokiran API.

---

## 5. State Machine Transitions (FSM)
- **Siklus Hidup Channel Stream:** `IDLE` → `STARTING` (validasi konfigurasi & spawn FFmpeg) → `STREAMING` → `RECONNECTING` (jika koneksi drop, dengan backoff) → `STOPPED` (graceful shutdown).

---

## 6. API Contract & Pengecualian
- **Amplop:** Layanan ini adalah background worker/daemon; bila mengekspos endpoint HTTP health/status lokal, wajib mengikuti amplop AGENTS.md §4.5.
- **Pengecualian amplop:** Output log proses PM2/Docker stdout.

## 7. Waiver Aktif
| ID | Aturan yang dilanggar | Alasan | Risiko & Mitigasi | Disetujui | Lokasi (`WAIVER:`) |
|---|---|---|---|---|---|
| `-` | Tidak ada waiver aktif | `-` | `-` | `-` | `-` |
