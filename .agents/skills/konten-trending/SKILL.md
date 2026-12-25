---
name: konten-trending
description: Activate this skill when the user wants to create blog articles from trending topics or from a YouTube video link (voice/transcript as research input), check the content stock of a Blogger blog, or prepare SEO/GEO/AdSense/On-Page-Keyword/Quoted-Source/Semantic-HTML5/Social-Card-ready drafts for the registered Blogger blogs. Output is always a Blogger DRAFT plus a quality report; scheduling and publishing need explicit user approval.
---

# 📰 Skill: Konten Trending → Draft Blogger (SEO, GEO, AdSense, On-Page Keyword & Link, Quoted Reviewer/Source, Semantic HTML5 & Social Cards)

Alur dari **topik tren** atau **link YouTube** sampai **DRAFT Blogger** beserta laporan kualitas lengkap (SEO, GEO, AdSense, `FOCUS_KEYWORD` 5 titik emas + anti-kanibalisasi, Internal/External Link higienis, Kutipan Ber-atribusi `<blockquote>` + `<cite>`, HTML5 Semantik, dan Kartu Sosial Media: Facebook, X/Twitter, Discord, WhatsApp, Telegram, LinkedIn). Berlaku untuk semua agent AI (Claude, Codex, Gemini, dll.) dari proyek mana pun di workspace `Skuad`.

## 0. Aturan Keras (tidak boleh dilanggar)
1. **Jalankan semua perintah dari root workspace:** `cd /home/wannacry021/Public/Project/Skuad`. Skill ini disalin ke setiap proyek, tetapi script dan draf hanya ada di root.
2. **Hasil akhir selalu DRAFT.** Dilarang `--publish-at`, publikasi, atau hapus post tanpa persetujuan eksplisit pengguna di pesan terpisah.
3. **Selalu sebut blog target.** Wajib `--blog-id <ID>` dari tabel §1. Jika blog yang diminta tidak ada di tabel, **berhenti dan minta ke pengguna**. Jangan menebak.
4. **Video/transkrip hanya bahan riset.** Dilarang menyalin atau menyadur transkrip menjadi naskah. Gerbang §6 menegakkan ini.
5. **Setiap klaim teknis, angka, tanggal, dan versi dicek ke sumber resmi.** Tautan referensi yang tidak bisa dibuka atau tidak mendukung klaim = gagal. Dilarang mengarang kutipan reviewer fiktif (*Zero Speculation*).
6. **Rahasia:** jangan pernah mencetak, membaca nilai, atau menyalin isi `Quillboard/.env.blogger` ke log, chat, atau layanan luar.
7. **Gambar:** jangan mengunduh gambar dari toko atau situs pihak ketiga. Default: agent membuat daftar saran screenshot; pengguna mengambil dan mengunggah sendiri (Blogger API tidak bisa unggah gambar). Jika pengguna meminta dicarikan gambar, hanya dua sumber yang boleh: infografis buatan sendiri, atau gambar berlisensi terbuka (mis. dokumentasi Microsoft Learn, CC BY 4.0) yang lisensinya sudah dibaca dan dikreditkan di `<figcaption>`. Infografis tidak boleh disebut screenshot atau hasil uji.

## 1. Profil Blog & Tema XML
| Blog | `--blog-id` | Folder draf | Tema XML (Social Cards `<head>`) | Label menu (wajib persis) |
|---|---|---|---|---|
| `gametutorialhq.blogspot.com` | `4289350514978737059` | `Quillboard/drafts/` | `GameTutorialHQ/themes/theme-gametutorialhq.xml` | Panduan Pemula, Review Game, Simulasi, Indie Game (+ PC Game, Arcade) |
| `skuadkomputerhq.blogspot.com` | `4606107388606718407` | `SkuadKomputerHQ/drafts/` | `SkuadKomputerHQ/themes/theme-skuadkomputerhq.xml` | AI, Windows, Keamanan, Aplikasi |

Selalu sertakan `--blog-id` dengan ID di atas. Akun yang sama juga memiliki blog lain (hqskuad, skuadhq, consolegametips, dll.). Jangan pernah memakai blog yang tidak ada di tabel ini.

