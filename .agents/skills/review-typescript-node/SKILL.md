---
name: review-typescript-node
description: Activate this skill when reviewing, auditing, or inspecting backend TypeScript/JavaScript Node.js applications (AdonisJS v6, Express.js), ORMs (Lucid, Prisma, TypeORM), and async APIs.
---

# 🌐 Skill: Code Review TypeScript / JavaScript Node.js (AdonisJS & Express)

## 0. Protokol Review (Wajib)
1. **Scope:** Review hanya diff (`git diff <base>...HEAD`) atau file yang disebut user. Jika tidak jelas, tanyakan.
2. **Tooling dulu:** Jalankan perintah di `CONTEXT.md` (default: `tsc --noEmit`, `eslint .` / `biome check`, test runner `node ace test` / `vitest` / `jest`).
3. **Bukti:** Setiap temuan wajib `file:line`.
4. **Identifikasi framework:** Terapkan kolom yang sesuai (AdonisJS v6 vs Express).

---

## 1. Rubrik Pemeriksaan

### A. Type Safety
- [ ] `strict: true`; rekomendasi `noUncheckedIndexedAccess`. Dilarang `any` dan `as unknown as T` tanpa type guard.
- [ ] `catch (e: unknown)` + narrowing; dilarang asumsi `e.message`.
- [ ] Proyek JS murni: aktifkan `checkJs` + JSDoc, atau tandai sebagai risiko.
- [ ] **Validasi runtime:** AdonisJS → **VineJS** (`request.validateUsing`); Express → **Zod**. Tipe TS tidak berlaku saat runtime.

### B. Async & Event Loop
- [ ] Tidak ada API sinkron pemblokir di jalur request (`*Sync`, crypto berat, `JSON.parse` payload raksasa). CPU berat → `worker_threads`/queue.
- [ ] Tidak ada *floating promise* (aktifkan `@typescript-eslint/no-floating-promises`).
- [ ] Paralel independen: `Promise.all` / `Promise.allSettled`; dilarang `await` berurutan di loop jika tidak saling bergantung.
- [ ] **Express 4:** handler async wajib dibungkus/forward ke `next(err)`. Express 5 & AdonisJS menangani rejection secara native.

- [ ] **Batas waktu:** setiap panggilan keluar punya timeout (`AbortSignal.timeout()`); retry terbatas dengan backoff + jitter hanya untuk operasi idempoten; paralelisme dibatasi (bukan `Promise.all` atas ribuan item).
- [ ] Stream/file besar memakai `pipeline()` agar *backpressure* dan error tertangani.

### C. Database & Transaksi
- [ ] **Read di Transaksi:** Dilarang *non-locking read* di dalam transaksi; locking read (`forUpdate()` / `SELECT ... FOR UPDATE`) dan read penentu write diizinkan.
- [ ] **Anti-N+1:** Lucid `.preload()` / Prisma `include` / TypeORM `relations`. Dilarang query ORM di dalam `for`/`map`.
- [ ] **Bulk:** `createMany` / `updateOrCreateMany` (Lucid), `createMany` (Prisma), kecuali logika per-baris mewajibkan serial.
- [ ] **Rollback:**
  - Utamakan *managed transaction*: Lucid `db.transaction(async (trx) => ...)`, Prisma interactive `$transaction(async (tx) => ...)` → auto-rollback.
  - Transaksi manual wajib `try { ... await trx.commit() } catch (e) { await trx.rollback(); throw e }`.
- [ ] **Bounded Query:** Pagination wajib (`.paginate()`, `take/skip`, cursor).
- [ ] Side effect (email/queue) dijalankan setelah commit.

### D. Arsitektur
- [ ] Controller tipis → Service/Action → Model/Repository. Dilarang query DB langsung di route callback Express.
- [ ] Dependency via IoC (Adonis `@inject()`) / constructor injection.
- [ ] Konfigurasi via env tervalidasi (Adonis `start/env.ts`, Express: Zod env schema).
- [ ] **Reuse-First & Clean Code (AGENTS.md §4.1):** Query/filter ber-konteks sama memakai Composable Scope / Filter DTO (tanpa *boolean flag*, tanpa filter in-memory pada tabel, tanpa menaruh query DB di `utils.js` global).

### E. Keamanan (OWASP)
| Kontrol | AdonisJS v6 | Express |
|---|---|---|
| Security headers / CSRF | `@adonisjs/shield` | `helmet` (+ csrf untuk cookie session) |
| CORS | `@adonisjs/cors` (whitelist) | `cors` (whitelist, bukan `*` untuk API ter-auth) |
| Rate limit | `@adonisjs/limiter` | `express-rate-limit` |
| Otorisasi | `@adonisjs/bouncer` | middleware/policy eksplisit |
- [ ] Query dibatasi kepemilikan (user/tenant dari auth context, bukan body).
- [ ] Dilarang string-concat SQL; gunakan binding.
- [ ] Ukuran body dibatasi; merge objek dari input menolak `__proto__`/`constructor` (*prototype pollution*); regex atas input bebas *ReDoS*.
- [ ] Produksi memakai Node.js LTS yang masih didukung ([endoflife.date](https://endoflife.date/nodejs)); versi dikunci di `engines`/`.nvmrc`/image.
- [ ] Error response tanpa stack trace di produksi; format seragam amplop baku AGENTS.md §4.5 (`success, code, message, data, meta`, error: `error_code`, `errors[]`).
- [ ] Tidak ada secret di kode; upload divalidasi tipe & ukuran; tidak ada SSRF dari URL input user tanpa allowlist; log bebas PII/token.

### F. Testing
- [ ] Endpoint dan Service/Action yang berubah memiliki pengujian kontrak I/O (validasi `422`, anti-IDOR `403`, rollback transaksi, dan query count anti-N+1) sesuai standar [`test-backend-io`](../test-backend-io/SKILL.md).

---

## 2. Format Laporan
```
Status: APPROVED | REQUEST CHANGES | BLOCKED
Tooling: <hasil tsc / eslint / test>
Ringkasan: BLOCKER x · MAJOR x · MINOR x · NIT x

[SEVERITY] path/file.ts:LINE — Masalah
  Alasan: dampak
  Perbaikan: potongan kode
```
Severity: **BLOCKER** (keamanan, korupsi data, race) · **MAJOR** (N+1, floating promise, missing validation) · **MINOR** (typing, maintainability) · **NIT** (gaya).

---

## 3. Lampiran: MongoDB, Redis & Ops
- **MongoDB (Mongoose/native):** filter kepemilikan di setiap `find/update/aggregate`; sanitasi operator (`$ne`, `$where`) dari input (validasi skema, `mongo-sanitize`); `lean()` untuk read-only; `limit` + indeks sesuai; transaksi multi-dokumen hanya pada replica set; cegah array tak terbatas.
- **Redis:** key ber-namespace + TTL; lock `SET key token NX PX ttl` + release atomik (Lua) berbasis token; rate limit via atomic `INCR`/`EXPIRE`; koneksi singleton dengan error handler; cache stampede dimitigasi.
- **Lua (Redis/OpenResty/Nginx):** script atomik, tanpa loop tak terbatas, `KEYS` dilarang, argumen via `KEYS/ARGV` (bukan string concat).
- **Operasional:** graceful shutdown (`SIGTERM`, tutup server/DB/queue), unhandled rejection ditangani, health endpoint, log JSON + `request_id`. Keamanan: [`review-security`](../review-security/SKILL.md); skema: [`review-database-migration`](../review-database-migration/SKILL.md); pipeline: [`devops-ci-cd`](../devops-ci-cd/SKILL.md).
