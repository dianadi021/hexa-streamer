---
name: trend-research
description: Activate this skill when the user wants the latest valid information on any topic - news, economy/finance, games, hobbies, sports, science, trending topics, community sentiment (Reddit, Hacker News) - with source verification and anti-hoax checks, or market research before product brainstorming.
---

# 🌐 Skill: Real-Time Information, Trend & Social Intelligence

Panduan operasional pengumpulan intelijen pasar, validasi sentimen audiens, dan analisis tren eksternal dari sumber publik terbuka secara aman, cepat, dan bebas blokir anti-bot.

---

## 1. Saluran Pengumpulan Data (Sources & Endpoints)

1. **Google News & Trends RSS (Realtime & Geografis):**
   - **Google News RSS:** Realtime hitungan menit, mendukung parameter `gl` (wilayah) dan `hl` (bahasa).
     - URL: `https://news.google.com/rss/search?q={query}&hl={lang}&gl={geo}&ceid={geo}:{lang}`
   - **Google Trends Daily RSS:** Tren pencarian harian per negara.
     - URL: `https://trends.google.com/trending/rss?geo={geo}`
2. **Komunitas Diskusi Terbuka (Public Social APIs):**
   - **Hacker News Algolia API (Diskusi Teknis Global):**
     - Endpoint: `https://hn.algolia.com/api/v1/search?query={query}&tags=story&hitsPerPage={limit}`
     - Realtime Endpoint: `https://hacker-news.firebaseio.com/v0/newstories.json`
   - **Reddit Public JSON (Sentimen & Pain Points):**
     - Endpoint: `https://www.reddit.com/search.json?q={query}&sort=relevance&limit={limit}`
     - Syarat: Wajib menyertakan custom `User-Agent` untuk menghindari blokir rate-limit.
     - Cek 2026-12-25: endpoint ini membalas `403` tanpa login, sehingga script tidak menghasilkan item Reddit. Nyatakan di laporan bahwa Reddit tidak tercakup; jangan akali blokirnya.
3. **Search Engine Dorking Proxy (Untuk Platform Tertutup):**
   - Hindari scraping langsung ke domain tertutup (X/Twitter, LinkedIn).
   - Gunakan sintaks dorking via `search_web`:
     - X/Twitter: `site:x.com "kata kunci"`
     - LinkedIn Pulse: `site:linkedin.com/pulse "kata kunci"`

---

## 2. Guardrails Kualitas Data & Keamanan (Rules)

1. **Anti-Bot & Zero CAPTCHA Policy:** Dilarang menggunakan headless browser untuk mem-bypass bot wall/CAPTCHA. Jika endpoint meminta otentikasi atau CAPTCHA, segera alihkan ke saluran RSS/API publik terbuka.
2. **Filter Noise vs Signal:**
   - Reddit: Hanya ambil item dengan `score >= 10` dan `num_comments >= 3`.
   - Hacker News: Hanya ambil cerita dengan `points >= 20`.
   - Google News: Abaikan judul berita berbau clickbait sensasional tanpa substansi teknis/pasar.
3. **Token Economy (Anti-Flooding):**
   - Dilarang memasukkan teks artikel utuh (*full page dump*) ke context window utama.
   - Ambil hanya metadata esensial: `title`, `url`, `date/published`, `score/points`, dan `summary` (maksimal 2 kalimat per item).
   - Maksimal 5–7 sinyal utama per topik riset.
4. **Resilience & Rate-Limiting:**
   - Terapkan *Exponential Backoff with Jitter* bila menghadapi HTTP status 429 (`Too Many Requests`).
   - Terapkan *Multi-Source Failover*: jika Reddit gagal/rate-limited, otomatis gunakan Hacker News dan Google News RSS.
