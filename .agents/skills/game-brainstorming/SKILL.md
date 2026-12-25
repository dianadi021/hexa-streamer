---
name: game-brainstorming
description: Activate this skill when brainstorming, designing, or expanding a video game concept, worldbuilding, or game mechanics (economy, politics, demographics, races/factions, reputation, story, quests, onboarding, or 3D/2D core loops). Enforces Thinking First, Zero Speculation (ask before deciding), external benchmark references, and deep systemic cause-and-effect interrogation.
---

# 🎮 Skill 1/5: Game SDLC — Critical World & Systems Brainstorming

Panduan operasional tahap awal pengembangan video game untuk membedah ide secara kritis, menguji sebab-akibat lintas aspek dunia, menarik referensi game nyata, dan mencegah celah desain sebelum masuk ke penulisan lore maupun kode.

---

## 0. Protokol Mutlak: Thinking First, Zero Speculation & Anti-Sycophancy
1. **Zero Speculation (Wajib Tanya Dulu Sebelum Memutuskan):**
   - Dilarang keras mengarang lore, menetapkan angka ekonomi, memilih engine, atau menutup celah aturan permainan secara sepihak.
   - Petakan fakta menjadi 2 kolom eksplisit: **`KNOWN CANON` (Sudah Ditetapkan Pengguna)** vs **`AMBIGUOUS / MISSING` (Belum Jelas)**.
   - Setiap ada parameter yang belum jelas atau berbenturan, **HENTIKAN pengambilan keputusan** dan ajukan **Pertanyaan Klarifikasi Terprioritas** (maks. 5 pertanyaan tajam beserta opsi & dampak masing-masing).
2. **Protokol Delegasi ("Mode Pasrah" tetap Wajib Konfirmasi Akhir):**
   - Jika pengguna eksplisit menyerahkan suatu aspek (*"pasrah / terserah / pilihkan"*), agen **tidak langsung mengunci diam-diam**, melainkan: (a) menyajikan 2–3 opsi konkret berbasis referensi game nyata, (b) memeringkatnya dengan **Hybrid Veto + TOPSIS**, lalu (c) meminta **1 konfirmasi persetujuan akhir** sebelum menyimpannya sebagai `[APPROVED-DELEGATED-CANON]`.
3. **Anti-Sycophancy & Impossible Gate:**
   - Dilarang memuji kosong (*"Ide game yang keren!"*). Jika ide melanggar batas teknis/matematis/scope solo-dev (misal: *"MMORPG 10.000 pemain real-time physics tanpa biaya server"*), nyatakan tegas di kalimat awal: **`IMPOSSIBLE / NOT FEASIBLE karena [bukti teknis/biaya]`**, bedah sisi positif & negatifnya, lalu tawarkan kompromi realistis.

---

## 1. Kewajiban Riset Referensi Eksternal (Benchmark Nyata)
Setiap sesi brainstorming mekanik atau dunia **wajib** menyertakan minimal **2–3 referensi game rilis nyata** (gunakan pencarian web atau [`trend-research`](../trend-research/SKILL.md) bila perlu) sebagai pembanding empiris:
- Sebutkan **bagaimana game referensi tersebut menyelesaikan masalah serupa** dan **apa kelemahannya** (contoh: ekonomi Faucet-Sink *EVE Online / Albion Online*, reputasi faksi *Fallout: New Vegas*, simulasi demografi/politik *Mount & Blade II: Bannerlord / Victoria 3*, quest konsekuensial *The Witcher 3*, atau arsitektur *Godot 4 / Unity / Three.js*).
- Dilarang merancang mekanik kompleks di ruang hampa tanpa tolok ukur.

---

## 2. Matriks Interogasi Kausalitas 8-Dimensi (Wajib Diuji Silang)
Jangan pernah membahas satu fitur secara terisolasi. Uji efek berantai (**Sebab → Mekanisme → Akibat Langsung → Efek Samping Sistemik**) lintas 8 dimensi berikut:

