---
name: sdlc-lifecycle
description: Activate this skill when the user wants end-to-end guidance to develop a feature from 0 to production (covering all 10 SDLC stages from Discovery to Release and Maintenance).
---

# 🔄 Skill: End-to-End Feature Lifecycle (0 Sampai Rilis)

Runbook terpadu 10 fase berurutan dari ide mentah hingga operasional pasca-rilis.

---

## Peta Alur 10 Fase

```
[Discovery & Brainstorming]
  ├── 1. Discovery (Identifikasi Masalah Riil)
  ├── 2. Brainstorming (Eksplorasi Sudut Pandang Solusi)
  └── 3. Needs Analysis (Penyaringan Kebutuhan & Anti-Scope)
        │
        ▼
[Planning & Architecture]
  ├── 4. Research (Audit Codebase & Dependensi)
  ├── 5. Analysis & Spec (Pemodelan FSM & Edge Cases)
  └── 6. Architecture & Setup (Kontrak Tipe & Skema Migrasi)
        │
        ▼
[Delivery & Release]
  ├── 7. Pure Development (Implementasi Modular & Transaksional)
  ├── 8. Testing & Verification (Automated Test & Self-Review Celah Universal)
  ├── 9. Release & Finishing (Selective Staging & Conventional Commit sesuai Prompt)
  └── 10. Observability & Maintenance (Telemetry & Backward-Compatibility)
```

---

## Panduan Eksekusi Lintas Fase (4 Pilar Mandatori)

1. **Fase 1-3 (Discovery, Brainstorming & PRD — Empirical Feasibility, Anti-Sycophancy & Questioning First):**
   - Wajib berpijak pada bukti riil (data [`trend-research`](../trend-research/SKILL.md), dataset, regulasi, atau batasan sistem) tanpa pujian/validasi kosong (*anti-sycophancy*). Jika premis mustahil (*impossible case*), nyatakan tegas *"Tidak mungkin karena [bukti]"*, bedah sisi positif & negatifnya, evaluasi alternatif kompromi dengan **Hybrid Veto-TOPSIS**, dan ajukan **Pertanyaan Klarifikasi** atas setiap ambiguitas (*Zero Speculation*).
   - Terapkan prinsip **Make It Simple & Lazy Output**: definisikan MVP minimal, tolak over-engineering, kunci *Anti-Scope*, dan sajikan hasil secara to-the-point tanpa boilerplate. Dilarang menyentuh file kode pada fase ini. Rujuk [`sdlc-brainstorming`](../sdlc-brainstorming/SKILL.md) dan [`sdlc-prd`](../sdlc-prd/SKILL.md).
2. **Fase 4-6 (Planning & Detailed Design / DD — Changes Needed):**
   - Telaah arsitektur eksisting (*Codebase Reality Check*).
   - Deklarasikan **Changes Needed ("Don't Touch Anything Outside Scope")**: tentukan secara ketat file dan modul kritis yang akan diubah/dibuat. Jangan menyentuh kode di luar lingkup.
   - Buat kontrak tipe dan skema database sebelum menulis logika. Rujuk [`sdlc-planning`](../sdlc-planning/SKILL.md).
3. **Fase 7-10 (Delivery & Release — Testing: Konsistensi, Error Handling, Fixed Error):**
   - Implementasi logika hanya pada file dalam daftar *Changes Needed*.
   - Jalankan verifikasi **Testing** terarah:
     - **Konsistensi:** Jamin tidak ada regresi dan kontrak DTO/amplop tetap utuh.
     - **Error Handling:** Uji ketahanan skenario gagal via [`test-backend-io`](../test-backend-io/SKILL.md) (422, anti-IDOR 403, rollback transaksi) dan [`test-client-io`](../test-client-io/SKILL.md) (4-state, regex input).
     - **Fixed Error:** Berikan bukti empiris bahwa bug/masalah benar-benar teratasi (*PASS*).
   - Jalankan self-review dengan skill `review-*`, lalu terapkan gerbang keputusan *Stop & Alert* vs *Prompt-Driven Commit*. Rujuk [`sdlc-delivery`](../sdlc-delivery/SKILL.md).

---

## Definition of Ready (masuk Planning)
Problem Statement, Acceptance Criteria, NFR, Anti-Scope, dan Open Questions = 0 (atau disetujui pengguna).

---

## Definisi Selesai (Definition of Done)
Sebuah siklus fitur dinyatakan selesai secara sempurna jika:
- [ ] Kebutuhan fungsional dan *edge cases* tervalidasi.
- [ ] File `CONTEXT.md` (atau Spec Brief inline untuk repo sementara) tersinkronisasi dengan invarian bisnis, path komponen UI dasar (jika ada UI), dan perintah verifikasi baru.
- [ ] Kontrak tipe dan skema database tersinkronisasi.
- [ ] 100% test lulus (termasuk matriks I/O `test-backend-io` / `test-client-io`) dan 0 static analysis / linter error.
- [ ] Seluruh celah universal terverifikasi aman (self-review `review-*` tanpa BLOCKER/MAJOR).
- [ ] Acceptance Criteria & NFR terbukti; rencana rollback dan observability siap.
- [ ] Perubahan di-commit secara selektif dengan format *Conventional Commits* (hanya jika diminta oleh pengguna).

---

## Setelah Rilis
- Bandingkan metrik dengan target PRD pada tanggal evaluasi; putuskan lanjut, ubah, atau hentikan.
- Retrospektif singkat: 1 hal dipertahankan, 1 diperbaiki, pemilik + tanggal.
- Fitur/endpoint lama dihentikan bertahap: umumkan, ukur pemakaian, baru hapus.

Perubahan kecil tidak wajib melewati 10 fase: bugfix cukup akar masalah → fix minimal → regression test → rilis.

---

## Peta Skill Pendukung per Fase
| Fase | Skill |
|---|---|
| 1-3 | `trend-research`, `sdlc-brainstorming`, `sdlc-prd` |
| 4-6 | `sdlc-planning`, `review-database-migration` (skema), `review-security` (threat model fitur sensitif) |
| 7 | `sdlc-delivery` + `review-*` stack (`laravel-php`, `typescript-node`, `frontend-web`, `android-kotlin`, `mobile-cross-platform`, `rust-tauri`) |
| 8 | `test-backend-io`, `test-client-io` (termasuk Cypress), `review-security` |
| 9 | `devops-ci-cd` (pipeline, release, rollback) |
| 10 | `devops-ci-cd` §5 (observability), `sdlc-audit` |

Setiap handoff antar-fase wajib menyebut **gate keluar** dan **pertanyaan terbuka** (format AGENTS.md §7).