5. **Audit Kredibilitas & Anti-Hoax (Zero Speculation):**
   - **`HIGH_TRUST`:** Media penerbit resmi terindeks whitelist (Kompas, Detik, Tempo, BBC, Reuters), atau data resmi Google Trends (hanya untuk minat pencarian).
   - **`PRIMARY_SOURCE`:** Data resmi/primer (BI, OJK, BPS, IDX, Fed, IMF, WHO, dsb.); bukti tertinggi.
   - **`CORROBORATED`:** Penerbit di luar whitelist tetapi dilaporkan ≥ 2 penerbit independen (dihitung otomatis oleh script).
   - **`UNVERIFIED_SOURCE`:** Di luar whitelist & belum terkorroborasi. Terindeks di Google News BUKAN bukti kebenaran; sampaikan sebagai klaim belum terverifikasi.
   - **`COMMUNITY_RATED`:** Diskusi komunitas dengan sentimen positif konsisten (HN points >= 20, Reddit upvote ratio >= 85%). Popularitas bukan bukti kebenaran, berapa pun poinnya.
   - **`SUSPECTED_MISLEADING`:** Postingan dengan upvote ratio < 60% atau memuat tag/flair "debunked"/"misleading" wajib ditandai sebagai indikasi hoax/sensasionalisme.
6. **Ekstraksi Metrik Engagement & Views:**
   - Author: Menangkap nama publisher atau username author postingan (`@handle`, `u/handle`).
   - Views: Ditangkap dari `approx_traffic` Google Trends. Jika platform menerapkan metrik privat (Reddit/HN), tandai transparan `N/A (Private Platform Metric)`.
   - Engagement: Skor poin, jumlah komentar, dan `upvote_ratio_basis_pts` (skala 0–10000).

---

## 3. Parameter Riset (Kontrak Input)

Setiap investigasi riset wajib mendefinisikan parameter berikut:
- **`topic` (Wajib):** Kata kunci pencarian (misal: `"cross-platform offline sync"`, `"fintech payment qr"`).
- **`geo` (Opsional, Default: `ID`):** Kode wilayah (`ID`, `US`, `SG`, `GLOBAL`).
- **`lang` (Opsional, Default: `id`):** Bahasa konten (`id`, `en`).
- **`timeframe` (Opsional, Default: `7d`):** Jangkauan waktu (`1h`, `24h`, `7d`, `30d`).
- **`domain` (Opsional, Default: `news`):** `news`, `finance`, `business`, `tech`, `gaming`, `hobby`, `lifestyle`, `science`, `sports`, `entertainment`. Menentukan whitelist spesialis, sumber primer, dan apakah Hacker News dipakai.

---

## 4. Prosedur Eksekusi

1. **Jalankan Helper Script:**
   Gunakan script bawaan untuk mengambil dan memfilter sinyal tren:
   ```bash
   python3 -B .agents/skills/trend-research/scripts/fetch_trends.py --topic "<TOPIC>" --geo ID --lang id --timeframe 7d --domain <DOMAIN> --limit 5
   ```
   Google Trends berisi tren **nasional**, bukan per topik: hanya muncul tanpa `--topic` atau dengan `--mode trends`. Hacker News mengikuti `--timeframe`; hasil kosong berarti tidak ada diskusi ≥ 20 poin pada rentang itu (coba `30d`).
2. **Sintesis Temuan (Anti-Confirmation Bias & Impossible Gate):**
   Dilarang *cherry-picking* berita yang hanya membenarkan premis pengguna (*anti-sycophancy*). Ekstraksi sinyal wajib berimbang:
   - **Feasibility / Impossible Gate:** Jika data primer/regulasi/fakta membuktikan premis pengguna mustahil atau keliru (`DEBUNKED / IMPOSSIBLE`), nyatakan tegas di awal laporan beserta buktinya.
   - **Positive Signals (*Tailwinds / Benefit*):** Peluang pasar, traksi adopsi, atau validasi metrik naik.
   - **Negative Signals (*Headwinds / Cost & Risk*):** Kegagalan kompetitor, hambatan regulasi, kejenuhan pasar, atau keluhan nyata (*pain points*) di forum komunitas.
   - **Competitor Landscape:** Solusi eksisting dan celah komprominya.
3. **Integrasikan ke Tahap SDLC (hanya bila untuk riset produk):**
   Handoff sinyal positif, negatif, dan status kelayakan ke [`sdlc-brainstorming`](../sdlc-brainstorming/SKILL.md) sebagai bobot empiris evaluasi **Hybrid Veto-TOPSIS**.

---