| # | Dimensi Sistem | Pertanyaan Kritis yang Wajib Diuji (Sebab-Akibat) |
|---|---|---|
| **1** | **Demografi & Geografi** | Siapa populasi tiap wilayah, berapa rasionya, sumber daya alam apa yang langka/melimpah, dan bagaimana geografi membatasi jalur dagang, cuaca, serta ukuran/jarak tempuh map (2D/3D)? |
| **2** | **Ras, Biologi & Budaya** | Apa batasan biologis/sosial tiap ras/kelompok? Mengapa ras A membenci atau bergantung pada ras B secara material (bukan sekadar "jahat dari lahir")? |
| **3** | **Ekonomi (Faucet, Sink & Rantai Pasok)** | Dari mana uang/material lahir (*Faucet*) dan ke mana musnahnya (*Sink*)? Jika monster menjatuhkan uang/gear, dari mana asalnya secara logis? Jika desa diserang, apakah harga pangan/besi naik? |
| **4** | **Politik, Hukum & Kekuasaan** | Siapa yang memungut pajak dan menegakkan hukum? Apa respons sistemik penjaga/penguasa jika pemain mencuri, membunuh NPC penting, atau memonopoli pasar? |
| **5** | **Reputasi & Relasi Faksi** | Apakah reputasi bersifat lokal/per-faksi (*Zero-Sum Standing*: membantu Serikat Pedagang = dibenci Serikat Buruh) dan bagaimana kabar kejahatan pemain menyebar (apakah ada saksi hidup)? |
| **6** | **Story & Quest Organik** | Bagaimana gesekan ekonomi, ras, dan politik di atas melahirkan konflik utama (*Main Story*) dan masalah harian warga (*Side Quest*) secara kausal (bukan quest tempelan)? |
| **7** | **Core Gameplay Loop & 3D/Spatial Scope** | Apa aksi konkret pemain setiap **30 detik** (mikro: kombat/interaksi), **15 menit** (meso: quest/eksplorasi), dan **2 jam** (makro: progresi karakter/dunia)? Jika 3D, bagaimana perspektif kamera dan navigasi ruangnya? |
| **8** | **Onboarding & 15 Menit Pertama** | Bagaimana pemain mempelajari sistem yang dalam ini tanpa dibanjiri teks (*info-dumping*) atau terbentur lonjakan kesulitan mendadak (*Introduce → Safe Practice → Mastery Test*)? |

> **Catatan Kausalitas Linear vs Bercabang (DAG):** Pastikan setiap cabang pilihan pemain memiliki rantai sebab-akibat yang konsisten dan deterministik (*Directed Acyclic Graph* / *State Flags*). Alur murni satu jalur (*strict linear*) hanya boleh dipakai pada bagian yang telah disetujui pengguna sebagai sekuens sinematik tetap.

---

## 3. Evaluasi Opsi Desain (Positif, Negatif & Hybrid Veto-TOPSIS)
Saat terdapat $\ge 2$ pilihan mekanik, engine, atau arah dunia:
1. Jabarkan **Sisi Positif (*Benefit / Fun & Depth*)** dan **Sisi Negatif (*Cost / Complexity & Exploit Risk*)** tiap opsi.
2. Gunakan pemeringkatan **Hybrid Veto + TOPSIS** (Kriteria default: $C_1$ Kedalaman Kausalitas & Gameplay `0.30`, $C_2$ Bukti Keberhasilan Referensi `0.20`, $C_3$ Kelayakan Teknis/Scope `0.25` [Veto jika `0`], $C_4$ Risiko Eksploit/Imbalance `0.15` [Cost], $C_5$ Beban Produksi Aset/Kode `0.10` [Cost]).

---

## 3b. Realitas Produksi (tanyakan bila belum ada)
- **Prototipe dulu:** core loop 30 detik diuji ke pemain nyata sebelum membuat konten, lore panjang, atau aset final.
- **Batas produksi:** jumlah orang, jam per minggu, anggaran, target platform dan spesifikasi minimum. Fitur yang melebihi batas ini dipotong atau ditunda.
- **Aksesibilitas sejak desain:** kontrol bisa diubah, ukuran teks, tidak bergantung pada warna saja, dan subtitle yang jelas (empat keluhan tersering menurut Game Accessibility Guidelines).
- **Monetisasi & rating:** tidak memanipulasi pemain (peluang gacha ditampilkan, tanpa tekanan palsu, perlindungan anak); syarat rating usia dan toko di negara target dicek ke sumber resminya.

---

## 4. Kontrak Output & Handoff (`WORLD_SYSTEM_SPEC.md`)
Setelah seluruh pertanyaan klarifikasi dijawab dan disetujui pengguna, rangkum hasil yang sudah terkunci ke artefak serah-terima (atau blok spesifikasi terstruktur) untuk diteruskan ke [`game-story-keeper`](../game-story-keeper/SKILL.md) dan [`game-review`](../game-review/SKILL.md):
1. **Core Pillars & Reference Benchmarks** (2–3 game acuan + pembeda utama).
2. **Causal World Matrix** (aturan baku Ekonomi, Politik, Demografi, Ras, Reputasi, dan efek silangnya).
3. **Canonical ID Prefix Convention** (`item_<type>_<slug>`, `npc_<faction>_<slug>`, `faction_<slug>`, `quest_<region>_<slug>`, `flag_<domain>_<state>`) agar desain dan kode selalu berbicara dengan ID yang sama.
4. **Core Loop (30s / 15m / 2h) & Onboarding Plan**.
5. **Open Questions Log** (harus `0` untuk fitur yang lanjut ke tahap berikutnya).
