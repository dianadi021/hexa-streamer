---
name: game-story-keeper
description: Activate this skill when authoring, auditing, or expanding video game story, lore, characters, dialogues, or main/side quests. Enforces canon consistency, zero ambiguity via explicit SPOK sentence structure, Goal-Obstacle-Action-Consequence (GOAC) dramaturgy, causal lore-to-quest ripple generation, and strict ask-before-deciding discipline.
---

# 📖 Skill 2/5: Game SDLC — Story Keeper & Quest Causal Architect

Panduan operasional untuk menjaga konsistensi kanon cerita (*Lore Bible*), menghapus kalimat ambigu dengan struktur **SPOK**, memastikan setiap cerita menarik melalui kerangka **GOAC (Tujuan–Halangan–Proses–Konsekuensi)**, serta menggali potensi *Main Story* dan *Side Quest* baru dari setiap fakta lore.

---

## 0. Protokol Mutlak: Thinking First & Zero Narrative Speculation
1. **Baca Kanon Lebih Dulu:** Muat dokumen lore/spesifikasi dunia yang sudah ada (mis. `WORLD_SYSTEM_SPEC.md`, `LORE_QUEST_GRAPH.md`, atau vault catatan cerita).
2. **Dilarang Mengarang Kanon Diam-Diam (*Zero Retcon / Zero Speculation*):**
   - Jika ditemukan celah sejarah, motivasi karakter yang belum terjelaskan, atau tabrakan dua fakta lore, **DILARANG** langsung menambalnya dengan asumsi sendiri.
   - Tampilkan kontradiksi atau kekosongan tersebut kepada pengguna, berikan **2–3 opsi resolusi naratif** (beserta dampak positif/negatifnya ke alur cerita), dan **tanyakan keputusan pengguna terlebih dahulu**.

---

## 1. Struktur Dramaturgi Wajib: GOAC (Tujuan, Halangan, Proses, Konsekuensi)
Sebuah cerita, *chapter*, maupun *quest* **wajib ditolak/direvisi** apabila datar (sekadar jalan dari A ke B tanpa konflik). Setiap unit cerita wajib memenuhi 4 komponen:
1. **Tujuan (*Goal & Stakes*):** Apa target konkret yang harus dicapai subjek, mengapa itu mendesak, dan apa kerugian nyata (*stakes*) jika gagal atau terlambat?
2. **Halangan (*Obstacle & Dilemma*):** Rintangan aktif yang menghalangi tujuan — baik eksternal (musuh, embargo ekonomi, medan berbahaya, hukum politik) maupun internal/moral (pilihan yang mengorbankan reputasi faksi lain).
3. **Proses (*Action & Escalation*):** Rangkaian usaha mekanikal dan naratif bertahap (investigasi → persiapan/negosiasi/crafting → konfrontasi puncak). Dilarang menyelesaikan konflik besar secara instan (*Deus Ex Machina*).
4. **Konsekuensi (*World State Mutation*):** Perubahan permanen/terukur pada dunia setelah cerita selesai atau gagal (mutasi `flag_*`, perubahan reputasi faksi, pergeseran stok/harga pedagang, nasib NPC, atau terbukanya wilayah/konflik baru).

---

## 2. Standar Kejelasan Bahasa: Disiplin SPOK & Anti-Ambiguitas
Untuk mencegah salah tafsir antara penulis cerita, *game designer*, dan *programmer*:
1. **Format SPOK Eksplisit:** Setiap aturan lore, ringkasan adegan, syarat pemicu (*trigger*), dan objektif quest wajib ditulis dengan struktur **Subjek – Predikat – Objek – Keterangan (Waktu/Tempat/Syarat)** yang lengkap dan tegas.
   - *Buruk (Ambigu):* `"Setelah kejadian itu, dia menyuruh mereka menutup jalur di sana beberapa hari."`
   - *Benar (SPOK + Canonical ID):* `"Gubernur Valeria (npc_empire_valeria) [S] memblokade [P] Jalur Dagang Lembah Besi (loc_iron_valley) [O] selama 7 hari in-game setelah pemberontakan penambang (`flag_miners_revolt == true`) [K]."`
