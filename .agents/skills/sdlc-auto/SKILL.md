---
name: sdlc-auto
description: Activate this skill when running the automated, structural multi-project SDLC pipeline from root Skuad/, combining contextual trend-research, cross-agent mutual auditing (Research -> Brainstorm -> Planning -> Delivery), TOPSIS multi-criteria decision ranking for ambiguity resolution, and automated TODO.md backlog injection.
---

# 🤖 Skill: Automated Structural SDLC Pipeline, Cross-Agent Audit & TOPSIS Engine

Prosedur orkestrasi otomatis lintas-tahap SDLC yang terpusat di root `/home/wannacry021/Public/Project/Skuad`, menggabungkan riset tren kontekstual per projek, **audit silang antar-agen (Cross-Agent Mutual Audit)**, resolusi ambiguitas dengan **Metode TOPSIS**, dan injeksi backlog terukur ke `TODO.md` masing-masing projek.

---

## 1. Arsitektur Saling Audit Antar-Agen (Cross-Agent Mutual Audit)

Setiap output dari satu tahap dilarang langsung masuk ke `TODO.md` atau implementasi tanpa lolos audit dari agen tahap berikutnya:

```
[1. Research Agent (trend-research)]
        │  (Sinyal Tren & Bukti Kredibilitas)
        ▼
[2. Brainstorm & PRD Auditor (sdlc-brainstorming + sdlc-prd)]
        │  ✔ Audit Gate 1: Tolak UNVERIFIED_SOURCE / SUSPECTED_MISLEADING,
        │    validasi relevansi terhadap <projek>/CONTEXT.md, susun 5W+1H & Opsi.
        ▼
[3. Planning & Security Auditor (sdlc-planning + review-security)]
        │  ✔ Audit Gate 2: Audit invarian CONTEXT.md, Anti-IDOR, Pure-Write DB,
        │    dan jalankan Matriks TOPSIS untuk memilih opsi terbaik bila ada ambiguitas.
        ▼
[4. Delivery & Verification Auditor (sdlc-delivery + sdlc-audit)]
        │  ✔ Audit Gate 3: Injeksi item terpilih (skor TOPSIS tertinggi) secara
        │    idempoten ke <projek>/TODO.md + jalankan verifikasi CONTEXT.md §1.
```

---

## 2. Resolusi Ambiguitas dengan Hybrid Non-Compensatory Veto Gate + TOPSIS

Ketika ditemukan ambiguitas kebutuhan atau $>1$ alternatif solusi/fitur pada suatu projek, agen dilarang memberikan validasi positif buta (*anti-sycophancy*) dan wajib menyajikan evaluasi objektif 2-tahap menggunakan **Hybrid Veto-TOPSIS**:

1. **Tahap A — Non-Compensatory Impossible / Veto Gate:**
   - Sebelum skor dikompensasi antar-kriteria, periksa apakah kandidat memiliki alasan ketidakmungkinan mutlak (`impossible_reason`) atau nilai `0` pada kriteria kelayakan mandatori ($C_1$ `Domain Alignment` atau $C_3$ `Security & Feasibility`).
   - Kandidat yang melanggar batas mutlak langsung diberi status `IMPOSSIBLE_VETOED`: skor *raw closeness* ($C_{raw}^*$) tetap dihitung sebagai *insight* pembanding beserta penjabaran sisi **Positif (*Pros*)** dan **Negatif (*Cons*)**, tetapi kandidat **dilarang memenangkan peringkat #1** mengalahkan kandidat yang layak (`FEASIBLE`). Jika seluruh kandidat terveto, audit wajib berhenti dengan status `BLOCKED_IMPOSSIBLE`.