`ASUMSI:` kedua blog dimiliki akun Google yang sama dengan token OAuth di `.env.blogger`. Jika API mengembalikan 403/404, laporkan; jangan mengganti kredensial sendiri.
Cara cek daftar blog dan ID: `GET https://www.googleapis.com/blogger/v3/users/self/blogs` dengan token akses dari `.env.blogger` (jangan cetak nilainya).

## 2. Pilih Mode
- **Mode A — Topik tren:** jalankan skill [`trend-research`](../trend-research/SKILL.md) untuk niche blog target. Cek folder draf blog target terlebih dahulu agar tidak memilih kata kunci yang bentrok dengan draf eksisting. Sajikan maksimal 3 kandidat dengan alasan: cocok niche, ada minat pencarian, dan bisa dibuat panduan/uji (bukan berita murni). Pengguna memilih satu.
- **Mode B — Link YouTube:** ambil transkrip:
  ```bash
  python3 -B GameTutorialHQ/scripts/youtube_transcript.py --url "<URL>" --lang id,en --output content/_src/<slug>.txt
  ```
  (`--output` relatif terhadap `GameTutorialHQ/`, jadi file tersimpan di `GameTutorialHQ/content/_src/<slug>.txt`.)
  Jika video tidak punya caption: transkripsi audio hanya bila `yt-dlp` dan `faster-whisper` tersedia di host. Jika tidak tersedia, berhenti dan laporkan. Tandai hasil sebagai `ASUMSI: transkripsi otomatis, belum diverifikasi`.
- **Mode C — Cek stok:** hitung post terjadwal:
  ```bash
  cd Quillboard && node scripts/blogger-update.mjs --list [--blog-id <ID>] | cut -f2 | sort | uniq -c
  ```
  Jika `SCHEDULED ≤ 1` (stok hampir habis), tawarkan Mode A atau B untuk artikel berikutnya. Mode C sendiri tidak membuat apa pun.
- **Mode D — Audit & Refresh Post Eksisting (`LIVE` / `SCHEDULED` / `DRAFT`):** tarik seluruh isi HTML post yang sudah ada di Blogger untuk diaudit dan diperbaiki ke standar terbaru:
  ```bash
  cd Quillboard && node scripts/blogger-update.mjs --get --blog-id <ID> --out-dir ../<folder draf>/_live_snapshot
  ```
  `--out-dir` menamai file dari URL, sehingga post tanpa URL unik (umumnya `DRAFT`) bisa saling menimpa. Cocokkan jumlah file dengan `_fetched_manifest.json`; untuk `DRAFT` ambil satu per satu (`--out-dir` diabaikan bila `--post-id` dipakai):
  ```bash
  cd Quillboard && node scripts/blogger-update.mjs --get --post-id <ID> --blog-id <ID blog> --file ../<folder draf>/_live_snapshot/<ID>.html
  ```
  **4 Guardrails Mutlak Mode D (Anti-404 & Anti-Rusak Aset):**
  1. **DILARANG mengubah Permalink / `SLUG`** pada post yang berstatus `LIVE` atau `SCHEDULED` (URL sudah terindeks/terkunci; header `SLUG:` wajib mengikuti basename URL aktif).
  2. **DILARANG menghapus atau mengganti URL gambar Blogger asli** (`https://blogger.googleusercontent.com/...` atau `bp.blogspot.com/...`) menjadi placeholder `TODO-upload`. Pertahankan `src` gambar asli, cukup bungkus dengan `<figure>` + `<figcaption>` dan lengkapi atribut `width="1200" height="675"`, `alt` deskriptif (memuat `FOCUS_KEYWORD` pada gambar ke-1), serta `fetchpriority="high"` / `loading="lazy"`. Catatan: validator menerima gambar `.webp` maupun URL CDN `blogger.googleusercontent.com` / `bp.blogspot.com` yang telah diunggah ke Blogger.
  3. **DILARANG memakai `--publish-at`** saat melakukan `PATCH` pada post `LIVE` atau `SCHEDULED` (cukup `--post-id <ID> --file <path> --blog-id <ID> --confirm` setelah persetujuan eksplisit pengguna) agar tanggal terbit asli dan jadwal antrean tetap utuh, sekaligus memanfaatkan URL post `LIVE` yang sudah ada untuk memperkaya **Internal Link Silo** antar-artikel.
  4. **Ambil ulang isi post tepat sebelum `PATCH`.** `PATCH` menimpa seluruh isi, termasuk gambar yang baru diunggah pengguna langsung ke draf. Jika versi Blogger memuat URL gambar yang tidak ada di file lokal, pindahkan dulu ke file lokal.