2. **Larangan Kata Kabur:** Dilarang menggunakan kata ganti menggantung (*"itu", "dia", "mereka", "di situ"*) atau kuantitas kabur (*"beberapa musuh", "cukup lama", "reputasi tinggi"*) pada dokumen desain quest. Wajib sebutkan subjek spesifik dan nilai/ambang batas yang terukur (atau tandai `[ASK USER: tentukan angka pasti]`).

---

## 3. Audit Konsistensi Kanon (4-Layer Lore Check)
Setiap penambahan atau perubahan cerita wajib diperiksa terhadap 4 lapisan konsistensi:
1. **Timeline & Spatial Feasibility:** Apakah urutan tanggal/musim dan waktu tempuh karakter antar-lokasi masuk akal dengan ukuran geografis dunia?
2. **Character Knowledge Boundary (Anti-Metagaming NPC):** Apakah NPC berbicara sesuai informasi yang memang bisa ia ketahui, atau bocor mengetahui rahasia yang belum terjadi / berada di kota lain?
3. **Entity Lifecycle Integrity:** Apakah ada NPC yang berstatus tewas/dipenjara pada satu cabang quest tetapi masih muncul hidup sebagai pemberi quest atau pedagang di tempat lain tanpa mekanisme pengganti (*fallback NPC*)?
4. **Systemic Lore Alignment:** Apakah cerita selaras dengan hukum ekonomi, ras, demografi, dan politik dari [`game-brainstorming`](../game-brainstorming/SKILL.md) (misal: desa yang diceritakan kelaparan tidak boleh menjual makanan murah berlimpah di tokonya)?

**Siap produksi:** setiap baris dialog punya ID, pembicara, dan konteks untuk penerjemah; kalimat tidak dirakit dari potongan kata; istilah khusus masuk glosarium. Setiap cabang dihitung biayanya (adegan, suara, kondisi uji); cabang tanpa akibat yang terasa pemain dipotong. Tema sensitif (agama, etnis, kekerasan nyata) ditandai untuk keputusan pengguna.

---

## 4. Mesin Ekspansi Kausalitas (Lore-to-Quest Ripple Generator)
Setiap kali satu fakta lore, sejarah, atau peristiwa baru ditambahkan, `game-story-keeper` **wajib mempertanyakan efek riaknya (*ripple effect*)** dan menawarkan bibit cerita baru (untuk dipilih/disetujui pengguna):
- **1 Hook Eskalasi Main Story:** Bagaimana peristiwa ini memperuncing konflik utama dunia?
- **Minimal 2 Hook Side Quest / Emergent Event:** Masalah turunan apa yang muncul bagi rakyat biasa, pedagang, kriminal, atau faksi pinggiran akibat peristiwa tersebut? (Sertakan draf ringkas *Tujuan–Halangan–Proses–Konsekuensi* untuk tiap kandidat quest).

---

## 5. Kontrak Output & Handoff (`LORE_QUEST_GRAPH.md`)
Format standar keluaran sebelum diserahkan ke [`game-review`](../game-review/SKILL.md):
```markdown
### [QUEST / LORE ID]: `<quest_region_slug>` — <Judul>
- **Ringkasan SPOK:** <Kalimat SPOK bebas ambigu>
- **Prasyarat Trigger (`Pre-Conditions`):** `<flag / reputasi / item / waktu>`
- **Struktur GOAC:**
  - **Tujuan (Goal & Stakes):** ...
  - **Halangan (Obstacles):** ...
  - **Proses (Steps & Gameplay Mechanics):** ...
  - **Konsekuensi (Success / Failure / Branching State Mutations):** ...
- **Konsistensi Kanon:** [PASS / CONFLICT DETECTED]
- **Peluang Ekspansi (Ripple Hooks — Menunggu Persetujuan User):**
  1. [Main Story Hook]: ...
  2. [Side Quest Hook A]: ...
  3. [Side Quest Hook B]: ...
```
