---
name: test-backend-io
description: Activate this skill when writing, executing, or auditing backend API and service Input/Output (I/O) tests, validation gates (422), anti-IDOR isolation (403), concurrency/idempotency, transaction rollback, anti-N+1 query count assertions, and generating backend testability refactor reports across Laravel (PHP) and Node.js TypeScript (AdonisJS/Express).
---

# ⚙️ Skill: Backend I/O Testing, Transaction Verification & Refactor Analysis

Panduan operasional lintas-backend (Laravel/PHP & Node.js TypeScript AdonisJS/Express) untuk menguji kontrak Input/Output (I/O) secara dinamis, memverifikasi integritas transaksi, isolasi data, serta menghasilkan laporan analisis dan rekomendasi refactor berbasis bukti pengujian.

---

## 0. Protokol Eksekusi (Wajib)
1. **Identifikasi Stack & Runner:** Baca `CONTEXT.md` atau `composer.json` / `package.json` untuk menentukan test runner:
   - **Laravel / Modern PHP:** `php artisan test` atau `vendor/bin/pest` / `vendor/bin/phpunit` (gunakan `RefreshDatabase` / `DatabaseTransactions`).
   - **AdonisJS v6 (TypeScript):** `node ace test` (Japa runner + `@japa/api-client` + global database transaction).
   - **Express / Node.js (TypeScript):** `vitest run` atau `jest` (+ `supertest` & test database rollback).
2. **Zero Side-Effect Leakage:** Queue, Mail, Notification, Storage, dan HTTP eksternal wajib di-fake/mock (`Queue::fake()`, `Mail::fake()`, `Http::fake()`, `nock` / `MSW`).
3. **Strict Database Assertion:** Jangan hanya menguji status HTTP (`200`/`201`); wajib memverifikasi state akhir tabel database (`assertDatabaseHas`, `assertDatabaseMissing`, atau query count).

---

## 1. Matriks Vektor Uji Input/Output Backend (Wajib Diuji)

Setiap endpoint API, Action, atau Service mutasi wajib diuji terhadap **5 Kontrak I/O** berikut:

| # | Dimensi Uji | Input yang Disuntikkan (Test Vector) | Output yang Wajib Terbukti (Assertion) |
| :--- | :--- | :--- | :--- |
| **1** | **Validation Gate & Sanitization (`422` / Session Error)** | Suntikkan payload rusak: string angka ilmiah (`"1e5"`), nilai uang negatif/float (`-100`, `10.555`), field wajib kosong, payload XSS, dan *unpermitted field* (uji mass-assignment seperti `role: "admin"`, `tenant_id: 999`). | **REST/JSON API:** HTTP `422` dengan struktur error standar. **Inertia.js Web:** Redirect `302`/`303` + `assertSessionHasErrors()`. Pada kedua mode: field ilegal ditolak/diabaikan dan **0 baris database berubah**. |
| **2** | **Standard Response Envelope & No Data Leak** | Panggil endpoint pada skenario sukses (`200`/`201`), list, dan gagal (`400`/`401`/`403`/`404`/`405`/`422`/`429`/`500`), termasuk route tak dikenal & exception tak tertangani. | Body mematuhi **amplop baku AGENTS.md §4.5** (lihat Lampiran A): `success`, `code` **== HTTP status**, `message`, `data`, `meta.request_id`; error punya `error_code` + `errors[]`; list punya `meta.pagination`. **Tidak membocorkan** stack trace, SQL, `password`, `token`, atau kolom internal. |
| **3** | **Auth & Anti-IDOR Isolation (`401`/`403`/`404`)** | Login sebagai **User A (Tenant A)**, lalu kirim request `GET`/`PUT`/`DELETE` menggunakan `id` resource milik **User B (Tenant B)**, serta coba kirim request tanpa token. | Mengembalikan `401` (tanpa auth) dan `403`/`404` (lintas user/tenant); data milik User B di database **terbukti tidak berubah**. |
| **4** | **Idempotency, Concurrency & Monetary Precision** | (a) Kirim ulang request dengan `Idempotency-Key` sama; (b) kirim ≥ 2 request yang **benar-benar paralel** (koneksi DB terpisah) atas stok/saldo terbatas. Eksekusi berurutan hanya membuktikan idempotensi, bukan bebas *race condition*. Lalu uji perhitungan harga/diskon/pajak. | Saldo/stok tidak menjadi negatif; mutasi duplikat ditolak atau idempoten; hasil kalkulasi moneter akurat hingga satuan terkecil (integer sen / `decimal`, bebas selisih `float`). |
| **5** | **Transaction Rollback, After-Commit & Anti-N+1** | Paksa kegagalan (throw exception) pada langkah terakhir di dalam transaksi multi-tabel; serta uji endpoint list dengan 10+ record relasi. | Saat langkah terakhir gagal, mutasi langkah pertama **wajib ter-rollback 100%** dan **tidak ada job/email yang terkirim** (`Queue::assertNothingPushed`). Pada endpoint list, jumlah query DB tetap konstan (`assertQueryCount` / bebas N+1). |