## 3. Riset Independen & Ekstraksi Kutipan Asli
0. **Gerbang Nilai Unik (sebelum menulis):** baca halaman teratas untuk kata kunci target, lalu tulis 1 kalimat di `.research.md`: apa yang artikel ini punya dan mereka tidak (uji sendiri, data/angka terukur, perbandingan, konteks Indonesia, koreksi informasi usang). Tidak ada jawaban = jangan ditulis; tawarkan sudut lain. Satu kebutuhan pencarian = satu artikel; variasi kata kunci digabung, bukan dipecah.
1. Dari kandidat atau transkrip, ambil poin utama (ringkasan internal, bukan untuk ditempel).
2. Kumpulkan **minimal 5 sumber** (≥ 2 primer/resmi) yang tidak berasal dari video. Jika topiknya memang hanya punya lebih sedikit, minimal 3 dan sebutkan alasannya di laporan. Angka/klaim penting dicek silang ke 2 sumber independen atau 1 sumber primer. Jenis sumber: dokumentasi resmi, catatan rilis, pengumuman resmi, atau ulasan terverifikasi.
3. Ambil **minimal 1–2 kutipan asli ber-atribusi** (12–40 kata, tidak boleh dikarang!):
   - **Mode A (Panduan/Teknis):** kutipan pernyataan penting langsung dari dokumentasi resmi/catatan rilis (misal *Microsoft Support*, *Microsoft Learn*, *Google Account Help*, *The Document Foundation*).
   - **Mode B (Video/Review):** 2–4 kutipan temuan pengujian sang reviewer dari transkrip asli + kutipan spesifikasi sumber resmi.
4. Jika sumber resmi berbeda dari video/transkrip, pakai sumber resmi dan catat perbedaannya.
5. Tulis `<folder draf>/<slug>.research.md`: tabel `Klaim | Sumber (URL) | Status VERIFIED/UNVERIFIED` beserta teks kutipan asli **verbatim dalam bahasa sumber**. Kutipan yang diterjemahkan wajib setia pada kalimat asli dan diberi label "terjemahan redaksi" di `<cite>`; parafrase bukan kutipan. Klaim `UNVERIFIED` tidak boleh masuk artikel.

## 4. Tulis Draf — `<folder draf>/<slug>.html`

### A. Header Metadata Editor, `FOCUS_KEYWORD` & Social Card Budget (baris paling awal)
```html
<!--
TITLE: <50–65 karakter (batas aman 25–75), memuat FOCUS_KEYWORD>
SLUG: <3–5 kata huruf kecil dipisah '-', tanpa angka tahun, selaras FOCUS_KEYWORD>
FOCUS_KEYWORD: <2–5 kata kunci fokus utama unik untuk halaman ini; tidak boleh kembar dengan artikel lain di blog yang sama>
META_DESC: <110–155 karakter (batas 100–165); sumber langsung og:description & twitter:description di semua kartu sosial>
LABELS: <dari kolom label menu §1>
-->
```

