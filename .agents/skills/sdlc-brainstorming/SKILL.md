---
name: sdlc-brainstorming
description: Activate this skill when exploring new feature ideas, conducting discovery and brainstorming, deconstructing problem spaces using 5W+1H, comparing alternative solutions, or distilling requirements and identifying ambiguity before technical planning.
---

# 💡 Skill: SDLC Discovery & Brainstorming (5W + 1H)

Panduan operasional untuk membedah ide mentah, mengeksplorasi alternatif solusi (*divergent thinking*), mendeteksi ambiguitas dengan 5W + 1H, dan menyaring kebutuhan tanpa menyentuh kode implementasi.

---

## 1. Tahap 1: Empirical Feasibility Check, Anti-Sycophancy & 5W + 1H (Discovery)
- **Guardrail:** Dilarang menulis kode implementasi, mendefinisikan skema tabel, atau memvalidasi buta ide pengguna dengan pujian kosong (*"Ya benar"*, *"Ide kamu bagus sekali"*).
- **Gerbang Kelayakan Empiris (*Impossible Case Gate*):**
  - Pijakkan diskusi pada bukti riil (data [`trend-research`](../trend-research/SKILL.md), *dataset* publik, regulasi, hukum matematika/komputasi, atau batasan sistem/API).
  - Jika ide/premis pengguna melanggar batasan mutlak (*impossible case*), nyatakan tegas di kalimat awal: **"Tidak mungkin / Tidak bisa dilakukan karena [bukti/data riil]"**. Meskipun terkena veto, **tetap jabarkan sisi positif & negatifnya** lalu arahkan ke alternatif kompromi agar pengguna selalu memperoleh *insight*.
- Bedah permintaan melalui 6 pertanyaan fundamental:
  1. **WHAT:** Masalah spesifik apa yang diselesaikan dan apa output nyata fitur ini?
  2. **WHY:** Mengapa masalah ini penting diselesaikan sekarang (bukti tren/data & urgensi bisnis)?
  3. **WHO:** Siapa target user/aktor dan apa batas hak aksesnya (RBAC / kepemilikan data)?
  4. **WHEN:** Kapan proses berjalan (interaktif realtime, scheduled cron, atau event-driven)?
  5. **WHERE:** Di mana logika hidup (Mobile/Web Client, Backend API, atau Queue Worker)?
  6. **HOW:** Bagaimana alur statusnya (FSM) dan bagaimana mitigasi skenario gagalnya?
- Rumuskan **Problem Statement** padat (maksimal 2 kalimat) beserta status kelayakan awal (`FEASIBLE` / `CONDITIONAL` / `IMPOSSIBLE — VETOED`).

---

## 2. Tahap 2: Divergent Exploration, Positif/Negatif & Hybrid Veto-TOPSIS (Brainstorming Alternatif)
- **Tujuan:** Menghindari bias afirmasi tunggal, mencegah jebakan kompensasi matematis pada kasus mustahil, dan selalu melahirkan *insight* terukur di setiap diskusi.
- **Langkah Kerja:**
  1. Tawarkan minimal **2–3 pendekatan konseptual** (termasuk alternatif kompromi realistis bila ide asli pengguna terbentur *Impossible Gate*).
  2. **Bedah Sisi Positif & Negatif Berbasis Bukti:** Untuk setiap opsi, jabarkan eksplisit argumen **Positif (*Benefit*)** dan **Negatif (*Cost / Risk / Counter-Evidence*)** berdasarkan data tren, dataset, benchmark teknis, atau biaya pemeliharaan.
  3. **Evaluasi 2-Tahap dengan Hybrid Veto + TOPSIS:**
     Veto Gate selalu berlaku. Matriks TOPSIS hanya bila ada ≥ 2 opsi layak, kriterianya banyak, dan tidak ada yang jelas unggul; selain itu cukup positif/negatif + 1 rekomendasi. Skor tanpa data terukur wajib dilabeli `ASUMSI`. Untuk keputusan strategis multi-faktor (biaya, bukti pasar/tren, performa, kompleksitas, regulasi/keamanan), sajikan evaluasi **Hybrid Veto-TOPSIS**:
     - **Tahap A — Non-Compensatory Veto Gate:** Cek kriteria fatal/mutlak (kelayakan teknis/logika, legalitas/keamanan, ketersediaan resource inti). Opsi dengan skor kelayakan mutlak `= 0` langsung berstatus `IMPOSSIBLE / VETOED` dan tidak boleh dimenangkan meskipun skor tren/profitnya sempurna.
     - **Tahap B — Matriks TOPSIS:** Definisikan kriteria ($C_1 \dots C_n$), bobot $w_j$, dan sifat (*benefit* / *cost*); hitung normalisasi Euclidean, jarak ideal positif ($D^+$) & negatif ($D^-$), serta skor kedekatan relatif ($C^* = \frac{D^-}{D^+ + D^-}$) untuk memeringkat opsi yang layak (tetap tampilkan $C^*$ mentah opsi terveto bila berguna sebagai pembanding *insight*).
  4. Minta konfirmasi pengguna atas pendekatan kompromi/terbaik yang dipilih.

---