---

## 2. Rubrik Analisis Testability & Trigger Refactor

Jika saat penulisan atau eksekusi test ditemukan kondisi di bawah ini, agen **wajib** mengeluarkan rekomendasi refactor pada laporan:

1. **Fat Controller (Logika Bisnis Terkunci di HTTP Layer):** Logika kalkulasi/transaksi ditulis langsung di dalam Controller/Route callback sehingga tidak bisa dites secara unit tanpa membangkitkan seluruh HTTP stack → **Refactor:** Ekstrak ke `Service` / `Action` class yang menerima DTO bertipe.
2. **Hardcoded External Dependency (Sulit Di-mock):** Memanggil SDK pihak ketiga, waktu statis (`now()` / `new Date()`), atau koneksi eksternal tanpa Dependency Injection / Interface → **Refactor:** Gunakan constructor injection / IoC container agar mudah di-swap dengan Fake saat testing.
3. **Plain-SELECT Inside Transaction / N+1 Loop:** Ditemukan query `SELECT` non-locking di dalam blok `DB::transaction` atau jumlah query membengkak seiring jumlah item (`N+1`) → **Refactor:** Pindahkan *non-locking read* ke luar transaksi; gunakan `with()` / `.preload()` / `whereIn()` dan *bulk insert/upsert*.
4. **Premature Side-Effects:** Job/Email/Event terpanggil meskipun transaksi sengaja digagalkan dalam test → **Refactor:** Tambahkan `->afterCommit()` / `ShouldDispatchAfterCommit` atau pindahkan dispatch ke luar blok transaksi setelah commit berhasil.

---

## 3. Format Laporan Standar (Backend I/O & Refactor Report)

Gunakan format ini di dalam bagian **Temuan** (AGENTS.md §7) untuk melaporkan hasil pengujian sekaligus menjadi referensi refactor bagi pengguna:

```markdown
Status I/O: PASS | FAIL | NEEDS REFACTOR
Stack & Runner: <Laravel-Pest/PHPUnit | Adonis-Japa | Node-Vitest> (<X> passed, <Y> failed)
Skor Testability: HIGH (Modular Service/Action) | MEDIUM | LOW (Fat Controller / Coupled)

### 1. Matriks Verifikasi I/O & Transaksi
- [PASS/FAIL] 1. Validation Gate & Mass-Assignment (422): <bukti input "1e5" / negatif / extra field ditolak>
- [PASS/FAIL] 2. Response Envelope & No Sensitive Leak: <bukti struktur JSON & tidak ada leak kolom/stacktrace>
- [PASS/FAIL] 3. Anti-IDOR & Tenant Isolation (401/403): <bukti akses lintas user/tenant terblokir>
- [PASS/FAIL] 4. Idempotency & Monetary Precision: <bukti stok/saldo aman & bebas float>
- [PASS/FAIL] 5. Transaction Rollback, After-Commit & Query Count: <bukti rollback bersih & X queries (0 N+1)>

### 2. Analisis & Rekomendasi Refactor
[PRIORITY: HIGH | MEDIUM | LOW] path/to/File.ext:LINE — <Judul Masalah>
  Gejala I/O: <mengapa test gagal, lambat, atau sulit di-mock>
  Akar Masalah: <Fat Controller / N+1 / missing afterCommit / IDOR>
  Rekomendasi Refactor:
  ```<lang>
  // Potongan kode perbaikan yang direkomendasikan
  ```
```


