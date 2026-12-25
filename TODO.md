# 📋 TODO.md — Action Plan & SDLC Backlog (`hexa-streamer`)

<!-- SDLC-AUTO-START -->
## 🤖 Automated SDLC, Trend Audit & TOPSIS Decision Backlog
> **Diperbarui Otomatis dari Root Hub (`/home/wannacry021/Public/Project/Skuad/sdlc-pipeline.py`):** `2026-11-20 06:50:29 UTC`
> **Status Cross-Agent Mutual Audit:** Research→Brainstorm: `PASS` | Brainstorm→Planning (TOPSIS): `PASS` | Planning→Delivery: `PASS`
> **Skill Audit Aktif:** `review-typescript-node, devops-ci-cd, review-security`

### 1. Sinyal Riset Tren Terverifikasi (Lolos Audit Kredibilitas)
- **[HIGH_TRUST]** Graceful Process Tree Termination & Exponential Backoff for 24/7 FFmpeg Workers (*Video Streaming / Node.js Ops Consensus*) — Memastikan sinyal SIGTERM/SIGINT dari PM2/Docker mematikan seluruh proses child FFmpeg dengan bersih.
- **[PRIMARY_SOURCE]** Secret Masking untuk RTMP Stream Key & YouTube OAuth Refresh Token di Log Produksi (*OWASP Logging & DevSecOps*) — Mencegah argumen URL RTMP yang memuat stream key tampil mentah di log monitor/PM2.

### 2. Resolusi Ambiguitas Arsitektur dengan Metode TOPSIS
- **Titik Ambiguitas yang Diaudit:** Konsolidasi duplikasi `streamer-multichannel` vs `streamer-multichannel-v2` serta manajemen child process FFmpeg agar bebas zombie process dan kebocoran token stream.
- **Bobot Kriteria TOPSIS:** `C1 Domain Alignment (0.30, Benefit)` · `C2 Trend Evidence (0.20, Benefit)` · `C3 Security/Anti-IDOR (0.20, Benefit)` · `C4 Complexity (0.15, Cost)` · `C5 Regression Risk (0.15, Cost)`

| Rank | ID Opsi | Kandidat Solusi | Skor (C1, C2, C3, C4, C5) | $D_i^+$ | $D_i^-$ | Skor TOPSIS ($C_i^*$) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **#1** | `OPT-A` | Unifikasi ke Engine v2 + Spawn Array Args + SIGTERM Process-Group Cleanup + Stream Key Masking | `(9.5, 9.2, 9.5, 3.5, 2.0)` | `0.0448` | `0.2190` | **`0.8302`** |
| **#2** | `OPT-B` | Menjalankan v1 dan v2 Secara Paralel dengan Duplikasi Kode Manual | `(4.5, 5.0, 6.0, 3.0, 8.5)` | `0.1838` | `0.0409` | **`0.1821`** |
| **#3** | `OPT-C` | Hard Kill (`kill -9`) via Cron Periodik Setiap Jam Tanpa Health Check | `(3.5, 4.0, 5.0, 2.0, 9.5)` | `0.2190` | `0.0448` | **`0.1698`** |

### 3. Action Items Prioritas (Terpilih: `OPT-A` — $C_i^* = 0.8302$)
- [ ] **[SDLC-AUTO-1] Implementasi Solusi Terpilih (`OPT-A`):** Unifikasi ke Engine v2 + Spawn Array Args + SIGTERM Process-Group Cleanup + Stream Key Masking — Jadikan `streamer-multichannel-v2` sebagai baseline utama, gunakan `spawn('ffmpeg', argsArray)`, pasang handler `SIGTERM`/`SIGINT` untuk kill child tree, dan sensor stream key di log.
  - **Acceptance Criteria (Given/When/Then):** Given container Docker atau PM2 mengirim sinyal SIGTERM saat restart, When worker menerima sinyal, Then seluruh proses FFmpeg berhenti dalam <5 detik tanpa meninggalkan orphan process.
  - **Cek kode 2026-12-25:** sebagian. Ada di v2: `spawn` dengan array argumen, stream key disamarkan di log, handler SIGTERM/SIGINT. Selesai 2026-12-26: semua channel dihentikan bersamaan lewat `src/stop-process.js` (SIGTERM, lalu SIGKILL setelah 3 detik) dengan test `node --test`. Belum: v1 masih ada.
- [x] **[SDLC-AUTO-2] Verifikasi Kontrak & Gate (`hexa-streamer/CONTEXT.md` §1):** Terverifikasi via `node --check streamer-multichannel-v2/src/index-multi.js` (`PASS`) dengan skill `review-typescript-node, devops-ci-cd, review-security`.
<!-- SDLC-AUTO-END -->