### B. Aturan On-Page Keyword (5 Titik Emas) & Link Hygiene
1. **`FOCUS_KEYWORD` Wajib Hadir di 5 Titik Emas** (diverifikasi otomatis oleh `validate_article.py` berbasis kecocokan token kata penting):
   - `TITLE`
   - `SLUG`
   - Paragraf `<p>` pertama (*Direct Answer Block GEO*)
   - Minimal satu subjudul `<h2>`
   - Atribut `alt` pada gambar pertama (`<slug>-1.webp`)

   Tulis alami dan pakai sinonim. Mengulang kata kunci secara tidak wajar adalah *keyword stuffing* (pelanggaran kebijakan spam Google). Lima titik ini standar internal untuk kejelasan topik, bukan syarat peringkat dari Google.
2. **Internal Link (Silo & Anchor Deskriptif):**
   - Minimal **1 internal link** (sangat disarankan **2–4 internal link** ke kategori `/search/label/<Label>` dan/atau permalink artikel seklaster yang sudah `LIVE`).
   - Gunakan *anchor text* deskriptif yang memuat topik/kata kunci halaman tujuan (dilarang *"klik di sini"*, *"baca di sini"*, *"link ini"*), dan **jangan** pasang `target="_blank"` pada link internal.
3. **External Outbound Link (GEO Entity Trust & No-Spam):**
   - Wajib menyertakan **2–8 external link** (`https://...`) ke sumber otoritas resmi/primer (bukan blog kompetitor, bukan skema backlink spam).
   - Setiap link eksternal **wajib** memakai atribut keamanan `rel="noopener"` (disarankan `rel="noopener" target="_blank"`) dan *anchor text* deskriptif.

   - Link afiliasi/berbayar wajib `rel="sponsored noopener"` + pemberitahuan ke pembaca. `nofollow` hanya untuk sumber yang tidak dipercaya, bukan untuk semua link.
4. **Internal link sebagai klaster:** setiap artikel `LIVE` harus menerima minimal 1 link kontekstual dari artikel lain yang relevan (tidak ada halaman yatim). Saat artikel baru tayang, usulkan 1–3 artikel lama yang perlu menautkannya.
5. **Backlink (hanya yang diperoleh wajar):** dilarang membeli link, tukar link berlebihan, PBN, link di komentar/tanda tangan forum, dan penempatan artikel demi link. Yang boleh: membuat aset layak dikutip (data uji, tabel perbandingan, infografis sendiri), membagikannya di kanal milik sendiri, menjawab pertanyaan di komunitas sesuai aturannya, dan memberi tahu sumber yang dikutip. Agent menyiapkan daftar dan teksnya; pengguna yang mengirim.

### C. Aturan Quoted Reviewer / Official Source (`<blockquote>` + `<cite>`)
- Setiap artikel **wajib** menyertakan minimal **1 blok kutipan semantik** `<blockquote>` yang di dalamnya memuat `<cite>` atribusi sumber secara eksplisit:
  - **Mode A (Sumber Resmi):**
    ```html
    <blockquote>
      <p>"[Kutipan pernyataan kunci atau terjemahan akurat pernyataan resmi yang diverifikasi di .research.md]" — <cite>Dokumentasi Resmi Microsoft Learn (Windows Release Health)</cite></p>
    </blockquote>
    ```
  - **Mode B (Video / Pengulas Pihak Ketiga):**
    ```html
    <blockquote>
      <p>"[Kutipan temuan pengujian 12–35 kata dari reviewer]" — <cite>[Nama Reviewer], kanal [Nama Kanal/Sumber]</cite></p>
    </blockquote>
    ```
- **Zero Speculation:** Dilarang mengarang kutipan atau mencatut nama reviewer/media yang tidak ada di `.research.md`!

