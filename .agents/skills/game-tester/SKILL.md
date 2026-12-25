---
name: game-tester
description: Activate this skill when hunting bugs, writing/running negative tests, finding gameplay exploits, checking save/load & state persistence, or planning code refactoring for consistency and reusability in a video game project.
---

# 🐛 Skill 4/5: Game SDLC — Adversarial Bug Hunter, Negative Tester & Refactor Advisor

Panduan operasional pengujian video game secara agresif (*Red-Team QA*) untuk memburu bug, eksploitasi pemain, kebocoran memori/state, serta menyusun daftar `TODO` perbaikan dan cetak biru *refactoring* agar kode konsisten, modular, dan *reusable*.

---

## 0. Protokol Mutlak: Thinking First, Empirical Testing & Zero Speculation
1. **Deteksi Test Runner Engine:** Periksa `CONTEXT.md` atau manifes proyek:
   - **Godot 4:** `godot --headless` dengan `GdUnit4` / `GUT` atau skrip verifikasi headless.
   - **TypeScript / Web / Desktop Game (Phaser / Three.js / Tauri):** `pnpm test` (`vitest` / `jest` / `playwright`).
   - **C# (.NET / Unity) / Rust (Bevy / Tauri):** `dotnet test` / `cargo test`.
   - **Pure Data / Prototype:** Validasi skema JSON/YAML & simulasi Python deterministik.
2. **Zero Speculation pada Batas Sistem:** Jika batas maksimum (*cap*) seperti `max_stack`, `max_level`, `inventory_slots`, atau perilaku saat *inventory* penuh belum ditentukan, **tanyakan ke pengguna terlebih dahulu** sebelum menulis *assertion* permanen (jangan menebak angka batas sendiri).

---

## 1. Matriks 6 Vektor Negative Testing & Exploit Hunting (Wajib Diuji)

Berpikirlah seperti *speedrunner* dan pemburu *glitch* yang sengaja merusak game:

| # | Vektor Serangan QA | Skenario Uji Negatif (Test Vector) | Kondisi Aman yang Wajib Terbukti |
|---|---|---|---|
| **1** | **Math, Input & Transaction Exploits** | Beli/jual/craft dengan jumlah `0`, `-1`, `NaN`, `Infinity`, atau `INT_MAX`; belanja saat uang kurang `1` sen; *floating-point* berulang pada mata uang/XP. | Input ilegal ditolak di satu gerbang validasi; uang/XP memakai `int`/`bigint` (nol selisih float); saldo & stok tidak pernah negatif atau *overflow*. |
| **2** | **Same-Frame Concurrency & Duplication** | Eksekusi *Use Item* + *Drop/Sell Item* di *frame/tick* yang sama; klaim hadiah quest 2x beruntun (*double-submit*); spam tombol interaksi saat transisi *scene*. | Mutasi inventori & hadiah bersifat **atomik dan idempoten** (*mutex/state lock* per aksi); `0` duplikasi item atau klaim ganda. |
| **3** | **Inventory, Quest & Combat Edge Cases** | Selesaikan quest saat *inventory* penuh; mati bersamaan dengan boss mati (*simultaneous death*); keluar arena/aggro range saat boss sedang *casting* fase 2; *stack* *buff/debuff* tak terbatas. | Hadiah tidak hilang (masuk *overflow/mail/hold state*); *simultaneous death* punya prioritas deterministik; *buff* memiliki aturan *stacking cap* tegas. |
| **4** | **3D/2D Spatial, Physics & Lifecycle** | Kecepatan gerak tinggi menembus dinding tipis (*tunneling*); *pathfinding* NPC ke target yang terhalang pintu terkunci; *pause/unpause* di tengah animasi serangan atau *cutscene*. | *Continuous Collision Detection (CCD)* / batas kecepatan aman; *pathfinding* gagal dengan *graceful fallback* (tidak *freeze* CPU); *timer* menghormati `pause_mode`. |
| **5** | **Save/Load Integrity & Version Migration** | Simpan (*save*) di tengah status *poisoned/combat*, tutup paksa, lalu muat (*load*) ulang; suntikkan file *save* rusak/versi lama atau nilai JSON yang dimodifikasi manual. | Penulisan file *save* bersifat **atomik** (tulis ke `.tmp` lalu `rename` agar tidak korup saat listrik mati); *save* korup/versi lama tertangani aman tanpa *crash*. |
| **6** | **Memory, Signal & Object Pool Leaks** | Muat-ulang (*reload*) *scene* kombat 50x berturut-turut; spawn & hancurkan ratusan proyektil/partikel. | Tidak ada *orphan nodes*, *event listener/signal* ganda yang tertinggal, atau pertumbuhan RAM tak terbatas. |

