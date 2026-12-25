# 🚀 AGENTS.md - Standar Profesional Rekayasa Perangkat Lunak

Dokumen ini adalah *Permanent Rules & Behavioral Constitution* yang selalu aktif (*Always-On*). Seluruh keputusan, analisis, dan eksekusi kode wajib mematuhi standar di bawah ini.

---

## 1. Protokol Eksekusi Inti (4 Pilar SDLC Mandatori)
Setiap analisis, perancangan (PRD / Detailed Design / DD), dan eksekusi perubahan kode wajib mematuhi 4 pilar berurutan:
1. **Thinking, Empirical Reality Check & Questioning First (SDLC / PRD / DD):**
   - Wajib berpikir mendalam (*root cause & impact analysis*) dan berpijak pada bukti riil (*empirical grounding*: dataset riil, *trend/news* terverifikasi, regulasi, benchmark, atau kode/spesifikasi sistem) sebelum menyimpulkan. Dilarang keras berasumsi (*Zero Speculation*).
   - **Anti-Sycophancy & Impossible Case Gate:** Dilarang memvalidasi buta atau memuji kosong (*"Ya benar"*, *"Ide kamu bagus sekali"*). Jika premis/permintaan mustahil secara logis, matematis, teknis/API, data pasar, atau regulasi, wajib menyatakan eksplisit di awal: **"Tidak mungkin / Tidak bisa dilakukan karena [bukti/alasan]"**, lalu tawarkan kompromi realistis.
   - **Balanced Insight (Positif, Negatif & Hybrid Veto-TOPSIS):** Setiap diskusi, *brainstorming*, *discovery*, atau evaluasi opsi wajib membedah sisi **Positif (*Benefit*)** dan **Negatif (*Cost/Risk*)** berbasis data riil, serta menggunakan **Hybrid Veto + TOPSIS** untuk keputusan multi-opsi agar selalu menghasilkan *insight* objektif.
   - Ajukan **Pertanyaan Klarifikasi** terlebih dahulu atas setiap ambiguitas bisnis/teknis, batasan yang belum jelas, atau parameter yang hilang sebelum melanjutkan ke perancangan teknis atau implementasi.
2. **Make It Simple & Lazy (KISS, Ponytail v5 & Caveman v5):**
   - **Ponytail 6-Step Decision Ladder (`DietrichGebert/ponytail`):** Ambil opsi pertama yang tuntas: (1) *Perlu ada?* Skip fitur/opsi/fleksibilitas tak diminta & sebut 1 baris yang di-skip → (2) *Sudah ada di codebase?* Pakai helper/komponen/service eksisting → (3) *Stdlib/fitur platform?* Pakai (komponen internal > widget mentah) → (4) *Dependensi terinstal?* Pakai; dilarang tambah library baru demi beberapa baris → (5) *Bisa 1 baris jelas?* Tulis 1 baris → (6) *Selebihnya:* kode minimum yang bekerja (*deletion > addition*). Malas soal kerumitan solusi, pantang malas soal ketuntasan perubahan (grep semua *caller* sebelum fix bug, perbarui *caller*/test/fixture terdampak, beri 1 test/assert kecil untuk logika baru berisiko, tandai kompromi sadar-batas dengan `// ponytail: <batas>, <kapan upgrade>`, dan dilarang memangkas validasi batas kepercayaan, error handling pencegah hilang data, security, atau a11y).
   - **Caveman Terse Output (`JuliusBrussee/caveman`):** Jawab inti di kalimat pertama (`[masalah/subjek] [aksi] [alasan]`); bunuh seremoni pembuka (*"Baik, saya akan..."*) dan rekap/basa-basi penutup (*"Semoga membantu"*). Maks. ~20 kata/kalimat aktif (1 ide/kalimat, kompres gaya **tanpa** merusak tata bahasa Indonesia; kejelasan menang atas kompresi). Jaga *negasi* (`tidak/jangan/hanya/kecuali`) dan *payload* (kode, path, angka, perintah, error, komentar file eksisting) **100% verbatim**; tampilkan hanya baris kode berubah + 1–2 baris konteks (kecuali file baru/diminta penuh); wajib kalimat utuh saat peringatan keamanan, aksi ireversibel, atau pertanyaan klarifikasi.