## 5. Exit Artifact
Format laporan intelijen tren terpadu (maksimal 24 baris):
```markdown
### 🌐 Intelligence Report: <Topic> (Geo: <Geo>, Timeframe: <Timeframe>)
- **Feasibility & Trend Signal:** <FEASIBLE / CONDITIONAL / IMPOSSIBLE> | Tren: <Naik / Stabil / Meredup> (Bukti: <Metrik RSS/Trends/Dataset>)
- **Positive Signals (Benefit / Tailwinds):**
  - <Bukti peluang / sinyal positif terverifikasi>
- **Negative Signals & Pain Points (Cost / Risk / Counter-Evidence):**
  - <Hambatan pasar/regulasi atau keluhan nyata komunitas>
- **Verified References:**
  - [<Judul Berita 1>](<URL 1>) — <Sumber> (<Status Kredibilitas>, <Tanggal>)
  - [<Diskusi Komunitas 2>](<URL 2>) — <Poin/Skor>
- **Insight & Input ke Brainstorming (TOPSIS):** <1-2 kalimat sintesis objektif untuk diuji dengan Hybrid Veto-TOPSIS>
```

---

## 6. Catatan Kepatuhan & Bias
- Patuhi ToS/robots.txt tiap sumber; pakai API/RSS resmi, jangan scraping agresif. Jika sumber (mis. Reddit) menolak/butuh auth → failover, jangan dipaksa.
- Whitelist `HIGH_TRUST` berbasis geo `ID` bersifat default; sesuaikan per `geo` (mis. US: Reuters/AP/Bloomberg). Ambang skor (`score>=10`, `points>=20`) adalah heuristik awal, bukan fakta; laporkan jumlah sampel & tandai `LOW_SAMPLE` bila < 5 item.
- Tren ≠ validasi kebutuhan: temuan wajib diverifikasi (wawancara/data internal) di `sdlc-brainstorming`.

---

## 7. Protokol Informasi Umum (Berita, Ekonomi, Game, Hobi, Tren)
Untuk permintaan "info terbaru" di luar konteks produk (SDLC handoff tidak diperlukan):
1. **Pilih `domain`** sesuai topik, jalankan script (`--mode news` untuk fakta, `--mode trends`/`community` untuk yang sedang ramai). Tambahkan `search_web` untuk topik yang tidak tercakup RSS.
2. **Kesegaran:** tampilkan tanggal & `age_hours` tiap klaim; berita > `timeframe` ditandai usang. Selalu sebut tanggal laporan.
3. **Verifikasi klaim (anti-hoax):** klaim penting wajib punya ≥ 1 `PRIMARY_SOURCE` **atau** ≥ 2 penerbit independen (`HIGH_TRUST`/`CORROBORATED`). Selain itu label **BELUM TERVERIFIKASI**. Pisahkan **fakta**, **kutipan/klaim pihak**, dan **opini/prediksi**. Jika sumber saling bertentangan, tampilkan keduanya.
   Metode cek (SIFT): berhenti sebelum percaya → periksa siapa sumbernya → cari liputan lain yang lebih baik → telusuri klaim, kutipan, gambar ke konteks aslinya. Dua media yang mengutip satu rilis yang sama dihitung **satu** sumber. Bedakan tanggal kejadian dan tanggal terbit.
   Angka: sebut pembanding, periode, dan jumlah sampel; korelasi bukan sebab.
4. **Finansial/ekonomi:** angka harga, kurs, indeks, suku bunga diambil dari sumber primer/kuotasi dan diberi timestamp; berita hanya sebagai konteks. Prediksi analis = opini. **Bukan nasihat keuangan**; sebut risiko. Jangan menyimpulkan buy/sell.
5. **Game/hobi/hiburan:** bedakan rumor/leak (UNVERIFIED) dari pengumuman resmi (situs developer/publisher/Steam/saluran resmi). Sentimen komunitas ≠ kualitas objektif.
6. **Kesehatan/hukum/keselamatan:** hanya sumber primer (WHO, Kemenkes, regulator); sertakan pembatasan.
7. **Format jawaban:** ringkasan 3–5 poin → tabel `Klaim | Sumber | Status kredibilitas | Tanggal` → apa yang belum pasti → langkah verifikasi lanjutan.
8. **Batasan:** RSS terbatas pada indeks Google News; X/Twitter, Instagram, TikTok tidak dapat diakses langsung. Beri tahu pengguna jika cakupan sumber kurang.
