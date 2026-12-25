---
name: review-database-migration
description: Activate this skill when reviewing or planning database schema design and migrations (PostgreSQL, MySQL, MongoDB, Redis) - zero-downtime changes, indexing, constraints, rollback, seeding, and data backfill safety.
---

# 🗄️ Skill: Schema & Migration Review

Aturan transaksi/N+1/lock runtime ada di AGENTS.md §4.2 dan skill `review-*`; skill ini fokus pada **skema & perubahan skema**.

## 0. Protokol
Baca migrasi + model terkait. Verifikasi di DB kosong **dan** DB berisi data (`migrate` → `rollback` → `migrate`). Jika ukuran tabel produksi tidak diketahui → tanyakan.

## 1. Checklist
### A. Desain Skema
- [ ] PK eksplisit; FK + `ON DELETE` disengaja; `NOT NULL`/`DEFAULT`/`CHECK`/`UNIQUE` mewakili invarian bisnis (mis. `CHECK (qty >= 0)`).
- [ ] Moneter `numeric(p,s)`/`bigint` (bukan float); waktu `timestamptz` UTC; enum via tabel/`CHECK`/native enum yang bisa dievolusi.
- [ ] Kolom isolasi (`tenant_id`) ada, `NOT NULL`, dan menjadi prefix indeks komposit.
- [ ] Indeks mengikuti pola query (filter→sort), tidak redundan; FK terindeks; partial index bila sesuai. Verifikasi `EXPLAIN`.
- [ ] Soft delete: unique index mempertimbangkan `deleted_at`.

### B. Zero-Downtime (Expand → Migrate → Contract)
- [ ] Tambah kolom `NOT NULL` pada tabel besar: tambah nullable → backfill batch → set constraint (`NOT VALID` + `VALIDATE` di PostgreSQL).
- [ ] PostgreSQL: `CREATE INDEX CONCURRENTLY` (di luar transaksi migrasi), set `lock_timeout`/`statement_timeout`. Bila gagal, tersisa indeks `INVALID` yang tetap membebani write: hapus lalu ulangi, atau `REINDEX INDEX CONCURRENTLY`.
- [ ] MySQL: tulis `ALGORITHM=INSTANT` (tanpa klausa `LOCK`) atau `ALGORITHM=INPLACE, LOCK=NONE` secara eksplisit agar gagal cepat, bukan diam-diam menyalin tabel.
- [ ] Rename/drop kolom/tabel: rilis terpisah setelah kode tidak lagi memakainya.
- [ ] Backfill: batch kecil, idempoten, dapat dilanjutkan, tidak dalam satu transaksi raksasa.
- [ ] Migrasi data terpisah dari migrasi skema.

### C. Keamanan Perubahan
- [ ] `down()` berfungsi atau ditandai irreversible + rencana pemulihan (backup/PITR diverifikasi).
- [ ] Tidak ada seed data sensitif/kredensial default di migrasi produksi.
- [ ] Migrasi tidak bergantung pada model aplikasi (gunakan SQL/schema builder murni).
- [ ] Urutan/timestamp migrasi tidak konflik antar branch.

- [ ] Backup terbukti bisa di-*restore* (tanggal uji terakhir dicatat) dan memenuhi RPO/RTO yang disepakati.
- [ ] Migrasi berisiko diuji pada salinan berukuran mirip produksi; catat durasi dan lock yang dipakai.
- [ ] Data pribadi punya masa simpan dan cara penghapusan, termasuk di backup dan log.

### D. MongoDB
- [ ] Skema divalidasi (`$jsonSchema`/Mongoose); array tidak tumbuh tak terbatas; indeks sesuai query; TTL index untuk data sementara; `_id` strategi jelas.
### E. Redis
- [ ] Namespace key `app:env:tenant:entity:id`; TTL wajib; tidak menyimpan data sumber-kebenaran tanpa persistensi; hindari big key; `SCAN` bukan `KEYS`; eviction policy sesuai.

## 2. Format Laporan
Format §7 AGENTS.md. Severity: **BLOCKER** (data loss, lock tabel panjang, tanpa jalur rollback pada data kritis) · **MAJOR** (indeks hilang pada query panas, drop langsung) · **MINOR** · **NIT**.