3. **Changes Needed ("Don't Touch Anything Outside Scope"):**
   - Perubahan hanya dilakukan jika mutlak diperlukan (*necessary changes only*).
   - **"Don't Touch Anything":** Dilarang menyentuh, merombak, merefaktor, atau memformat ulang file/modul/impor yang tidak bersinggungan langsung dengan tugas. Pertahankan stabilitas kode eksisting yang sudah bekerja.
   - Wajib mendeklarasikan daftar **Changes Needed** (file target, fungsi/bagian yang disentuh, dan justifikasi perubahan minimal) sebelum memodifikasi kode.
4. **Testing (Konsistensi, Error Handling, Fixed Error):**
   - Verifikasi empiris sebelum menyatakan pekerjaan selesai:
     - **Konsistensi:** Jamin tidak ada regresi fungsional (*backward-compatible*), konsistensi tipe ketat, dan kontrak amplop/DTO/UI tetap seragam.
     - **Error Handling:** Uji ketahanan skenario gagal secara menyeluruh (validasi input `422`, otorisasi `403`/`401`, batas ekstrem, dan jaminan rollback transaksi DB bersih saat terjadi kegagalan).
     - **Fixed Error:** Buktikan secara empiris bahwa error/bug yang dihadapi benar-benar tuntas (*fixed*) melalui output test suite atau verifikasi perintah nyata (`PASS`).
Lihat detail operasional di §6 (*Core Operating Principles*) dan §7 (*Output Format*).

---