---

## Lampiran A: Contract Test Amplop API (Wajib, semua endpoint JSON)
**Amplop baku** (sumber: AGENTS.md §4.5):
```json
{ "success": true,  "code": 200, "message": "OK", "data": {}, "meta": { "request_id": "..", "timestamp": "..", "pagination": null } }
{ "success": false, "code": 422, "message": "Validation failed", "error_code": "VALIDATION_FAILED", "errors": [{ "field": "amount", "code": "INVALID_FORMAT", "message": ".." }], "data": null, "meta": { "request_id": ".." } }
```
Satu helper/schema bersama (JSON Schema/Zod/`assertJsonStructure`) dipakai di **semua** test API, bukan assertion ad-hoc per endpoint:
- [ ] `success` boolean, `code` integer **sama dengan** `response.status`, `message` string non-kosong.
- [ ] `success=true` ⇒ `code` 2xx, `data` ada (objek/array/`null`), tanpa `errors`/`error_code`.
- [ ] `success=false` ⇒ `code` 4xx/5xx, `error_code` UPPER_SNAKE, `errors` array, `data=null`.
- [ ] List: `data` array + `meta.pagination` (`page, per_page, total, total_pages` atau `next_cursor`); `per_page` dibatasi max.
- [ ] `meta.request_id` ada & sama dengan header `X-Request-Id`.
- [ ] Error framework (404 route, 405, 401, 403, 413, 429, 500) **tetap** memakai amplop (uji lewat handler terpusat); `500` tanpa stack trace.
- [ ] Header: `Content-Type: application/json; charset=utf-8`; `429` menyertakan `Retry-After`.
- [ ] Pengecualian (`204`, file, health, webhook, Inertia) hanya jika terdaftar di `CONTEXT.md`/Spec Brief.
- [ ] Kontrak publik selaras OpenAPI (`schemathesis`/`dredd`/`openapi-response-validator`) bila spesifikasi ada; perubahan breaking butuh versi baru.

## Lampiran B: Standar Industri Tambahan
- **Piramida:** unit (Service/Action, tanpa HTTP) → integration/API (DB nyata, rollback per test) → E2E sedikit. DB test memakai engine sama dengan produksi (service container Postgres/Redis/Mongo), bukan SQLite pengganti untuk fitur khusus engine.
- **Data:** factory/builder (bukan fixture statis), tiap test mandiri & paralel-aman; waktu (`Carbon::setTestNow`/fake timers), UUID, random di-fake.
- **MongoDB/Redis:** uji filter kepemilikan di setiap query, sanitasi operator (`{"$ne": null}` pada field login ditolak), TTL key, lock bertoken (tidak bisa dilepas pihak lain), `SCAN` bukan `KEYS`.
- **Auth:** token kedaluwarsa/dicabut ⇒ `401`; role kurang ⇒ `403`; rate limit login ⇒ `429`.
- **Queue/Job:** consumer idempoten (jalankan 2×, efek 1×); job membawa konteks tenant eksplisit.
- **Beban:** endpoint dengan target NFR (p95/RPS) diuji dengan k6/Artillery/Locust pada data berukuran realistis; laporkan p95, error rate, dan kondisi uji.
- **Kualitas test:** untuk aturan bisnis kritis gunakan *property-based* atau *mutation testing* (Infection/Stryker); coverage tinggi tanpa assertion bermakna bukan bukti.
- **Kegagalan pihak ketiga:** uji timeout, 5xx, respons rusak, dan respons ganda.
- **Bug fix = regression test** yang gagal sebelum perbaikan. Dilarang `skip`/`only`; flaky butuh tiket.
- **CI gate:** test + coverage threshold (≥ 80% domain/service) + lint + typecheck; laporan test sebagai artefak (lihat [`devops-ci-cd`](../devops-ci-cd/SKILL.md)). Keamanan lanjut: [`review-security`](../review-security/SKILL.md).
