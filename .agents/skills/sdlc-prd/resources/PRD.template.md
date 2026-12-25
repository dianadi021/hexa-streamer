# 📋 Product Requirement Document (PRD): <Nama Fitur / Inisiatif>

> **Status:** `[DRAFT | IN REVIEW | APPROVED | DEPRECATED]`  
> **Author / Product Owner:** `<Nama / Role>`  
> **Technical Lead:** `<Nama / Role>`  
> **Target Release / Milestone:** `<Sprint / Versi / Kuartal>`  
> **Referensi Tiket / Epics:** `<Link / Issue #ID>`  
> **Tanggal Pembaruan:** `<YYYY-MM-DD>`  

---

## 1. Executive Summary & Problem Context
- **Problem Statement:** `<Deskripsi padat 1-2 kalimat mengenai masalah riil yang dihadapi pengguna/bisnis berdasarkan hasil validasi sdlc-brainstorming>`
- **Value Proposition:** `<Nilai tambah konkret yang dihadirkan oleh fitur ini bagi pengguna dan bisnis>`
- **Strategic Alignment:** `<Keterkaitan fitur dengan tujuan strategis perusahaan / roadmap produk>`

---

## 2. Success Metrics (KPI & OKR)
Tolok ukur kuantitatif untuk memvalidasi keberhasilan peluncuran fitur:

| Tipe Metrik | Nama Metrik | Baseline Saat Ini | Target Pasca-Rilis | Cara Pengukuran |
|---|---|---|---|---|
| **Primary (North Star)** | `<mis. Tingkat Konversi Pendaftaran>` | `<45%>` | `<≥ 70%>` | `<Event Analytics / DB Query>` |
| **Secondary (Adopsi)** | `<mis. Daily Active Users (DAU) Fitur>` | `<0>` | `<≥ 500 user/hari>` | `<Product Telemetry>` |
| **Guardrail (Kualitas)** | `<mis. API Error Rate / Keluhan Pasien>` | `<0.5%>` | `<≤ 0.5% (tidak boleh naik)>` | `<APM Dashboard / Support Ticket>` |

- **Kriteria Berhenti:** `<metrik + ambang + tanggal evaluasi + pemilik keputusan>`

---

## 3. User Personas & User Journeys

### 3.1. User Personas
| Persona | Karakter & Tanggung Jawab | Pain Point Utama | Kebutuhan Solusi |
|---|---|---|---|
| `<Nama Persona 1>` | `<mis. Petugas Admisi RS>` | `<Input manual memakan waktu 3 menit per pasien>` | `<Validasi otomatis dan auto-lock tanggal periksa>` |
| `<Nama Persona 2>` | `<mis. Pasien Rawat Jalan>` | `<Jadwal sering bentrok dengan jam kerja>` | `<Kemudahan reschedule mandiri tanpa antre onsite>` |

### 3.2. To-Be User Journey (End-to-End)
```
[Titik Masuk Pengguna] ➔ [Aksi Utama / Input Data] ➔ [Validasi Sistem] ➔ [Feedback / Output Sukses]
```
- **Langkah 1 (Discovery/Masuk):** `<Pengguna mengakses modul/layanan...>`
- **Langkah 2 (Interaksi):** `<Pengguna mengisi formulir / memilih opsi...>`
- **Langkah 3 (Verifikasi):** `<Sistem memproses guard conditions...>`
- **Langkah 4 (Hasil/Nilai):** `<Pengguna menerima nomor antrean / konfirmasi instan...>`

---

## 4. Functional Requirements & Acceptance Criteria

### Epics / Fitur Utama: `<Nama Kategori Fitur>`