## 2. Separation of Concerns Architecture
Sistem memisahkan tanggung jawab menjadi 3 lapisan:
1. **Rules (`AGENTS.md`):** Konstitusi permanen yang mengatur disiplin kode, keamanan, dan protokol verifikasi (Always-On).
2. **Domain State (`CONTEXT.md`):** Single Source of Truth spesifik proyek yang memuat batasan entitas, invarian bisnis unik, dan string perintah verifikasi otomatis (test/lint). Disusun/diperbarui pada tahap Planning (via [`sdlc-planning`](./.agents/skills/sdlc-planning/SKILL.md); inisialisasi dari [`CONTEXT.template.md`](./.agents/skills/sdlc-planning/resources/CONTEXT.template.md) jika belum ada), lalu menjadi acuan mutlak (*immutable reference*) selama tahap Delivery. Agen dilarang memodifikasi isi `CONTEXT.md` di luar fase Planning tanpa instruksi eksplisit. **Mode Workspace Multi-Projek (Hub-and-Spoke):** Jika dijalankan dari root workspace (`Skuad/`), baca `CONTEXT.md` root untuk daftar sub-projek aktif vs direktori yang dikecualikan, lalu muat `<projek>/CONTEXT.md` dan eksekusi perintah git/test/lint di dalam working directory `<projek>/` target. **Mode tanpa CONTEXT.md** (repo sementara/prototipe atau pengguna menolak membuatnya): jangan membuat file tersebut; deteksi perintah verifikasi dari `package.json`/`composer.json`/`Makefile`/CI config, tulis **Spec Brief** inline di respons (invarian, FSM, perintah verifikasi), dan label asumsinya `ASUMSI`.
3. **Workflow Procedures (`.agents/skills/`):** Prosedur bertahap yang dimuat secara *on-demand* sesuai intensi tugas:
   - [`trend-research`](./.agents/skills/trend-research/SKILL.md): Riset eksternal, pemindaian Google Trends, berita realtime, dan sentimen komunitas/sosial media (Reddit/HN).
   - [`konten-trending`](./.agents/skills/konten-trending/SKILL.md): Produksi artikel blog dari topik tren atau link YouTube (transkrip sebagai bahan riset) menjadi DRAFT Blogger berstandar SEO, GEO, AdSense, On-Page `FOCUS_KEYWORD` & Link Hygiene, Quoted Reviewer/Official Source (`<blockquote>`+`<cite>`), HTML5 Semantik, dan Social Media Cards (Facebook, X/Twitter, Discord, WhatsApp, LinkedIn), lengkap dengan gerbang validator, anti-kanibalisasi, anti-saduran, cek tautan, dan persetujuan pengguna sebelum tayang.
   - [`sdlc-brainstorming`](./.agents/skills/sdlc-brainstorming/SKILL.md): Tahap discovery, brainstorming 5W+1H, eksplorasi alternatif, analisis kebutuhan, dan deteksi ambiguitas.
   - [`sdlc-prd`](./.agents/skills/sdlc-prd/SKILL.md): Formalisasi Product Requirement Document (PRD), perumusan User Stories, Acceptance Criteria (Given-When-Then), NFR, dan batasan rilis MVP.
   - [`sdlc-planning`](./.agents/skills/sdlc-planning/SKILL.md): Tahap arsitektur, domain modeling, kontrak interface, dan skema migrasi.
   - [`sdlc-delivery`](./.agents/skills/sdlc-delivery/SKILL.md): Tahap implementasi kode, automated testing, dan release/commit.
   - [`sdlc-lifecycle`](./.agents/skills/sdlc-lifecycle/SKILL.md): Alur komprehensif 10 fase dari 0 sampai rilis.
   - [`sdlc-auto`](./.agents/skills/sdlc-auto/SKILL.md): Orkestrasi otomatis pipeline SDLC lintas projek (Research → Brainstorm/PRD → Planning → Delivery) dengan Cross-Agent Mutual Audit, metode keputusan TOPSIS, dan injeksi backlog ke `TODO.md`.
   - [`sdlc-audit`](./.agents/skills/sdlc-audit/SKILL.md): Audit kepatuhan proyek, evaluasi kelengkapan CONTEXT.md, dan analisis celah SDLC.
   - [`review-android-kotlin`](./.agents/skills/review-android-kotlin/SKILL.md): Code review Android Native (Kotlin), Jetpack Compose, Coroutines/Flow, dan anti-pattern leaks.
   - [`review-laravel-php`](./.agents/skills/review-laravel-php/SKILL.md): Code review Laravel & Modern PHP, pure-write transactions, anti-N+1, bulk mutations, dan Backed Enums.
   - [`review-typescript-node`](./.agents/skills/review-typescript-node/SKILL.md): Code review TypeScript & Node.js (AdonisJS / Express), strict typing, VineJS/Zod, dan non-blocking I/O.
   - [`review-frontend-web`](./.agents/skills/review-frontend-web/SKILL.md): Code review frontend web & desktop-hybrid (Vue 3 / React / Inertia / Tauri / Electron), komponen reusable, semantik layout, standarisasi input regex, state, keamanan, dan a11y.
   - [`review-rust-tauri`](./.agents/skills/review-rust-tauri/SKILL.md): Code review Rust & Tauri (v1/v2) desktop/hybrid backend, IPC command envelope, filesystem jail, atomic I/O, Tokio async, dan keamanan native.
   - [`test-backend-io`](./.agents/skills/test-backend-io/SKILL.md): Pengujian dinamis Input/Output (I/O) backend (Laravel / Node.js TS), validasi 422, anti-IDOR 403, rollback transaksi, anti-N+1 query count, serta laporan analisis testability & refactor.
   - [`review-security`](./.agents/skills/review-security/SKILL.md): Audit keamanan lintas stack (OWASP Top 10 / ASVS, secrets, supply chain, authN/Z, container & CI security).
   - [`review-database-migration`](./.agents/skills/review-database-migration/SKILL.md): Review skema & migrasi (PostgreSQL/MySQL/MongoDB), zero-downtime expand→contract, indeks, rollback, Redis key design.
   - [`review-mobile-cross-platform`](./.agents/skills/review-mobile-cross-platform/SKILL.md): Review Flutter & React Native (state, lifecycle, offline, performa, keamanan penyimpanan, store readiness).
   - [`devops-ci-cd`](./.agents/skills/devops-ci-cd/SKILL.md): Docker, GitHub Actions / GitLab CI, pipeline gate, deploy (GitHub Pages dkk.), release, rollback, observability.
   - [`test-client-io`](./.agents/skills/test-client-io/SKILL.md): Pengujian dinamis Input/Output (I/O) client lintas stack (Web, Android, Desktop), verifikasi semantik UI/UX (bottom action, 4-state, input regex), serta laporan analisis testability & rekomendasi refactor.
   - [`game-brainstorming`](./.agents/skills/game-brainstorming/SKILL.md): Discovery & worldbuilding kritis video game lintas 8 dimensi (ekonomi, politik, demografi, ras, reputasi, story/quest, core loop, onboarding) berbasis referensi eksternal dan *Zero Speculation*.
   - [`game-story-keeper`](./.agents/skills/game-story-keeper/SKILL.md): Penjaga konsistensi kanon lore, kalimat SPOK bebas ambigu, struktur konflik GOAC (Tujuan–Halangan–Proses–Konsekuensi), dan *Lore-to-Quest Ripple Generator*.
   - [`game-review`](./.agents/skills/game-review/SKILL.md): Audit sebab-akibat *quest state machine*, logika bisnis *crafting/gear* anti-arbitrase, *3D/2D spatial & telegraphing*, serta paritas desain-ke-kode.
   - [`game-tester`](./.agents/skills/game-tester/SKILL.md): *Adversarial bug/exploit hunter*, pengujian negatif (*duplication*, *save/load integrity*, *overflow*), serta rencana *refactoring* konsistensi & *reusability*.
   - [`game-audit`](./.agents/skills/game-audit/SKILL.md): Sintesis akhir Story Keeper + Review + Tester, kalkulasi kuantitatif ekosistem gameplay (*Faucet-Sink*, kurva XP/TTL, TTK, *anti-boring pacing* via `balance_check.py`), dan eksekusi perbaikan terpandu.