### D. Standar HTML5 Semantik Aman-Blogger & E-E-A-T
Template Blogger otomatis merender `<article>` dan `<h1>` dari judul post. Oleh karena itu, di dalam body draf `.html`:
- **Dilarang menulis** `<html>`, `<head>`, `<body>`, `<main>`, `<article>`, `<h1>`, `<br><br>`, `<b>`/`<i>`/`<font>`/`<center>`, heading lompat tingkat (`<h2>` → `<h4>`), inline JS (`onclick`), URL `javascript:`, atau `<script>` selain `application/ld+json`.
- **Struktur Semantik Wajib:**
  1. **Direct Answer Block (GEO):** Paragraf `<p>` pertama (30–85 kata, ideal 40–60 kata) langsung menjawab inti pertanyaan.
  2. **Seksi Topik (`<section>`):** Bungkus setiap bab `<h2>` (minimal 3 `<h2>`) di dalam `<section>`.
  3. **Gambar Semantik (`<figure>` + `<figcaption>`):** Minimal 2 gambar `.webp` `1200×675` (`alt` ≥ 10 karakter):
     - Gambar ke-1 (`fetchpriority="high" decoding="async"`) setelah paragraf pembuka → menjadi *Featured Image* Google Discover & sumber `og:image`/`twitter:image` (`1200×630`).
     - Gambar ke-2 (`loading="lazy" decoding="async"`) sebelum/dekat Hasil Uji Sendiri.
  4. **Tabel Data Aksesibel (`<table>`):** Minimal 1 tabel dengan `<caption>`, `<thead>`, `<tbody>`, dan `<th scope="col">`.
  5. **Tanggal & Kode Teknis:** Gunakan `<time datetime="YYYY-MM-DD">` untuk tanggal rilis/verifikasi penting dan `<code>`/`<kbd>` untuk perintah/pintasan.
  6. **Pengalaman Langsung (E-E-A-T):** Seksi `<h2>Hasil Uji Sendiri</h2>` (tulis `[TODO: isi hasil uji ...]` jika pengguna belum memberi data uji) + penutup `<footer class="article-sources">` berisi daftar tautan referensi & tanggal verifikasi `<time>`.
  7. **FAQ + Schema.org (`FAQPage`):** Seksi `<h2>Pertanyaan yang Sering Diajukan</h2>` (`<h3>` + `<p>`) + `<script type="application/ld+json">` bertipe `FAQPage` yang valid dan sama persis dengan teks yang tampil. Google berhenti menampilkan *FAQ rich result* sejak Mei 2026: markup ini syarat validator internal, jangan dijanjikan sebagai pendongkrak tampilan pencarian. Isi FAQ hanya pertanyaan nyata yang belum terjawab di artikel.

### E. Kesiapan Kartu Sosial Media & Kepatuhan AdSense
- **Social Media Cards (Facebook, X/Twitter, Discord, WhatsApp, Telegram, LinkedIn):** Tema XML memetakan `TITLE` → `og:title`/`twitter:title`, *Search Description* (`META_DESC`) → `og:description`/`twitter:description`, `theme-color` → garis aksen Discord, serta gambar `<figure>` pertama (`1200×675`, safe-zone visual di 80% area tengah) → `og:image`, `og:image:secure_url`, dan `twitter:image` (`1200×630` `summary_large_image`).
- **AdSense & Readability:** ≥ 600 kata (ideal 800–1.300 kata; ambang internal, Google menyatakan tidak punya jumlah kata ideal, jadi jangan mengisi kata demi target), paragraf `<p>` ≤ 115 kata, bebas kata terlarang (`cheat`, `hack`, `crack`, `keygen`, `bajakan`, `pirated`, `mod apk`, `unlimited money/diamond`), bebas klise AI (*"di era digital saat ini"*, *"tak dapat dipungkiri"*, dll.). Untuk topik keamanan gunakan *"peretas"*, *"peretasan"*, *"diretas"*, *"dibobol"*, *"celah keamanan"*.
- Buat `<folder draf>/<slug>.screenshots.md` berisi saran 2 gambar asli + panduan safe-zone 80% tengah + poin pengisian Hasil Uji Sendiri.