2. **Tahap B — Matriks Kriteria & Bobot Standar ($W$):**
   - $C_1$ `Domain Alignment` (**Benefit**, $w_1 = 0.30$, **Veto Gate jika $\le 0$**): Kesesuaian dengan entitas & invarian di `<projek>/CONTEXT.md`.
   - $C_2$ `Trend & Market Evidence` (**Benefit**, $w_2 = 0.20$): Kuatnya sinyal dari `trend-research` (`PRIMARY_SOURCE`=10, `HIGH_TRUST`=9, `CORROBORATED`=8, `COMMUNITY_RATED`=7).
   - $C_3$ `Security & Anti-IDOR Feasibility` (**Benefit**, $w_3 = 0.20$, **Veto Gate jika $\le 0$**): Kelayakan teknis, keamanan OWASP ASVS, & kepatuhan AGENTS.md §4.3.
   - $C_4$ `Implementation Complexity` (**Cost**, $w_4 = 0.15$): Biaya/kompleksitas perubahan kode & migrasi (makin kecil makin ideal).
   - $C_5$ `Regression Risk` (**Cost**, $w_5 = 0.15$): Risiko merusak alur eksisting (makin kecil makin ideal).
3. **Tahapan Komputasi TOPSIS:**
   - Normalisasi Euclidean: $r_{ij} = \frac{x_{ij}}{\sqrt{\sum_{k=1}^{m} x_{kj}^2}}$
   - Matriks Terbobot: $v_{ij} = w_j \cdot r_{ij}$
   - Solusi Ideal Positif ($A^+$) & Negatif ($A^-$):
     - Kriteria *Benefit*: $A_j^+ = \max_i v_{ij}$, $A_j^- = \min_i v_{ij}$
     - Kriteria *Cost*: $A_j^+ = \min_i v_{ij}$, $A_j^- = \max_i v_{ij}$
   - Jarak Euclidean: $D_i^+ = \sqrt{\sum_j (v_{ij} - A_j^+)^2}$, $D_i^- = \sqrt{\sum_j (v_{ij} - A_j^-)^2}$
   - Skor Kedekatan Relatif (*Closeness Coefficient*): $C_i^* = \frac{D_i^-}{D_i^+ + D_i^-} \in [0, 1]$ (Rank #1 = kandidat `FEASIBLE` dengan $C_i^*$ tertinggi).

---

## 3. Prosedur Eksekusi Terpusat (Root `/home/wannacry021/Public/Project/Skuad`)

1. **Eksekusi Runner Terpusat:**
   - Uji mandiri mesin TOPSIS & Mutual Audit: `python3 -B ./sdlc-pipeline.py --self-test`
   - Analisis & Audit 1 Projek + Update `TODO.md`: `python3 -B ./sdlc-pipeline.py --project <nama_projek> --write-todo`
   - Analisis & Audit Seluruh Projek Aktif + Update `TODO.md`: `python3 -B ./sdlc-pipeline.py --project all --write-todo`
   - Tambahkan `--fetch-live` bila ingin menarik sinyal RSS/API eksternal secara langsung melalui `.agents/skills/trend-research/scripts/fetch_trends.py`.
   - **Batas runner (jangan dianggap bukti):** kandidat, skor, dan sinyal bawaan ditulis tetap di `sdlc-pipeline.py`, sehingga berstatus `ASUMSI`; `--fetch-live` menambah sinyal ber-URL tetapi tidak mengubah skor. `PASS` gate terakhir hanya berarti cek cepat artefak lolos, bukan fitur selesai. Jalankan test di `<projek>/CONTEXT.md` untuk bukti.
2. **Idempotent Backlog Injection (`<projek>/TODO.md`):**
   - Blok rekomendasi hasil audit dan TOPSIS ditulis di antara penanda `<!-- SDLC-AUTO-START -->` dan `<!-- SDLC-AUTO-END -->` pada file `TODO.md` (atau `todo.md` eksisting) masing-masing projek tanpa menghapus checklist proyek yang sudah ada.
3. **Checkpoint Gate Sebelum Ubah Kode Produksi:**
   - Setelah item masuk ke `TODO.md` beserta skor TOPSIS dan saran resolusi ambiguitasnya, agen meminta konfirmasi pengguna sebelum mengeksekusi perubahan kode fitur pada fase `sdlc-delivery`.
