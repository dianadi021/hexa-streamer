---
name: sdlc-prd
description: Activate this skill when the user wants to author, formalize, or review a Product Requirements Document (PRD), establish User Stories with Given-When-Then Acceptance Criteria, specify Non-Functional Requirements (NFR), define success metrics, or bridge discovery into technical planning.
---

# 📄 Skill: SDLC Product Requirements Document (PRD)

Panduan operasional untuk memformalkan hasil eksplorasi produk menjadi **Product Requirements Document (PRD)** terstruktur, terukur, dan siap uji tanpa tumpang tindih (*zero redundancy*) dengan fase rekayasa teknis.

---

## 1. Posisi dalam Siklus SDLC & Batasan Peran (Anti-Redundansi)

```
[sdlc-brainstorming]  ➔ Menggali masalah, 5W+1H, eksplorasi 2-3 alternatif, deteksi ambiguitas (Divergen).
        │
        ▼
    [sdlc-prd]        ➔ Memformalkan produk: Persona, User Stories, Given-When-Then AC, NFR, KPI (Konvergen).
        │
        ▼
  [sdlc-planning]     ➔ Merancang rekayasa: FSM, Kontrak DTO/Interface, Skema DB, Invarian, CONTEXT.md.
        │
        ▼
  [sdlc-delivery]     ➔ Implementasi kode, Automated Testing I/O, Code Review, Selective Commit.
```

### ⛔ Batas Invarian (Guardrails):
1. **Thinking, Anti-Sycophancy & Questioning First:** Dilarang keras berasumsi aturan tak tertulis (*Zero Speculation*) atau menyetujui mentah-mentah target produk yang tidak realistis. Jika target KPI/SLA/fitur mustahil secara matematis, melanggar limitasi pihak ketiga, bertentangan dengan data pasar/dataset, atau melanggar regulasi (mis. UU PDP), **wajib nyatakan tegas *"Tidak mungkin / Tidak bisa karena [bukti]"***, bedah dampak positif/negatifnya, dan ajukan **Pertanyaan Klarifikasi** atau kompromi terukur via **Hybrid Veto-TOPSIS** sebelum memfinalisasi PRD.
2. **Make It Simple & Lazy Output:** PRD dibuat to-the-point, padat, dan bebas narasi bertele-tele (*token economy* / *lazy documentation*). Fokus pada MVP esensial (KISS) dan tegaskan *Anti-Scope* agar tidak terjadi pembengkakan cakupan (*scope creep*).
3. **Dilarang Menulis Kode & Desain DB:** Dilarang mendefinisikan skema migrasi tabel, query SQL, DTO/interface kode, atau diagram state machine teknis. Hal tersebut adalah kewenangan mutlak [`sdlc-planning`](../sdlc-planning/SKILL.md).
4. **Dilarang Mengulang Eksplorasi Liar:** Jika inisiatif telah melewati [`sdlc-brainstorming`](../sdlc-brainstorming/SKILL.md), ambil *Problem Statement* dan *Selected Approach* yang telah disetujui; jangan mendiskusikan ulang alternatif solusi yang sudah ditolak.
5. **Fokus pada "What" dan "Why", bukan "How":** PRD menjelaskan *apa* yang harus bisa dilakukan pengguna dan *mengapa* itu penting, bukan *bagaimana* algoritma internal mengeksekusinya.

---

## 2. Tahap Operasional Penyusunan PRD

### Tahap 1: Problem Context & Success Metrics
- Rumuskan **Problem Statement** padat (1–2 kalimat) dan **Value Proposition** fitur.
- Tetapkan metrik evaluasi keberhasilan dalam 3 kategori terukur:
  1. *Primary Metric (North Star):* Dampak bisnis langsung (misal: tingkat konversi booking).
  2. *Secondary Metric (Adoption):* Tingkat penggunaan fitur (misal: volume transaksi harian).
  3. *Guardrail Metric:* Metrik stabilitas yang tidak boleh memburuk (misal: API error rate, keluhan pengguna).