### F. Standar Editorial Profesional (dicek manual, validator tidak bisa menilainya)
- **Siapa, Bagaimana, Mengapa:** penulis jelas dan punya halaman profil; cara pengujian ditulis (perangkat, versi, tanggal); artikel dibuat untuk menolong pembaca, bukan mengejar kata kunci. Bila naskah dibantu AI, tawarkan ke pengguna satu kalimat keterangan proses.
- **Ulasan produk/game:** ada bukti pengalaman langsung (foto, tangkapan layar, angka terukur), kelebihan **dan** kekurangan, pembanding, serta untuk siapa produk itu cocok atau tidak cocok. Belum diuji sendiri = sebut "rangkuman ulasan", bukan "review".
- **GEO = SEO yang baik:** untuk Google tidak ada markup khusus, `llms.txt`, atau pemecahan paragraf khusus AI. Yang membantu: jawaban langsung, fakta bersumber, sudut pandang asli, halaman terindeks, dan informasi yang selalu benar.
- **Tanggal jujur:** tampilkan "Diperbarui" hanya bila isinya berubah berarti; tanggal tampil dan data terstruktur harus sama; tidak ada tanggal masa depan.
- **AdSense:** tidak menayangkan iklan di halaman kosong, belum jadi, atau berisi salinan; iklan tidak melebihi isi. Situs punya navigasi jelas serta halaman Tentang, Kontak, dan Kebijakan Privasi.
- **Skala:** jangan menerbitkan banyak artikel serupa tanpa nilai tambah (*scaled content abuse*). Lebih baik memperbarui artikel lama daripada membuat yang mirip.
- **Ukur setelah tayang (hari ke-28 dan ke-90, data Search Console dari pengguna):** tayangan tinggi tetapi klik rendah → perbaiki judul/deskripsi; posisi 8–20 → perdalam isi dan tambah internal link; tanpa tayangan → cek indeks dan niat pencarian.

