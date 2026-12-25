---
name: review-security
description: Activate this skill when auditing application security across any stack - OWASP Top 10 / ASVS, authN/authZ, secrets, injection, supply chain, Docker/CI security, and data privacy. Use as the fallback reviewer for stacks without a dedicated review-* skill.
---

# 🛡️ Skill: Security Review (Lintas Stack)

Skill ini memegang **kontrol keamanan lintas stack**. Review stack-spesifik (`review-*`) merujuk ke sini, bukan menduplikasi.

## 0. Protokol
1. Tentukan scope (diff/modul/repo) & trust boundary (browser, API, DB, queue, pihak ketiga). Jika tidak jelas, tanyakan.
2. Jalankan tooling dari `CONTEXT.md`, lalu SCA/secret scan bila tersedia: `npm audit` / `composer audit` / `pip-audit`, `gitleaks`, `trivy` (image), `semgrep`.
3. Setiap temuan wajib `file:line` + bukti. Dimensi tak diperiksa = **NOT CHECKED**.

## 1. Checklist (OWASP Top 10:2025 → ASVS)
- [ ] **A01 Access Control:** otorisasi per aksi di server; filter tenant/user dari sesi; deny-by-default; anti-IDOR; CORS whitelist. Termasuk **SSRF**: URL input user divalidasi allowlist; blokir IP internal/metadata.
- [ ] **A02 Security Misconfiguration:** debug off di produksi, security headers (`helmet`/`shield`), error tanpa stack trace, port/service tak perlu tertutup, Redis/Mongo/Postgres tidak terbuka publik & berautentikasi.
- [ ] **A03 Software Supply Chain:** lockfile, audit CVE, `actions` pihak ketiga di-pin ke SHA, tidak ada dependensi abandoned, image Docker di-pin.
- [ ] **A04 Cryptographic Failures:** TLS wajib; password Argon2id/bcrypt; tidak ada MD5/SHA1 untuk keamanan; kunci dari secret manager; cookie `HttpOnly; Secure; SameSite`.
- [ ] **A05 Injection:** parameter binding (SQL), sanitasi operator NoSQL (`$where`, `$ne` dari input), tanpa `exec`/`eval` dari input, template aman, output encoding (XSS), CSP.
- [ ] **A06 Insecure Design:** rate limit, lockout, idempotency, batas ukuran/jumlah, threat model untuk fitur sensitif (uang, auth).
- [ ] **A07 AuthN:** sesi/token expiry & rotasi, refresh token revocable, MFA untuk admin, tidak ada user enumeration, reset password token sekali pakai.
- [ ] **A08 Integritas Software & Data:** verifikasi webhook (HMAC), pipeline CI least-privilege, tidak ada deserialisasi tak tepercaya.
- [ ] **A09 Logging & Alerting:** audit trail aksi sensitif, log bebas PII/token, alert untuk anomali.
- [ ] **A10 Penanganan Kondisi Abnormal:** gagal secara tertutup (*fail closed*), exception tidak ditelan, transaksi parsial di-rollback, timeout & input tak lengkap ditangani.
- [ ] **Upload:** validasi MIME+ekstensi+ukuran, simpan di luar webroot, nama acak.
- [ ] **Secrets:** tidak ada di repo/history/bundle/image layer; `.env` di-ignore; ada rotasi.
- [ ] **Privasi:** minimisasi data PII, enkripsi at-rest untuk data sensitif, kebijakan retensi/hapus (UU PDP / GDPR bila relevan).
- [ ] **CI/CD & Container:** secret via CI secret store, token `permissions:` minimal, container non-root, tanpa `--privileged`.

### Tambahan sesuai jenis sistem
- [ ] **API (OWASP API Security Top 10 2023):** otorisasi per objek (API1), per properti (API3: field yang boleh dibaca/diubah), dan per fungsi (API5); batas konsumsi sumber daya (API4); alur bisnis sensitif tahan otomatisasi (API6); inventaris endpoint & versi lama (API9).
- [ ] **Fitur AI/LLM (OWASP LLM Top 10 2025):** teks dari web/pengguna/dokumen diperlakukan sebagai data, bukan instruksi (*prompt injection*); output model divalidasi sebelum dipakai di SQL/HTML/shell; tool ber-hak minimal dan aksi berdampak butuh persetujuan manusia; tidak ada secret di prompt; batas token/biaya per pengguna.
- [ ] **Rilis:** SBOM dibuat di CI dan artefak punya *provenance* (SLSA Build) bila didistribusikan ke publik.
- [ ] **Insiden data pribadi (UU 27/2022):** ada prosedur pemberitahuan tertulis paling lambat 3×24 jam; pemrosesan berisiko tinggi (mis. data kesehatan) punya penilaian dampak. Interpretasi hukum dikonfirmasi ke ahli.

## 2. Format Laporan
Gunakan format §7 AGENTS.md (Temuan Report). Severity: **BLOCKER** (RCE, auth bypass, IDOR, secret bocor, SQLi) · **MAJOR** (XSS, CSRF, misconfig kritis, tanpa rate limit di auth) · **MINOR** · **NIT**. Sertakan referensi CWE/OWASP per temuan; kutip ASVS beserta versinya (mis. `v5.0.0-1.2.5`) karena nomor bisa berubah antar versi.