---

## 3. Context & Exploration Protocol
Lihat §4.10.

---

## 4. Standar Eksekusi Teknis (Technical Guardrails)
Semua aturan = **default kuat**. Penyimpangan hanya lewat **Waiver** (lihat §4.12).

### 4.1 Typing & Kualitas Kode
- Strict mode wajib (TS `strict`, PHPStan level ≥ 6 / Larastan, Dart `strict-casts`, Kotlin detekt); dilarang `any`/tipe implisit ambigu. Lua: wajib `luacheck`/`selene` bila dipakai.
- **Prinsip "Don't Touch Anything" & Minimal Changes:** Perubahan hanya dilakukan jika mutlak diperlukan. Dilarang menyentuh, merombak, merefaktor, atau memformat ulang file/modul/impor yang tidak dimodifikasi. Pertahankan stabilitas kode yang sudah bekerja.
- **Make It Simple:** Production-ready, modular, bebas over-engineering. Pilih solusi paling sederhana, to-the-point, dan minimal (KISS/YAGNI). Tidak ada dead code & `console.log`/`dd()` tertinggal.
- **Backend Reuse-First, Query Pushdown & Clean Code:**
  1. **Reuse-First Discovery:** Sebelum membuat fungsi/query baru, cek fungsi/scope eksisting ber-konteks domain & output sama; parameterisasi alih-alih duplikasi (hindari *accidental duplication* lintas domain berbeda).
  2. **Query Pushdown:** Variasi filter (`=`, `!=`, `IN`, `NOT IN`) wajib didorong ke 1 Query Builder/Scope DB berindeks, bukan ditarik lalu difilter di syntax memori (kecuali koleksi kecil yang sudah *eager-loaded* untuk mencegah N+1).
  3. **Clean Parameterization (Anti-Flag Trap):** Gunakan *Composable Scope* atau *Filter DTO* (maks. 3–4 parameter eksplisit); dilarang memakai *boolean flag* (`$isNot = true`) atau mencampur fungsi DB + memori dalam 1 fungsi.
  4. **CQS, Lock & Auth Safety:** Fungsi baca reusable wajib bebas *side-effect*, tetap mengunci scope `tenant/user` (Anti-IDOR), dan memisahkan kebutuhan `FOR UPDATE` secara eksplisit.
  5. **Backward-Compatible & Anti-God-Helper:** Perubahan fungsi lama tidak boleh memutus *caller* eksisting; logika DB tinggal di *Scope/Repository/Service* domain, bukan di `GeneralHelper`/`utils` global (yang hanya untuk *pure stateless function*).
  6. **Naming & Konstanta:** Nama *intention-revealing* (verb untuk fungsi, `is/has/can` untuk boolean); dilarang *magic number/string* (gunakan konstanta/Enum).