Dasar (dicek 2026-12-25): Google Search Central — [people-first content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content), [optimasi fitur AI](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide), [kebijakan spam](https://developers.google.com/search/docs/essentials/spam-policies), [link](https://developers.google.com/search/docs/crawling-indexing/links-crawlable), [ulasan berkualitas](https://developers.google.com/search/docs/specialty/ecommerce/write-high-quality-reviews), [tanggal](https://developers.google.com/search/docs/appearance/publication-dates); [Google Publisher Policies](https://support.google.com/publisherpolicies/answer/10502938). Aturan bisa berubah: cek ulang bila lebih dari 6 bulan.

## 5. Gerbang Validator (Artikel, Anti-Kanibalisasi Keyword & Tema Social Card)
1. **Validasi Struktur SEO/GEO/AdSense/Keyword/Quote/Semantic HTML5:**
   ```bash
   mkdir -p GameTutorialHQ/content/_skill_tmp && cp <folder draf>/<slug>.html GameTutorialHQ/content/_skill_tmp/
   python3 -B GameTutorialHQ/scripts/validate_article.py content/_skill_tmp/<slug>.html
   rm -rf GameTutorialHQ/content/_skill_tmp
   ```
2. **Validasi Anti-Kanibalisasi Keyword & Slug Lintas Draf Satu Blog:**
   ```bash
   python3 -B .agents/skills/konten-trending/cannibalization_check.py <folder draf>
   ```
3. *(Opsional jika mengedit tema XML)* **Audit Tema XML & Social Card Tags:**
   ```bash
   python3 -B GameTutorialHQ/scripts/audit_theme.py <path-ke-theme.xml>
   ```
`FAIL` → perbaiki, ulangi. Maksimal 3 putaran, lalu laporkan temuan tersisa ke pengguna.

## 6. Gerbang Anti-Saduran (Mode B wajib)
```bash
python3 -B .agents/skills/konten-trending/overlap_check.py <folder draf>/<slug>.html GameTutorialHQ/content/_src/<slug>.txt
```
Batas default 2% (potongan 8 kata berurutan yang sama). `FAIL` → tulis ulang bagian yang mirip dari sumber riset.

## 7. Gerbang Tautan
Untuk setiap URL di `.research.md` dan artikel:
```bash
curl -s -o /dev/null -L -w '%{http_code} %{url_effective}\n' --max-time 20 "<URL>"
```
- Status bukan 2xx = `GAGAL`.
- Status 2xx tetap harus dibaca: isi halaman benar-benar mendukung klaim dan kutipan. Jika tidak = `GAGAL`.
- Status 2xx dengan isi sangat pendek (beberapa KB) bisa berupa halaman blokir atau stub (pernah terjadi pada support.microsoft.com). Buka lewat browser atau cari sumber lain sebelum menandai `OK`.
- Harga, diskon, dan periode promo cepat usang: tulis `<time>` tanggal cek, dan jangan jadikan teks jangkar link.
- Satu `GAGAL` = draf tidak dikirim. Ganti sumber atau hapus klaim.

## 8. Kirim sebagai DRAFT
Hanya jika §5–§7 lolos:
```bash
cd Quillboard && node scripts/blogger-create-draft.mjs --file ../<folder draf>/<slug>.html --blog-id <ID> --labels "<labels>" --meta-desc "<META_DESC>" --confirm
```
Jalankan tanpa `--confirm` dulu (dry-run) dan pastikan judul benar. Catat ID draf yang dikembalikan.

## 9. Laporan ke Pengguna (wajib, ringkas)
- Blog target, judul, `FOCUS_KEYWORD`, ID draf, jumlah kata, hasil validator (`validate_article.py` + `cannibalization_check.py`).
- Hasil anti-saduran (Mode B).
- Nilai unik artikel (1 kalimat dari §3 langkah 0) dan usulan internal link masuk/keluar.
- Tabel referensi & kutipan: `URL | Klaim / Kutipan | OK/GAGAL`.
- Daftar `TODO` yang harus pengguna selesaikan.
- Checklist sebelum tayang (§10), lalu pertanyaan: "Tanggal tayang?" Jangan menjadwalkan sebelum dijawab.

## 10. Gerbang Tayang (hanya setelah persetujuan pengguna)
Semua harus benar sebelum menjadwalkan:
- [ ] `grep -c TODO <slug>.html` = 0 (gambar sudah diunggah ke Blogger sehingga URL `blogger.googleusercontent.com` dapat di-resize otomatis menjadi `1200×630` untuk kartu Facebook/X/Discord/WA, dan hasil uji terisi).
- [ ] Validator §5 (`validate_article.py` + `cannibalization_check.py`) `PASS` ulang dengan file final, lalu `PATCH` konten final ke draf.
- [ ] **Custom Permalink** (`SLUG`) diatur di dashboard Blogger **sebelum** dijadwalkan (setelah dijadwalkan, URL kanonik `og:url` & `twitter:url` terkunci).
- [ ] **Search description** (`META_DESC`) wajib terisi di *Post settings → Search description* dashboard Blogger (API tidak mengembalikan nilainya, jadi agent tidak bisa memverifikasi; pengguna yang mengecek. Sumber tunggal `og:description` & `twitter:description` untuk kartu Facebook, X/Twitter, Discord, WhatsApp, dan LinkedIn).
```bash
cd Quillboard && node scripts/blogger-update.mjs --post-id <ID> --file ../<folder draf>/<slug>.html --blog-id <ID> --confirm --publish-at <YYYY-MM-DDT09:00:00+07:00>
```
Ritme aman: 2–3 artikel per minggu per blog, jeda 2–3 hari. Setelah beberapa artikel seklaster `LIVE`, tambahkan tautan silang spesifik antar-permalink artikel lalu `PATCH`. Setelah tayang: pengguna melakukan Request Indexing di Search Console (satu URL per hari).

## 11. Batas Kemampuan (sampaikan jujur)
- Skill ini mempercepat produksi dan menjamin kepatuhan struktural (SEO, GEO, `FOCUS_KEYWORD` 5 titik, Link Hygiene, Kutipan Ber-atribusi, HTML5 Semantik, Social Cards, dan filter kata AdSense), tetapi **tidak menjamin** lolos review AdSense atau lonjakan trafik. Keduanya bergantung pada nilai unik (uji nyata, sudut pandang asli), konsistensi rilis, dan waktu indeks.
- Validator hanya memeriksa struktur, metadata, dan pola kata terlarang, bukan kebenaran faktual isi.
- Skill tidak berjalan sendiri. Untuk pemicu otomatis (Mode C terjadwal), perlu scheduler terpisah yang disetujui pengguna.
