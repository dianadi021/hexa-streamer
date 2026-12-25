---
name: game-review
description: Activate this skill when reviewing video game design documents, quest state machines, crafting/gear recipes, economy logic, 3D/2D spatial & combat mechanics, or game source code (Godot GDScript/C#, Unity C#, TypeScript, Rust). Detects missed cause-and-effect, story/quest ambiguity, nonsensical crafting/business logic, and spec-to-code drift.
---

# 🧐 Skill 3/5: Game SDLC — Causal Design, Business Logic & Code Reviewer

Panduan operasional untuk mengaudit seluruh rancangan sistem, quest, resep crafting/gear, serta implementasi kode guna menemukan *miss-logic*, celah sebab-akibat, ketidaksinkronan desain-ke-kode, dan pelanggaran arsitektur sebelum tahap pengujian destruktif.

---

## 0. Protokol Mutlak: Thinking First, Zero Speculation & Evidence-Based Review
1. **Dilarang Mengubah Kode/Desain Saat Review:** Tahap ini murni **diagnosis kritis & pembuktian celah**. Setiap temuan wajib menunjuk bukti nyata (`dokumen:bagian` atau `path/file:line` beserta perhitungan angkanya).
2. **Zero Speculation (Tanya Dulu atas Kontrak yang Kosong):**
   - Jika rumus *damage*, aturan *drop rate*, harga bahan crafting, atau nasib cabang quest belum terdefinisi di dokumen maupun kode, **jangan mengarang standar sendiri sebagai kebenaran mutlak**.
   - Tandai sebagai `[MISSING SPEC / AMBIGUOUS]` dan ajukan **Pertanyaan Klarifikasi** ke pengguna beserta rekomendasi opsi perbaikannya.

---

## 1. Empat Dimensi Review Kritis (Wajib Diperiksa)

### D1. Audit Sebab-Akibat, Cerita & Quest State Machine
- **Anti-Softlock & Sequence Breaking:**
  - Apa yang terjadi jika pemain mengambil/menghancurkan/menjual *quest item* sebelum bertemu NPC pemberi quest?
  - Apa yang terjadi jika pemain menyelesaikan langkah ke-3 sebelum langkah ke-2, atau jika NPC kunci terbunuh/bermusuhan karena sistem reputasi?
- **Audit Zero-Ambiguity Dialog & Objektif:** Apakah masih ada deskripsi quest yang tidak memenuhi SPOK dari [`game-story-keeper`](../game-story-keeper/SKILL.md) sehingga pemain bingung harus ke mana atau melakukan apa?
- **World Reactivity Miss:** Apakah kemenangan besar di quest benar-benar mengubah dialog NPC, harga toko, atau keamanan wilayah sesuai janji naratifnya, atau dunia tetap statis (*ludonarrative dissonance*)?

### D2. Audit Logika Bisnis Game: Crafting, Gear, Ekonomi & Recovery
- **Hukum Termodinamika Crafting (Anti-Infinite-Money Arbitrage):**
  - Verifikasi bahwa untuk setiap resep: `Harga Jual Item Hasil Craft ke NPC <= Total Harga Beli Bahan Termurah dari NPC` (kecuali dibatasi *cooldown/resource* langka yang tidak bisa dibeli bebas). Jika harga jual > modal beli toko, tandai **`[BLOCKER: CRAFTING ARBITRAGE]`**.
- **Sense-Check Material, Geografi & Lore:**
  - Apakah komponen crafting masuk akal secara fungsional dan geografis? (Misal: merakit baju zirah pelat baja hanya dari "2 kayu + 1 kain", atau resep di desa gurun meminta bahan ikan kutub tanpa jalur impor = **`[MAJOR: NONSENSICAL CRAFTING]`**).
- **Gear Progression & Obsolescence Check:**
  - Apakah stat gear baru membuat seluruh mekanik/gear sebelumnya tidak berguna 100%, atau memiliki *trade-off* yang sehat (berat, kecepatan, resistensi elemen, biaya *repair*)?
- **Zero-Resource Recovery Path (Anti-Bankruptcy Deadlock):**
  - Jika pemain berada di titik `0 Gold`, senjata rusak (`0 Durability`), dan `0 Consumable`, apakah masih ada cara legal dan masuk akal untuk bangkit tanpa harus menghapus *save file*?

### D3. Audit Mekanikal Spatial (2D/3D), Combat & UX Telegraphing
- **Combat Math Sanity:** Cek rumus *damage*, *defense*, *cooldown*, dan *crit/evasion*. Apakah *Defense* tinggi bisa membuat `damage <= 0` atau malah menyembuhkan target (angka negatif)? Apakah `Cooldown Reduction 100%` memicu *infinite cast per frame*?
- **3D/2D Spatial & Telegraphing Check:**
  - Apakah serangan berbahaya musuh memiliki fase **Telegraphing** (animasi/suara peringatan, *wind-up frames*) yang adil sesuai waktu reaksi manusia ($\ge 250\text{–}400\text{ms}$), serta apakah ukuran *hitbox* selaras dengan visual, *navmesh* NPC tidak buntu, dan kamera tidak tertutup objek (*camera occlusion*)?

- **Aksesibilitas (Game Accessibility Guidelines / Xbox Accessibility Guidelines):** kontrol bisa diubah, teks terbaca di jarak main sebenarnya, info penting tidak hanya lewat warna atau suara, subtitle, volume terpisah, tanpa kedipan berulang, dan guncangan kamera bisa dimatikan.

### D4. Audit Arsitektur Kode Game (*Logic Code & Spec-to-Code Drift*)
- **Spec-to-Code Parity:** Apakah rumus, ID (`Canonical ID`), dan *state flag* di kode sama persis dengan dokumen `WORLD_SYSTEM_SPEC.md` & `LORE_QUEST_GRAPH.md`?
- **Data-Driven Separation:** Stat item, resep crafting, pohon dialog, dan kurva XP **wajib berada di layer Data** (JSON / YAML / Godot `.tres` Resource / Unity `ScriptableObject` / DB), **bukan di-*hardcode*** sebagai *magic number* di dalam `if/else` skrip kombat/UI.
- **Frame-Rate Independence & Performance:** Pergerakan/fisika wajib dikalikan `delta` time; dilarang melakukan pencarian node mahal (`get_node` / `FindObjectOfType`), alokasi objek berlebih tanpa *pooling*, atau I/O disk di dalam loop per-frame (`_process` / `Update`).

---

## 2. Format Laporan (`QA_REVIEW_REPORT.md` — Bagian Review)
```markdown
Status Review: PASS | NEEDS CLARIFICATION | NON-COMPLIANT (Ada BLOCKER/MAJOR)
Cakupan: D1 Quest/Causal ✓ · D2 Crafting/Economy ✓ · D3 Spatial/Combat ✓ · D4 Code Architecture ✓
Ringkasan: BLOCKER x · MAJOR x · MINOR x · AMBIGUOUS (Butuh Keputusan User) x

### A. Temuan Miss-Logic & Arsitektur
[SEVERITY] <lokasi file:line atau ID Quest/Item> — <Judul Temuan>
  Bukti & Dampak: <penjelasan rantai sebab-akibat / hitungan angka yang gagal>
  Saran Perbaikan: <opsi solusi konkret>

### B. Pertanyaan Klarifikasi Wajib (Zero-Speculation Gate)
1. <Pertanyaan atas ambiguitas desain/bisnis + opsi rekomendasi>
```
Setelah laporan selesai, serahkan ke [`game-tester`](../game-tester/SKILL.md) untuk perburuan bug negatif, atau tunggu jawaban pengguna bila ada poin pada Bagian B.