**Uji non-fungsional (perangkat spesifikasi minimum, build release):** target FPS dan *frame time* 1% terburuk, waktu muat, RAM, suhu/baterai (mobile), sesi panjang ≥ 2 jam, ganti perangkat input, hilang fokus/koneksi, dan bahasa dengan teks panjang. Bug yang ditemukan dicatat dengan versi build, *seed*, file save, dan rekaman agar bisa diulang.

---

## 2. Audit Konsistensi & Reusability Kode (Trigger Refactor Wajib)

Selain mencari bug, `game-tester` wajib memindai arsitektur kode dan mencatat rekomendasi *refactor* jika menemukan salah satu *code smell* game berikut:
1. **Duplicated Formula / Scattered State Checks:** Rumus *damage*, pajak toko, atau pengecekan syarat quest disalin di banyak skrip (misal di UI *tooltip* berbeda dengan di *combat engine*) → **Refactor:** Satukan ke *Pure Stateless Calculator / Domain Service* tunggal agar UI dan Engine membaca sumber kebenaran yang sama.
2. **Tightly Coupled God-Script (Player/GameManager Raksasa):** Satu file `Player` menangani input, fisika, UI bar darah, suara, inventori, sekaligus *save data* → **Refactor:** Pecah menjadi komponen modular *reusable* (`HealthComponent`, `HitboxComponent`, `InventoryService`, `StatsCalculator`, `EventBus`).
3. **Untestable Engine-Locked Logic:** Logika bisnis ekonomi/quest menempel langsung pada node visual/animasi 3D sehingga tidak bisa diuji unit tanpa menyalakan layar render → **Refactor:** Pisahkan *Core Game Logic* murni dari *Presentation/Engine View Layer*.
4. **Inconsistent ID / Naming & Magic Strings:** Memanggil `"sword_1"` di satu file dan `"iron_sword"` di file lain tanpa konstanta/registry terpusat → **Refactor:** Gunakan `Canonical ID Registry` / `Enum` tervalidasi saat *startup*.

---

## 3. Kontrak Output & Handoff (`QA_REVIEW_REPORT.md` — Bagian Tester & TODO)
```markdown
Status QA: PASS | FAIL (Exploit/Bug Ditemukan) | NEEDS REFACTOR
Runner & Hasil Uji: <perintah test & ringkasan X passed / Y failed, atau analisis statis jika belum ada kode>

### A. Daftar Bug & Eksploitasi (Negative Test Findings)
- [BLOCKER-EXPLOIT | MAJOR | MINOR] `path/file:line` (atau Sistem) — <Nama Bug/Exploit>
  - **Reproduksi (Given / When / Then):** ...
  - **Akar Masalah:** ...
  - **Fix Spesifik:** ...

### B. Rencana Refactor Konsistensi & Reusability (Prioritized TODO List)
- [ ] **[P1 - Safety/Atomic]** ...
- [ ] **[P2 - Reusable Component/Service Extraction]** ...
- [ ] **[P3 - Regression Test Coverage]** ...

### C. Pertanyaan Klarifikasi Batas Sistem (Jika Ada Parameter Belum Ditetapkan User)
1. ...
```
Hasil lengkap ini bersama keluaran [`game-story-keeper`](../game-story-keeper/SKILL.md) dan [`game-review`](../game-review/SKILL.md) menjadi input utama bagi [`game-audit`](../game-audit/SKILL.md).
