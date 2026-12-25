---
name: sdlc-planning
description: Activate this skill when the user needs technical architecture planning, domain modeling, contract and interface design, database schema and migration planning, or environment setup before coding.
---

# 🏗️ Skill: SDLC Planning & Architecture

Panduan operasional untuk merancang spesifikasi teknis, memvalidasi batasan domain, mendefinisikan kontrak interface/tipe, dan menyiapkan skema basis data sebelum implementasi logika bisnis.

---

## 1. Tahap 1: Codebase Reality Check & Blast Radius (Thinking & Questioning First)
- **Tujuan:** Mengetahui pola eksisting di repositori agar solusi konsisten, bebas regresi, dan tidak merusak arsitektur yang sudah ada.
- **Langkah Kerja:**
  1. Audit controller, service, atau modul serupa di repositori (gunakan *code skeletonizing*) dan cek fungsi/scope eksisting ber-konteks domain & output sama untuk di-*reuse* (AGENTS.md §4.1).
  2. Periksa dependensi yang sudah terpasang di `package.json`, `composer.json`, atau `requirements.txt`.
  3. **Thinking, Impossible Gate & Questioning First:** Telaah akar masalah teknis, bukti benchmark/spesifikasi, dan dependensi secara mendalam (tanpa validasi buta / *anti-sycophancy*). Jika permintaan arsitektur mustahil secara teknis (mis. melanggar *CAP Theorem*, kuota/limitasi keras API/OS/browser, atau invarian mutlak `CONTEXT.md`), **wajib nyatakan eksplisit *"Secara teknis tidak mungkin karena [bukti spesifikasi/kode]"***, jabarkan sisi positif & negatifnya, dan tawarkan kompromi realistis. Jika ada ambiguitas domain, **ajukan Pertanyaan Klarifikasi terlebih dahulu** (*Zero Speculation*).
  4. **Changes Needed ("Don't Touch Anything Outside Scope"):** Tentukan secara tegas daftar file target yang mutlak disentuh/dibuat. Dilarang keras merombak atau memodifikasi file di luar lingkup yang disepakati.
- **Guardrail:** Investigasi bersifat *Read-Only*. Dilarang memodifikasi kode implementasi pada tahap ini.

---

## 2. Tahap 2: Domain Modeling & State Machines (Analysis)
- **Tujuan:** Mengunci alur transisi status dan aturan invarian bisnis dengan solusi paling sederhana (KISS).
- **Langkah Kerja:**
  1. Buat diagram transisi status (Finite State Machine):
     - Daftar status valid (misal: `DRAFT`, `SUBMITTED`, `APPROVED`, `REJECTED`).
     - Aksi pemicu transisi (*Event*) dan syarat penjaga (*Guard conditions*).
     - Aturan penolakan eksplisit pada transisi ilegal.
  2. Verifikasi rencana terhadap daftar *Critical Invariants* di `CONTEXT.md`.
  3. **Make It Simple:** Hindari state berlebih yang tidak dibutuhkan oleh kebutuhan bisnis saat ini (YAGNI).

---

## 3. Tahap 3: Contract & Type Design (Architecture — Make It Simple)
- **Tujuan:** Menetapkan struktur data yang type-safe sebelum menulis tubuh fungsi.
- **Langkah Kerja:**
  1. Buat Data Transfer Object (DTO) dan Interface/Types untuk request, response, dan state domain.
  2. Tulis skeleton signatures (nama method, parameter bertipe ketat, dan return types).
  3. **Make It Simple:** Pertahankan kontrak yang minimalis, langsung, dan to-the-point; hindari pembungkus atau hierarki kelas yang berlebihan.
  4. Dilarang mengimplementasikan tubuh fungsi logika bisnis (*zero-logic function bodies*).

---

## 4. Tahap 4: Storage Modeling & Concurrency Blueprint (Setup)
- **Tujuan:** Memastikan persistensi data aman dari korupsi data paralel sebelum coding.
- **Langkah Kerja:**
  1. Rancang file migrasi database:
     - Gunakan tipe data presisi (`decimal`/`bigint` untuk moneter, bukan `float`).
     - Pasang constraints mutlak di level database (`CHECK >= 0`, `UNIQUE`, FK safe cascade).
     - Pasang indeks komposit pada kolom yang sering difilter bersama tenant/user ID.
  2. **Blueprint Mitigasi Konkurensi (Anti-Race Condition):**
     - Jika fitur memutasikan shared counter/stok/saldo, tentukan strategi mitigasi konkret:
       - *Pessimistic Lock:* `ORDER BY id ASC FOR UPDATE` di level transaksi.
       - *Atomic Operation:* `UPDATE ... SET counter = counter - ? WHERE id = ? AND counter >= ?`.
       - *Constraint Guard:* Database-level `CHECK` constraint.
  3. Perbarui konfigurasi variabel lingkungan di `.env.example` jika ada config baru.
  4. Jalankan typecheck/static analysis sesuai `CONTEXT.md` (misal `tsc --noEmit`, `phpstan`, `detekt`) untuk memastikan kontrak tipe baru bebas error.