## 3. Tahap 3: Requirements Distillation & Cross-Stack Synergy (Needs)
- **Pisahkan Kebutuhan:**
  - *Explicit Needs:* Fitur fungsional yang diminta pengguna.
  - *Implicit Technical Needs:* Idempotensi, transaksi atomik (*pure-write* + *locking read* bila perlu), anti-N+1, isolasi user/tenant, dan penanganan kegagalan jaringan.
- **Sinergi Lintas Stack (jika melibatkan Client ↔ Backend):**
  - *Frontend / Mobile (Proactive UI/UX Fallback):* Rencanakan pemakaian **Reusable Components / Design System Primitives** untuk mencegah duplikasi UI; tentukan kebutuhan penyimpanan lokal (Room / IndexedDB). **Jika pengguna belum memiliki referensi desain/layout UI:** agen dilarang langsung membuat UI generik dan wajib proaktif menyajikan:
    1. **2–3 Opsi Pola Layout Standar Industri** sesuai konteks fitur (misal: *Split-Screen POS*, *Step-by-Step Wizard / Bottom Sheet*, *Master-Detail Table + Slide-Over Drawer*, atau *Bento Dashboard*) beserta 1 rekomendasi (**TOPSIS** hanya bila multi-faktor).
    2. **Sketsa ASCII Wireframe** di chat yang memetakan blok semantik (`[Header]`, `[Main Content / Grid]`, `[Sticky Footer / Bottom Action: Cancel (Kiri) -> Submit (Kanan)]`) serta perilaku **4-State** (`Loading`, `Empty`, `Error`, `Success`).
    3. **Rekomendasi Archetype Visual & Komponen Base:** saran preset tema/hirarki visual yang cocok beserta pemetaan ke komponen `Base*` (`BaseButton`, `BaseInput`, `BaseNumericInput`, `BaseModal`, `BaseScaffold`).
  - *Backend API:* Tentukan pola komunikasi (REST / WebSocket / SSE) dan format error seragam amplop baku AGENTS.md §4.5.
- **Acceptance Criteria:** tulis terukur format *Given/When/Then* per kebutuhan utama, termasuk skenario gagal.
  - **Success Metrics:** 1–3 metrik hasil (mis. conversion, error rate, waktu proses) + cara mengukurnya.
  - **Non-Functional Requirements (NFR):** performa (p95 latency, volume), ketersediaan, keamanan/privasi (PII, kepatuhan UU PDP/GDPR), aksesibilitas, i18n, kompatibilitas perangkat.
  - **Risiko & Dependensi:** teknis, bisnis, pihak ketiga; skor dampak × kemungkinan.
- **Anti-Scope (Out-of-Scope):** Tuliskan secara tegas hal yang **TIDAK** dikerjakan pada siklus ini untuk mencegah *scope creep*.

---

## 4. Tahap 4: Gerbang Deteksi Ambiguitas (Thinking & Questioning First)
- Periksa apakah ada parameter input/output, aturan batas/kuota, status gagal, atau alur pembatalan yang belum terdefinisi.
- **Thinking & Questioning First:** Jika ada data yang hilang, ambigu, atau multi-tafsir, **dilarang berasumsi** (*Zero Speculation*). Hentikan proses sementara dan ajukan pertanyaan klarifikasi terarah (maks. 5, dengan rekomendasi opsi konkret) kepada pengguna terlebih dahulu sebelum melanjutkan ke PRD atau Planning.
- **Make It Simple & Lazy Output:** Dokumentasikan hasil brainstorming secara ringkas, to-the-point, dan hemat token (*lazy documentation*), tanpa boilerplate naratif yang berlebih. Fokuskan hanya pada MVP esensial (KISS/YAGNI).

---

> Jika membutuhkan data pasar/tren/kompetitor, jalankan [`trend-research`](../trend-research/SKILL.md) lebih dulu dan perlakukan hasilnya sebagai hipotesis, bukan validasi.

- **Asumsi paling berisiko:** tulis 1–3 asumsi yang bila salah membuat ide gagal, lalu cara termurah mengujinya (wawancara pengguna nyata, prototipe, data yang sudah ada) sebelum membangun.
- **Pre-mortem:** bayangkan fitur ini gagal 6 bulan setelah rilis; tulis 3 penyebab paling mungkin dan pencegahannya.

---

## 5. Exit Artifact (Handoff ke `sdlc-prd` atau `sdlc-planning`)
Fitur besar atau multi-stakeholder → [`sdlc-prd`](../sdlc-prd/SKILL.md) dulu; perubahan kecil → langsung [`sdlc-planning`](../sdlc-planning/SKILL.md). Sajikan ringkasan berikut:
- **Problem Statement (5W + 1H):** Akar masalah dan konteks aktor.
- **Selected Approach:** Opsi solusi terpilih beserta alasan *trade-off*-nya.
- **Cross-Stack & Reusable Component Plan:** Pembagian peran Client ↔ Backend dan daftar komponen reusable yang dipakai.
- **In-Scope (MVP) vs Anti-Scope:** Daftar kebutuhan terukur vs fitur yang ditunda.
- **Acceptance Criteria, Success Metrics, NFR & Risiko** (ringkas).
- **Open Questions (jika ada):** Poin ambiguitas yang menunggu keputusan pengguna.
