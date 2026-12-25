---
name: review-rust-tauri
description: Activate this skill when reviewing, auditing, or inspecting Rust & Tauri (v1/v2) desktop/mobile backend code, IPC commands, filesystem jails, atomic I/O, concurrency (Tokio), and native security configurations.
---

# 🦀 Skill: Code Review Rust & Tauri (Desktop / Hybrid Backend)

## 0. Protokol Review (Wajib)
1. **Scope:** Review hanya diff (`git diff <base>...HEAD`) atau file di `src-tauri/` / crate Rust yang disebut user. Jika tidak jelas, tanyakan.
2. **Tooling dulu:** Jalankan perintah di `CONTEXT.md` (default: `cargo check`, `cargo clippy --all-targets -- -D warnings`, `cargo test`).
3. **Bukti:** Setiap temuan wajib menyertakan `file:line`.

---

## 1. Rubrik Pemeriksaan

### A. Error Handling & Panics (Zero Unwrap di Jalur Runtime)
- [ ] Dilarang `.unwrap()` atau `.expect()` pada input IPC, I/O disk, jaringan, atau parsing JSON di luar test. Gunakan `?` dengan tipe error terstruktur (`Result<T, AppError>` / `serde::Serialize`).
- [ ] Error yang dikembalikan `#[tauri::command]` ke frontend wajib mengikuti amplop baku AGENTS.md §4.5 (`code`, `error_code` UPPER_SNAKE, `message` aman tanpa membocorkan path absolut OS internal bila tidak perlu).
- [ ] `panic!` hanya untuk bug invarian fatal yang tidak mungkin dipulihkan; gunakan `std::ops::Drop` / RAII untuk pembersihan resource.

### B. Keamanan IPC, Filesystem Jail & Tauri Capabilities
- [ ] **Filesystem Jail (Anti-Path Traversal):** Setiap operasi baca/tulis file yang menerima path dari frontend wajib memvalidasi batas direktori (`canonicalize()` pada base dir dan target/parent, tolak `..` atau symlink yang keluar dari base dir).
- [ ] **Atomic File I/O:** Penulisan data penting (dokumen/state lokal) wajib menulis ke file sementara (`.tmp`), `sync_all()`, lalu `std::fs::rename()` agar tahan crash/power-loss.
- [ ] **Tauri Capabilities & CSP (`tauri.conf.json`):** Batasi `capabilities`/`permissions` sesuai *least privilege*; aktifkan CSP ketat; jangan buka akses shell/fs global ke webview.

### C. Async, Tokio & Concurrency
- [ ] Operasi I/O sinkron berat, kompresi (`zip`), atau hashing file besar di dalam async `#[tauri::command]` wajib dijalankan di `tokio::task::spawn_blocking` agar tidak memblokir runtime executor.
- [ ] Hindari `std::sync::Mutex` yang ditahan melintasi `.await`; gunakan `tokio::sync::Mutex` atau lepaskan guard sebelum `.await`.
- [ ] Urutan lock deterministik bila ada lebih dari satu mutex/state untuk mencegah deadlock.

### D. Type Safety, Serde & Memory
- [ ] Gunakan `#[serde(deny_unknown_fields)]` atau validasi eksplisit pada payload IPC sensitif; batasi ukuran input sebelum alokasi memori besar.
- [ ] Hindari `.clone()` berlebih pada buffer besar (`Vec<u8>`, `String` dokumen); gunakan slice `&[u8]` / `&str` atau `Arc` bila dibagi lintas thread.
- [ ] Dilarang blok `unsafe` kecuali ada alasan FFI/performa yang terdokumentasi dengan komentar `// SAFETY:` dan Waiver (§4.12).

### D2. Rantai Pasok & Rilis
- [ ] `Cargo.lock` di-commit; `cargo audit` atau `cargo deny` (advisori, lisensi, sumber) jalan di CI.
- [ ] Satu window hanya masuk capability yang perlu: window yang masuk beberapa capability mendapat **gabungan** semua izinnya.
- [ ] Updater memverifikasi tanda tangan; kunci privat hanya di CI secret; installer ditandatangani per OS.
- [ ] Aritmetika dari input memakai `checked_*`/`saturating_*` (build release tidak panic saat overflow, nilainya berputar).

### E. Testing
- [ ] Unit test Rust (`#[cfg(test)]`) menggunakan direktori sementara (`tempfile::tempdir()`) yang deterministik dan terisolasi.
- [ ] Skenario wajib diuji: percobaan *path traversal* (`../`), korupsi JSON/input invalid, dan ketahanan *atomic write*.

---

## 2. Format Laporan
```
Status: APPROVED | REQUEST CHANGES | BLOCKED
Tooling: <hasil cargo clippy / cargo test>
Ringkasan: BLOCKER x · MAJOR x · MINOR x · NIT x

[SEVERITY] src-tauri/src/file.rs:LINE — Masalah
  Alasan: dampak keamanan / stabilitas / performa
  Perbaikan: potongan kode Rust
```
Severity: **BLOCKER** (path traversal, RCE/IPC bypass, korupsi data non-atomik, panic dari input user) · **MAJOR** (blocking di async executor, unwrap pada I/O, missing validation) · **MINOR** (clone berlebih, typing) · **NIT** (gaya/clippy).