---

## 4b. Tahap 4b: Keamanan, NFR & Rencana Rilis
- **Threat model ringkas** (STRIDE) untuk fitur sensitif (auth, uang, upload, webhook) → rujuk [`review-security`](../review-security/SKILL.md).
- **Kontrak API** (OpenAPI/JSON Schema/tipe bersama), versioning `/v1`, kode error stabil, `Idempotency-Key` untuk mutasi kritis.
- **NFR terukur** (p95, throughput, SLO) dan strategi indeks/caching (verifikasi `EXPLAIN`).
- **Migrasi** direncanakan expand→migrate→contract → [`review-database-migration`](../review-database-migration/SKILL.md).
- **Rencana rilis & rollback:** feature flag, urutan deploy, kriteria rollback, observability (log/metrik/alert) → [`devops-ci-cd`](../devops-ci-cd/SKILL.md).
- **Mode kegagalan:** untuk tiap dependensi (DB, queue, API luar) tulis apa yang terjadi saat lambat, mati, atau membalas ganda, dan perilaku sistemnya (timeout, retry, antre, tolak).
- **Perkiraan kapasitas:** volume data dan request sekarang serta 12 bulan ke depan. Tidak ada data = tanya atau labeli `ASUMSI`; jangan merancang untuk skala yang tidak dibutuhkan.
- **Keamanan sejak desain** mengikuti NIST SSDF (SP 800-218); **ADR** punya status (`Proposed`/`Accepted`/`Superseded`) dan tidak dihapus saat diganti.
- **Strategi test** dari Acceptance Criteria: unit/integration (`test-backend-io`), E2E Cypress alur kritis (`test-client-io`).
- **Keputusan arsitektur penting** dicatat sebagai ADR singkat (konteks, bedah argumen positif/*benefit* & negatif/*cost-risk* berbasis bukti, evaluasi **Hybrid Veto-TOPSIS** yang memveto opsi melanggar batasan mutlak sebelum meranking kompromi, keputusan beralasan, konsekuensi) dan dependensi baru dinilai (lisensi, maintenance, CVE).

---

## 5. Tahap 5: Kristalisasi CONTEXT.md (Bridge ke Execution Rules)
- **Tujuan:** Menjadikan hasil Discovery dan Planning sebagai *Single Source of Truth* yang siap dieksekusi secara ketat oleh `AGENTS.md` pada tahap Delivery.
- **Langkah Kerja:**
  0. **Mode tanpa CONTEXT.md:** bila pengguna menyatakan repo sementara/tidak perlu, lewati langkah 1–3 dan sajikan **Spec Brief** inline (perintah verifikasi hasil deteksi, invarian, FSM, entitas); jangan membuat file.
  1. Jika `CONTEXT.md` belum ada dan mode tanpa CONTEXT tidak berlaku: Buat file baru dengan menyalin struktur dari [`resources/CONTEXT.template.md`](./resources/CONTEXT.template.md).
  2. Jika `CONTEXT.md` sudah ada: Perbarui / append bab fitur baru dengan menyertakan:
     - **Stack Verification Commands & UI Base Path:** String perintah uji aktual (`backend test`, `client test`, `lint`, `typecheck`), direktori komponen dasar UI (`BaseButton`, `BaseNumericInput`, `BaseModal`, `BaseScaffold`), serta **Pola Layout & ASCII Wireframe terpilih** (hasil *Proactive UI/UX Fallback* dari tahap Brainstorming bila pengguna tidak memiliki referensi desain awal) jika proyek memiliki antarmuka.
     - **Domain Entities & Boundaries:** Skema data, kolom kunci, dan aturan isolasi tenant.
     - **Critical Invariants:** Aturan mutlak yang tidak boleh dilanggar (misal: "Stok tidak boleh minus", "Addendum finalized bersifat immutable").
     - **State Machine Transitions:** Status valid, transisi yang diizinkan, dan transisi terlarang.
  3. Minta konfirmasi pengguna terhadap isi `CONTEXT.md` sebelum handoff ke tahap Delivery.

---

## 6. Exit Artifact (Keluaran Wajib)
- **`CONTEXT.md` yang tersinkronisasi** atau Spec Brief inline (memuat seluruh invarian bisnis dan perintah verifikasi).
- File kontrak antarmuka/tipe data baru (skeleton).
- File skema database / migrasi baru.
- Konfirmasi lolos verifikasi sintaks/tipe data (`tsc --noEmit` / linter).
