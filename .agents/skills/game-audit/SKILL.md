---
name: game-audit
description: Activate this skill to synthesize all findings from game-story-keeper, game-review, and game-tester, perform quantitative ecosystem gameplay balancing (economy faucet-sink, XP/leveling curve, combat TTK, power budget, and anti-boring pacing metrics), and execute approved fixes across game data, lore, and code.
---

# ⚖️ Skill 5/5: Game SDLC — Master Ecosystem Balance Audit & Guided Remediation

Tahap eksekusi dan penyeimbangan akhir yang menggabungkan seluruh laporan [`game-story-keeper`](../game-story-keeper/SKILL.md), [`game-review`](../game-review/SKILL.md), dan [`game-tester`](../game-tester/SKILL.md), menghitung keseimbangan mekanikal gameplay secara matematis, lalu menerapkan perbaikan secara terukur agar game berjalan normal, bebas bug, seimbang, dan tidak membosankan.

---

## 0. Protokol Mutlak: Thinking First, Zero Speculation & Approval Gate Sebelum Mutasi
1. **Dilarang Auto-Fix Buta Tanpa Konfirmasi Keputusan Kreatif/Balance:**
   - Mengubah angka ekonomi, kurva leveling, stat senjata, atau alur cerita berdampak langsung pada visi kreatif pengguna.
   - **Wajib Tanya & Konfirmasi Dulu:** Jika ada ambiguitas arah desain atau perubahan angka/alur besar, sajikan **Analisis Masalah + Tabel Simulasi Sebelum vs Sesudah + Daftar `Changes Needed`**, lalu **minta persetujuan pengguna terlebih dahulu** sebelum memodifikasi file kanon atau kode.
   - *Pengecualian (Boleh Langsung Diperbaiki Setelah Deklarasi `Changes Needed`):* Bug teknis murni yang sudah jelas kontraknya (mis. *off-by-one error*, *division by zero*, *typo ID* kanonik, atau *null check*) selama tetap dalam scope (*Don't Touch Anything Outside Scope*).
2. **Gunakan Kalkulator Deterministik (`balance_check.py`), Jangan Mengira-ngira di Kepala:**
   - Untuk memvalidasi tabel resep crafting, rasio ekonomi *Faucet-Sink*, kurva *Time-to-Level (TTL)*, dan *Time-to-Kill (TTK)*, jalankan skrip bawaan:
     ```bash
     python3 -B <path-ke-skill>/scripts/balance_check.py --input <path-data.json>
     ```
     (Uji mandiri skrip: `python3 -B <path-ke-skill>/scripts/balance_check.py --self-test`).

---

## 1. Lima Pilar Audit Ekosistem Mekanikal Gameplay (Standar Kuantitatif)
> Semua ambang di bawah adalah **heuristik awal**, bukan standar industri baku. Sesuaikan dengan genre dan referensi yang disetujui, lalu validasi dengan data playtest (median dan persentil, bukan rata-rata saja). Hasil `balance_check.py` membuktikan konsistensi angka, bukan bahwa game-nya seru.

### Pilar 1: Economy Ecosystem Balance (*Machinations Faucet-Sink & Anti-Arbitrage*)
- **Crafting & Trade Integrity:** `0` resep atau rute dagang NPC yang melanggar aturan anti-arbitrase (`sell_price <= min_buy_ingredient_cost`, kecuali dibatasi *non-purchasable drop/cooldown*).
- **Rasio Faucet vs Sink per Fase Permainan:**
  - **Early Game (Fase Belajar):** $\text{Sink} / \text{Faucet} \in [0.40, 0.75]$ (pemain bisa menabung modal awal).
  - **Mid-to-Endgame (Fase Stabil):** $\text{Sink} / \text{Faucet} \in [0.75, 0.95]$, *endgame* sampai $0.98$ (sama dengan batas di `balance_check.py`; mencegah hiper-inflasi uang lewat biaya *repair*, *consumable*, pajak transaksi, *upgrade sink*).
  - Jika rasio di bawah batas bawah fasenya → peringatan **`[INFLATION RISK]`**; jika $> 1.00$ berkepanjangan → peringatan **`[STARVATION / GRIND WALL]`**.
- **Zero-Resource Safety Net:** Pastikan pemain bangkrut (`0 Gold`) tetap punya jalan keluar tanpa *softlock*.

### Pilar 2: Leveling & Combat Balance (*XP Curve, TTL, TTK & Power Budget*)
- **Smooth XP & Time-to-Level (TTL) Curve:** Tidak ada lonjakan dinding *grinding* mendadak antar-level berurutan (kenaikan durasi naik level per tier idealnya tumbuh bertahap $\le 15\text{–}35\%$ dari level sebelumnya, kecuali batas *level cap/milestone*).
- **Target Time-to-Kill (TTK) & Effective HP (EHP):**
  - Musuh biasa (*Trash/Common Mob*): $3\text{–}10$ detik (atau $2\text{–}4$ giliran pada *turn-based*).
  - Musuh *Elite / Mini-Boss*: $15\text{–}45$ detik ($5\text{–}10$ giliran).
  - *Boss*: $90\text{–}240$ detik ($12\text{–}25$ giliran) dengan minimal 2 perubahan pola/fase.
  - Pastikan pula **Player Survivability (TTK Musuh terhadap Pemain)** tidak memicu *unfair instant one-shot* dari serangan tanpa *telegraph* jelas.
- **Power Budget & Anti-Dominant Strategy:** Bandingkan efisiensi tiap senjata/skill pada tier yang sama ($\text{Utility Score} = \frac{\text{Effective DPS} \times \text{Range/Safety Factor}}{\text{Resource/Cooldown Cost}}$). Jika satu item melampaui rata-rata tier $> 35\%$ tanpa kelemahan pengimbang, tandai sebagai **`[DEGENERATE META / OVERPOWERED]`**; jika $> 35\%$ di bawah rata-rata tanpa fungsi niche, tandai **`[DEAD ITEM / UNDERPOWERED]`**.

### Pilar 3: Anti-Boring & Pacing Metrics (*Flow Channel & Loop Variety*)
Ubah evaluasi *"apakah gameplay membosankan?"* menjadi 4 tolok ukur objektif:
1. **Meaningful Decision Cadence:** Pemain mengambil keputusan taktis/alokasi sumber daya/pilihan naratif bermakna setiap $30\text{–}90$ detik aktif (bukan menekan 1 tombol identik tanpa berpikir).
2. **Grind-to-Reward Ceiling:** Satu objektif wajib tidak boleh memaksa pengulangan identik terhadap musuh/aksi yang sama $> 12\text{–}15$ kali berturut-turut sebelum memberi progresi bermakna (cerita, mekanik, atau *upgrade*).
3. **Tension-Release Wave (Pacing):** Setelah segmen intensitas tinggi (*Boss / Dungeon / Krisis Politik*), harus tersedia ruang *cooldown* (*Town / Crafting / Upgrading / Story Sequel*) agar pemain merasakan kontras dan hasil jerih payahnya.
4. **Onboarding Cognitive Load:** Tidak memperkenalkan $> 2$ mekanik inti baru secara bersamaan dalam satu jendela 5 menit pertama.

### Pilar 4: Narrative & Causal Closure (Dari `game-story-keeper` & `game-review`)
- Seluruh kontradiksi timeline, kalimat non-SPOK yang ambigu, NPC *schrodinger*, dan *quest state deadlock* harus berstatus **RESOLVED**.

### Pilar 5: Technical Stability & Reusability Closure (Dari `game-tester`)
- Seluruh bug `BLOCKER/EXPLOIT` dan `MAJOR`, kebocoran *save/load*, serta ekstraksi modul *reusable* prioritas telah diperbaiki dan diverifikasi lewat *automated test*.

---

## 2. Alur Eksekusi Perbaikan Terpandu (4 Langkah Wajib)
1. **Langkah 1 — Master Synthesis & Quantitative Diagnosis:** Gabungkan temuan dari Story Keeper, Review, dan Tester + jalankan `balance_check.py` pada data angka game.
2. **Langkah 2 — Decision & `Changes Needed` Gate:**
   - Tampilkan daftar **`Changes Needed`** (file target, bagian yang diubah, angka lama → angka baru, dan alasan matematis/kausalnya).
   - Ajukan pertanyaan klarifikasi bila masih ada pilihan arah *balancing*/cerita yang membutuhkan persetujuan pengguna.
3. **Langkah 3 — Minimal & Modular Remediation:** Terapkan perbaikan hanya pada file/modul yang masuk daftar `Changes Needed` (jaga *Data-Driven separation* dan *Reusable Components*).
4. **Langkah 4 — Empirical Re-Verification:** Jalankan ulang test suite engine + `balance_check.py` hingga terbukti **`0 BLOCKER, 0 EXPLOIT, 0 ARBITRAGE, PASS`**, lalu catat ringkasannya ke `BALANCE_AUDIT_CHANGELOG.md`.

---

## 3. Format Laporan Akhir (`BALANCE_AUDIT_CHANGELOG.md`)
```markdown
Status Ekosistem Game: BALANCED & VERIFIED | REQUIRES USER DECISION | BLOCKED
Verifikasi Tooling: <hasil test runner engine + balance_check.py>

### 1. Ringkasan Metrik Keseimbangan Ekosistem
- **Economy (Faucet-Sink & Arbitrage):** <rasio per fase & status 0 arbitrage>
- **Progression & Combat (TTL, TTK & Power Budget):** <rentang TTL/TTK & outlier item>
- **Pacing & Anti-Boring Score:** <Decision Cadence, Grind Ceiling, Tension-Release>
- **Narrative & Code Health:** <0 plot hole, 0 SPOK ambiguity, X bugs fixed, Y modules refactored>

### 2. Changes Applied / Proposed (`Changes Needed`)
- `path/file` — <perubahan spesifik: sebelum -> sesudah & alasan>

### 3. Open Decisions for Game Director (Jika Ada)
1. ...
```