#### US-01: `<Judul User Story>`
- **User Story:** *Sebagai `<role>`, saya ingin `<aksi>`, sehingga `<manfaat / value>*
- **Prioritas:** `[P0 (Must Have) | P1 (Should Have) | P2 (Nice to Have)]`
- **Acceptance Criteria (Gherkin Format):**
  - **Skenario 1 (Happy Path):**
    - **Given:** `<Prakondisi valid awal>`
    - **When:** `<Aksi yang dilakukan>`
    - **Then:** `<Hasil yang diharapkan terjadi>`
  - **Skenario 2 (Edge Case / Batas Nilai):**
    - **Given:** `<Prakondisi di batas ambang>`
    - **When:** `<Aksi bernilai ekstrem / perubahan mendadak>`
    - **Then:** `<Sistem menangani dengan deterministik>`
  - **Skenario 3 (Negative / Error State):**
    - **Given:** `<Prakondisi data tidak valid>`
    - **When:** `<Aksi ilegal dilakukan>`
    - **Then:** `<Sistem menolak dan menampilkan pesan edukatif terstandarisasi>`

---

## 5. Non-Functional Requirements (NFR)

### 5.1. Performa & Skalabilitas (SLA)
- **Latensi Respons (p95):** `<mis. ≤ 300 ms untuk transaksi interaktif, ≤ 1.5 s untuk integrasi pihak ketiga>`
- **Throughput / Beban Puncak:** `<mis. Mampu melayani 200 request per detik (RPS)>`
- **Ketersediaan (Availability):** `<mis. 99.9% uptime>`

### 5.2. Keamanan & Kepatuhan Privasi (OWASP ASVS / UU PDP)
- **Otentikasi & Otorisasi:** `<RBAC ketat, isolasi tenant/user dari sesi auth, anti-IDOR mutlak>`
- **Perlindungan Data Pribadi (PII):** `<Masking NIK/No. Telp pada tampilan umum dan log sistem>`
- **Data & Masa Simpan:** `<data yang dikumpulkan, tujuan, dasar pemrosesan, masa simpan, cara hapus>`
- **Audit Trail:** `<Pencatatan riwayat perubahan (siapa, kapan, data sebelum/sesudah) untuk setiap mutasi kritis>`

### 5.3. Pengalaman Pengguna & Aksesibilitas
- **UI/UX States:** Wajib menangani 4-state secara konsisten (`Loading`, `Empty`, `Error`, `Success`).
- **Aksesibilitas:** Memenuhi standar minimum WCAG 2.2 AA (kontras rasio ≥ 4.5:1, target sentuh ≥ 44px).
- **Kompatibilitas:** `<mis. Desktop Web (Chrome, Firefox, Edge), Mobile Web, Android ≥ 8.0>`

---

## 6. Scope & Release Phasing

### 6.1. Phase 1 (MVP — Peluncuran Awal)
- [ ] `<Fitur P0 yang mutlak dibutuhkan untuk memvalidasi nilai produk>`
- [ ] `<Mekanisme penanganan error dan fallback dasar>`

### 6.2. Phase 2 (Fast-Follow / Iterasi Berikutnya)
- [ ] `<Fitur peningkatan UX / automasi lanjutan>`
- [ ] `<Fitur reporting & analitik performa lanjutan>`

### 6.3. Anti-Scope (Out-of-Scope Terukur)
Hal-hal yang secara tegas **TIDAK** dikerjakan pada siklus ini:
- ❌ `<Fitur X yang sengaja ditunda untuk menghindari scope creep>`
- ❌ `<Integrasi kanal pihak ketiga Y yang belum memiliki dependensi matang>`

---

## 7. Dependensi, Asumsi & Mitigasi Risiko

| Kategori | Deskripsi | Dampak (1-5) | Probabilitas (1-5) | Strategi Mitigasi |
|---|---|---|---|---|
| **Dependensi** | `<mis. Web service BPJS V-Claim API>` | `5` | `3` | `<Fail-open policy dengan timeout 10 detik>` |
| **Asumsi Bisnis** | `<mis. Pasien selalu memiliki nomor rujukan aktif>` | `4` | `2` | `<Penyediaan jalur pendaftaran non-rujukan>` |
| **Risiko Teknis** | `<mis. Deadlock antrean pada jam sibuk 07:00>` | `5` | `2` | `<Pessimistic locking deterministik ORDER BY id ASC>` |

---

## 8. Go-to-Market & Kriteria Rilis (Release Gate)
Fitur dinyatakan siap dirilis ke pengguna jika:
- [ ] 100% Acceptance Criteria pada seluruh User Story P0 tervalidasi.
- [ ] Tidak ada temuan keamanan bersarang kategori BLOCKER atau MAJOR.
- [ ] Panduan operasional / edukasi untuk petugas dan pengguna akhir telah disusun.
- [ ] Telemetri metrik keberhasilan (KPI) dan log pemantauan error telah aktif di dashboard.