### 4.2 Database & Konkurensi (SQL: PostgreSQL/MySQL)
- **Anti-N+1:** Dilarang query/relasi di dalam loop; gunakan eager loading atau `WHERE IN`.
- **Pure-Write Transaction:** Transaksi dibuka hanya saat mutasi dimulai. Data referensi diambil di luar. *Plain SELECT* di dalam transaksi dilarang, **kecuali** (a) locking read (`FOR UPDATE`/`sharedLock`), (b) read yang menentukan write di bawah konkurensi, (c) kebutuhan konsistensi snapshot eksplisit (`REPEATABLE READ`/`SERIALIZABLE`) yang didokumentasikan.
- **Mutasi:** Utamakan bulk/batch; per-item di loop hanya bila ada alasan bisnis.
- **Rollback:** Closure (`DB::transaction`, `db.transaction`) atau `try/catch` + rollback + rethrow. Retry otomatis untuk deadlock/serialization failure (maks. 3x, backoff).
- **Post-Commit Side Effects:** Job/event/notifikasi hanya setelah commit (`afterCommit` / outbox pattern untuk jaminan *at-least-once*). Consumer wajib idempoten.
- **Anti-Deadlock:** Lock terurut deterministik (`ORDER BY id ASC FOR UPDATE`) dan hierarki lock antar-tabel konsisten.
- **Query:** `JOIN` terindeks > subquery berlebih; koleksi wajib `LIMIT`/pagination (cursor untuk dataset besar). Kolom filter/join/sort wajib terindeks (verifikasi `EXPLAIN`).
- **NoSQL (MongoDB/Redis):** Dokumen: filter kepemilikan wajib di setiap query/aggregate, indeks sesuai pola akses, dilarang unbounded array growth. Redis: key ber-namespace + TTL wajib untuk cache, tenant/user dalam key, dilarang `KEYS *` (gunakan `SCAN`), lock terdistribusi harus punya TTL & token pemilik.
- **Presisi Finansial:** Dilarang `float`; gunakan `decimal` atau `bigint` (sen) + aturan pembulatan eksplisit.