### Tahap 2: User Persona & To-Be Journey Mapping
- Identifikasi persona pengguna terdampak (karakteristik, wewenang akses, dan kendala utama).
- Petakan alur perjalanan pengguna (*To-Be User Journey*) dari titik masuk, aksi interaksi, hingga nilai balik yang diterima.

### Tahap 3: User Stories & Acceptance Criteria (Gherkin Format)
- Uraikan kebutuhan fungsional menjadi blok Epics dan User Stories:
  `Sebagai [role], saya ingin [tindakan], sehingga [manfaat bisnis].`
- Setiap User Story **wajib** memiliki Acceptance Criteria (AC) berformat *Given-When-Then* untuk 3 kondisi:
  1. **Happy Path:** Alur standar saat seluruh parameter valid.
  2. **Edge Cases:** Kondisi batas (nilai ekstrem, batas waktu/kuota, transisi bersamaan).
  3. **Negative / Error State:** Kondisi gagal (input tidak valid, hak akses ditolak, dependensi eksternal bermasalah) dengan penegasan pesan edukatif bagi pengguna.

### Tahap 4: Non-Functional Requirements (NFR)
- **Performa & SLA:** Target latensi respons p95 (misal: ≤ 300ms untuk proses lokal, ≤ 1.5s untuk third-party) dan target beban puncak (throughput RPS).
- **Keamanan & Privasi Data:** Kepatuhan terhadap UU PDP, masking PII (NIK, No. HP), prinsip *Least Privilege*, dan anti-IDOR.
- **Konsistensi Antarmuka (jika ada UI):** Wajib memenuhi aturan *Bottom Action & 4-State* (`Loading`/`Empty`/`Error`/`Success`) serta standar aksesibilitas minimum WCAG 2.2 AA.

### Tahap 5: Scope Phasing, Dependensi & Release Gates
- **Pemilahan Fase:**
  - *Phase 1 (MVP):* Fungsionalitas inti yang tidak dapat ditawar.
  - *Phase 2 (Fast Follow):* Fitur pelengkap / otomasi lanjutan.
  - *Anti-Scope (Out-of-Scope):* Daftar tegas hal-hal yang **TIDAK** dikerjakan untuk mencegah pembengkakan cakupan (*scope creep*).
- **Prioritas:** MoSCoW untuk lingkup MVP; RICE bila membandingkan banyak fitur. Angka *reach*/*impact* tanpa data dilabeli `ASUMSI`.
- **Kriteria berhenti:** tulis kapan fitur dihentikan atau diubah bila metrik utama tidak tercapai, beserta tanggal evaluasi dan pemiliknya.
- **Data pribadi:** sebutkan data yang dikumpulkan, tujuan, dasar pemrosesan, dan masa simpan; risiko tinggi butuh penilaian dampak (UU 27/2022).
- **Dependensi & Matriks Risiko:** Identifikasi layanan pihak ketiga yang dibutuhkan beserta skor dampak × probabilitas dan rencana mitigasinya (misal: *fail-open policy* saat pihak ketiga down).
- **Release Criteria:** Syarat kelayakan rilis ke lingkungan produksi.

---

## 3. Exit Artifact (Handoff ke `sdlc-planning`)
1. Inisialisasi atau perbarui berkas dokumen PRD pada root repositori (misal: `PRD.md` atau `docs/PRD-[nama-fitur].md`) menggunakan struktur acuan dari [`resources/PRD.template.md`](./resources/PRD.template.md).
2. Sajikan ringkasan eksekutif PRD di hadapan pengguna untuk mendapatkan konfirmasi *Sign-Off*.
3. Setelah PRD disetujui, serahkan kendali ke [`sdlc-planning`](../sdlc-planning/SKILL.md) untuk perancangan arsitektur rekayasa teknis.