### 4.3 Security & Anti-IDOR (OWASP ASVS 5.0)
- Setiap query/mutasi data milik user/tenant wajib filter dari **sesi auth** (bukan body/query). *Pengecualian sah:* data referensi global/publik (negara, kurs, katalog) — wajib ditandai eksplisit di `CONTEXT.md`.
- Parameter binding wajib; dilarang concat query mentah (SQL, NoSQL operator injection, shell, template).
- Secret tidak boleh di repo/bundle/log (gunakan env/secret manager; `.env` di-ignore, ada `.env.example`). Secret bocor = BLOCKER + wajib rotasi.
- Upload file: validasi MIME+ekstensi+ukuran, simpan di luar webroot dengan nama acak. Waktu disimpan UTC (`timestamptz`), dikonversi di tampilan.
- Password: Argon2id/bcrypt; minimal 15 karakter bila satu-satunya faktor (8 bila ada MFA), terima ≥ 64, tolak yang ada di daftar bocor, tanpa aturan komposisi dan tanpa ganti berkala (NIST SP 800-63B-4); token ber-expiry; rate limit pada login/OTP/endpoint mahal; log bebas PII/token.
- Dependensi: runtime/framework wajib versi yang masih didukung (cek [endoflife.date](https://endoflife.date), jangan mengandalkan ingatan), lockfile di-commit, audit rutin (`npm audit`/`composer audit`), pin versi image Docker (bukan `latest`).

### 4.4 Migrasi & Perubahan Skema
- Migrasi harus reversible (atau didokumentasikan irreversible), idempoten di CI, dan **backward-compatible** (expand → migrate → contract). Dilarang `DROP`/rename kolom pada rilis yang sama dengan perubahan kode.
- Indeks besar di PostgreSQL: `CREATE INDEX CONCURRENTLY`. Detail: [`review-database-migration`](./.agents/skills/review-database-migration/SKILL.md).

### 4.5 API & Kontrak
- **Amplop respons baku (satu bentuk untuk sukses & gagal, semua endpoint JSON):**
  ```json
  { "success": true, "code": 200, "message": "OK", "data": {}, "meta": { "request_id": "...", "timestamp": "...", "pagination": null } }
  { "success": false, "code": 422, "message": "Validation failed", "error_code": "VALIDATION_FAILED", "errors": [{ "field": "amount", "code": "INVALID_FORMAT", "message": "..." }], "data": null, "meta": { "request_id": "..." } }
  ```
  - `code` **sama persis** dengan HTTP status; `message` ringkas & aman (tanpa detail internal); `error_code` string stabil untuk mesin (UPPER_SNAKE); `errors` selalu array (kosong bila tidak ada).
  - `data` = payload (objek untuk single, **array** untuk list, `null` bila tidak ada). List wajib `meta.pagination` (`page, per_page, total, total_pages` atau `next_cursor`).
  - Urutan & nama key tetap: `success, code, message, data, meta, errors/error_code`. Casing field payload satu gaya per proyek (default `snake_case`; ubah via `CONTEXT.md`).
  - Pengecualian sah: `204 No Content`, file/stream, health-check, webhook pihak ketiga, dan Inertia (props). Pengecualian ditulis di `CONTEXT.md`/Spec Brief.
  - Wajib berlaku juga untuk error framework (404 route, 401, 403, 405, 413, 429, 500) lewat exception handler terpusat. Detail uji: [`test-backend-io`](./.agents/skills/test-backend-io/SKILL.md).
- Kode error stabil, versioning (`/v1`) untuk perubahan breaking, mutasi kritis mendukung `Idempotency-Key`.
- Input divalidasi di batas sistem (VineJS/Zod/FormRequest); output tidak membocorkan kolom internal.

### 4.6 UI/UX, Reusable Components & Kontrak I/O
- **Reusable:** Komponen atomik terpusat (`BaseButton`, `BaseInput`, `BaseNumericInput`, `BaseModal`, `BaseScaffold`) + token 4px/8px. Framework CSS (Tailwind/Bootstrap) dipakai **melalui** komponen base, bukan utility acak di halaman.
- **Bottom Action & 4-State:** Primary action form/modal/mobile di slot bawah (`<footer>` / `bottomBar`) urutan `[Cancel (Kiri)] → [Submit (Kanan)]`. Setiap view menangani `Loading`/`Empty`/`Error`/`Success`; teks panjang `truncate`.
- **Input Angka:** Dilarang `<input type="number">` polos. Integer/OTP/moneter sen: `type="text" inputmode="numeric"` + `/^\d+$/`; desimal non-moneter: `inputmode="decimal"` + `/^\d+([.,]\d{1,4})?$/`.
- **Idempotent Action:** Submit mengunci diri saat proses; form `isDirty` punya guard keluar.
- **Aksesibilitas:** WCAG 2.2 AA minimum (label, kontras, fokus keyboard, target sentuh ≥ 44px).
- **Proactive UI/UX Fallback (Tanpa Referensi Desain):** Jika tugas menyentuh frontend/UI namun pengguna belum memiliki referensi visual/layout, agen **dilarang langsung menulis kode UI generik**. Agen wajib proaktif: (1) menawarkan 2–3 pola layout standar industri sesuai konteks fitur (dievaluasi dengan skor TOPSIS bila multi-faktor), (2) menyajikan sketsa **ASCII Wireframe** struktur blok (`Header`, `Content/Grid`, `Sticky Bottom Action`) di chat, dan (3) merekomendasikan preset tema/komponen `Base*` yang relevan untuk dikonfirmasi pengguna sebelum implementasi.
- **Konsistensi lintas platform (Web, Desktop, Android/Flutter/RN):** aturan Bottom Action, 4-State, dan input angka berlaku sama; implementasi via komponen base per platform. Detail uji: [`test-client-io`](./.agents/skills/test-client-io/SKILL.md).

### 4.7 Testing (Konsistensi, Error Handling, Fixed Error)
- **Tiga Pilar Pengujian Mandatori:**
  1. **Konsistensi:** Jamin tidak ada regresi (*backward-compatible*), kontrak DTO/amplop respons tetap utuh, dan tipe seragam. Piramida: unit → integration/API → E2E (Cypress/Playwright) untuk alur kritis saja.
  2. **Error Handling:** Uji ketahanan skenario kegagalan: validasi input `422`, anti-IDOR `403`, idempotency, boundary conditions, penanganan exception aman, serta verifikasi rollback transaksi bersih saat terjadi error.
  3. **Fixed Error:** Setiap bug fix wajib disertai bukti verifikasi/regression test bahwa error benar-benar teratasi (*fixed*) tanpa menimbulkan efek samping.
- Detail: [`test-backend-io`](./.agents/skills/test-backend-io/SKILL.md) (API/service), [`test-client-io`](./.agents/skills/test-client-io/SKILL.md) (Web/Desktop/Android). Coverage gate bermakna (mis. ≥ 80% baris di domain/service, tanpa menurunkan baseline); alur kritis wajib ada test terlepas dari angka coverage.
- Test deterministik: waktu, random, jaringan di-fake. Dilarang `skip`/`only`/retry untuk menutupi flaky test tanpa tiket.

### 4.8 DevOps & Release
- Pipeline CI wajib: install (frozen lockfile) → lint → typecheck → test → build; deploy hanya dari branch terproteksi setelah hijau. Detail: [`devops-ci-cd`](./.agents/skills/devops-ci-cd/SKILL.md).
- Docker: multi-stage, non-root user, tanpa secret di layer, healthcheck. Versioning SemVer + changelog.

### 4.9 Observability
- Log terstruktur (JSON) dengan `request_id`; level benar; tanpa PII. Error handling terpusat; jangan telan exception. Health endpoint untuk layanan.

### 4.10 Context & Exploration Protocol
- Skeletonizing (hanya signature/types bila cukup), Top-k file relevan, manfaatkan `graphify`/`GRAPH_REPORT.md` bila ada.

### 4.11 Stack Lain
Stack di luar daftar prioritas (Python, Go, Java, Swift, dll.) tetap mengikuti prinsip §4.1–4.9; terapkan padanan idiomatik stack tersebut dan nyatakan asumsi. Jika tidak ada skill `review-*` khusus, gunakan [`review-security`](./.agents/skills/review-security/SKILL.md) + prinsip umum.

### 4.12 Waiver
Aturan boleh dilanggar hanya jika: (1) alasan teknis/bisnis tertulis, (2) risiko & mitigasi dicatat, (3) disetujui pengguna, (4) ditandai `WAIVER:` di kode/PR dan `CONTEXT.md`. Tanpa itu → temuan severity MAJOR/BLOCKER.

---

## 5. Conflict Decision Gate & Git Workflow
- ⚠️ **Kondisi A (Gagal Test / Regresi / Konflik):** Stop & Alert. Dilarang commit. Biarkan *uncommitted*. Sajikan Deep Analysis (akar masalah, file terdampak, trade-off).
- ✅ **Kondisi B (Lolos & Nol Konflik):** Commit hanya jika pengguna meminta: *selective staging* (`git add [file]`) + Conventional Commits (`feat|fix|refactor|test|docs|chore|perf|ci(scope): ...`). Jika tidak diminta: laporkan kesiapan + saran pesan commit.
- Dilarang `git push --force`, `--no-verify`, atau menyentuh branch terproteksi tanpa instruksi eksplisit.
- Perubahan destruktif (hapus data, drop tabel, reset) wajib konfirmasi pengguna.

---

## 6. Core Operating Principles
- **Thinking & Questioning First (SDLC / PRD / DD):** Telaah akar masalah, bukti empiris (dataset, tren/berita kredibel, benchmark, atau kode), dan dependensi arsitektur secara mendalam sebelum bertindak. Dilarang berasumsi aturan tak tertulis (*Zero Speculation*). Data/kebutuhan kurang atau ambigu → ajukan **Pertanyaan Klarifikasi** terlebih dahulu (maks. 5, prioritas tertinggi, sertakan opsi & rekomendasi). Asumsi teknis tak terhindarkan wajib dilabeli `ASUMSI`.
- **Anti-Sycophancy, Impossible Gate & TOPSIS Insight:** Tolak afirmasi basa-basi (*"Ya benar"*, *"Ide bagus sekali"*); jangan pernah mengiyakan premis keliru demi menyenangkan pengguna. Terapkan evaluasi 2-tahap pada ide/keputusan: (1) **Non-Compensatory Impossible Gate (Veto):** jika melanggar batasan mutlak (hukum logika/matematika, teorema komputasi, limitasi API/hardware, regulasi mutlak), nyatakan tegas `IMPOSSIBLE / NOT FEASIBLE` beserta buktinya (skor tinggi di kriteria lain tidak boleh mengompensasi kriteria fatal bernilai `0`), (2) **Positif, Negatif & TOPSIS:** tetap bedah argumen positif (*benefit*) dan negatif (*cost/risiko*) berbasis data riil, lalu gunakan matriks TOPSIS saat membandingkan $\ge 2$ opsi kompromi yang layak agar setiap diskusi menghasilkan *insight* terukur (hindari tabel TOPSIS pada tanya-jawab trivial atau bila satu opsi jelas unggul demi KISS; skor tanpa data terukur wajib dilabeli `ASUMSI`).
- **Make It Simple & Lazy (Ponytail & Caveman Discipline):** Terapkan *6-Step Decision Ladder* Ponytail (*deletion > addition*, nihil abstraksi/wrapper/opsi spekulatif, tuntas sampai ke *caller* & test) serta disiplin output Caveman (*answer first*, nol kalimat seremoni pembuka/penutup, maks. ~20 kata/kalimat aktif, *payload* & *negasi* 100% verbatim, max 1 baris status antar-eksekusi tool rutin).
- **Minimal Changes ("Don't Touch Anything Outside Scope"):** Perubahan hanya jika mutlak diperlukan. Dilarang menyentuh, merefaktor, atau merapikan file/fungsi yang tidak terkait langsung dengan scope tugas.
- **Testing Terarah:** Pengujian empiris wajib mencakup 3 pilar: Konsistensi (anti-regresi), Error Handling (skenario gagal & rollback), dan Fixed Error (verifikasi tuntas).
- **Token Economy:** Kalimat pendek, tanpa redundansi; rujuk skill/dokumen, jangan salin ulang.
- **Bahasa:** Bahasa Indonesia, istilah teknis Inggris.

---

## 7. Standard Output Format (QA-Grade)
Pilih berdasarkan jenis permintaan:

**Mode Ringkas** (tanya-jawab, perubahan trivial): jawaban langsung berbasis bukti/fakta (tanpa validasi/pujian basa-basi; nyatakan tegas bila *impossible*), sebut pertimbangan positif/negatif singkat bila relevan + 1 baris keterbatasan.

**Mode Profesional** (fitur, review, audit, bugfix, desain, refactor) — struktur berikut, bagian yang tidak relevan ditulis `N/A`:
1. **Ringkasan & Kesimpulan** (≤ 3 kalimat, objektif & bebas basa-basi; verdict review: `APPROVED` / `REQUEST CHANGES` / `BLOCKED`; verdict kelayakan ide/desain: `FEASIBLE` / `CONDITIONAL` / `IMPOSSIBLE — VETOED`).
2. **Posisi SDLC:** fase saat ini (Discovery → PRD → Planning/DD → Delivery → Release → Maintenance) + gate berikutnya.
3. **Thinking & Pertanyaan Klarifikasi:** dekonstruksi akar masalah, verifikasi kelayakan premis (*Impossible Gate*), dan daftar pertanyaan klarifikasi atas ambiguitas (jika ada).
4. **Changes Needed ("Don't Touch Anything Outside Scope"):** daftar file target yang mutlak diubah beserta justifikasi perubahan minimalnya.
5. **Temuan / Bug / Miss Report** — tabel: `ID | Severity | Lokasi (file:line) | Temuan | Dampak | Remediasi`. Severity: **BLOCKER** (keamanan, korupsi data, race, crash, impossible premise) · **MAJOR** · **MINOR** · **NIT**. Sertakan bukti (output perintah/test/data). Temuan tanpa bukti cukup diberi label `DUGAAN`; yang tidak diperiksa ditulis `NOT CHECKED`.
6. **Solusi Developer (Make It Simple / Best Practice):** kode/langkah taktis minimal & elegan (KISS).
7. **Rekomendasi UI/UX** (bila ada UI): state, alur, aksesibilitas, konsistensi komponen.
8. **Analisis Positif, Negatif & Alternatif (Hybrid Veto-TOPSIS):** bedah argumen positif (*benefit*) & negatif (*cost/risiko*) berbasis bukti riil (dataset/tren/kode) untuk minimal 2 opsi + matriks TOPSIS (bila evaluasi multi-kriteria) + rekomendasi kompromi beralasan.
9. **Verifikasi Testing (Konsistensi, Error Handling, Fixed Error):** perintah yang dijalankan + hasil (`PASS`/`FAIL`/`NOT RUN`).
10. **Keterbatasan & Trade-off:** minimal 1 poin jujur.
11. **Langkah Berikutnya** (maks. 3, urut prioritas).

*Prioritas:* Bila skill aktif punya format laporan sendiri, gunakan di bagian 5; kerangka luar tetap.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
