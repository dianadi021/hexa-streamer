---
name: test-client-io
description: Activate this skill when writing, executing, or auditing client/frontend Input/Output (I/O) tests, UI/UX layout & semantic structure compliance, input regex/sanitization, and generating testability refactor reports across Web (Vue/React), Android (Kotlin/Compose), and Desktop (Tauri/Electron/Native).
---

# 🧪 Skill: Client I/O Testing, UI/UX Verification & Refactor Analysis

Panduan operasional lintas-platform (Web, Android, Desktop) untuk menguji kontrak Input/Output (I/O) secara dinamis, memverifikasi kepatuhan struktur semantik UI/UX, serta menghasilkan analisis dan rekomendasi refactor berbasis bukti pengujian.

---

## 0. Protokol Eksekusi (Wajib)
1. **Identifikasi Stack & Runner:** Baca `CONTEXT.md` atau `package.json` / `build.gradle.kts` / `Cargo.toml` untuk menentukan test runner:
   - **Web / Desktop Hybrid (Vue 3, React, Inertia, Electron, Tauri UI):** `vitest run` (+ `@vue/test-utils` atau `@testing-library/react` & `@testing-library/user-event`).
   - **Android Native (Kotlin / Jetpack Compose):** `./gradlew testDebugUnitTest` (`runTest`, `Turbine`, Compose Test Rule via Robolectric).
   - **Desktop Core / Installer (Tauri Rust / Electron Main / Native):** `cargo test` / IPC mock test + *headless binary smoke launch* (aplikasi berjalan & keluar dengan `exit code 0`).
2. **Zero Console/Runtime Error:** Setiap test wajib gagal jika memicu `console.error`, unhandled promise rejection, Vue/React warning, atau uncaught exception.
3. **No Real Network / OS Side-Effects:** Seluruh panggilan HTTP, database lokal, atau IPC bridge wajib di-mock (`vi.mock`, `MSW`, `FakeRepository`, `mockIPC`).

---

## 1. Matriks Vektor Uji Input/Output (Wajib Diuji)

Setiap komponen form, halaman, atau view model wajib diuji terhadap **5 Kontrak I/O** berikut:

| # | Dimensi Uji | Input yang Disuntikkan (Test Vector) | Output yang Wajib Terbukti (Assertion) |
| :--- | :--- | :--- | :--- |
| **1** | **Input Sanitization & Numeric Regex** | Suntikkan string ilegal ke field angka/uang/telepon/OTP/pengukuran: `"1e5"`, `"+-10"`, `"abc"`, `"10..50"`, `"   "`, `"-99"`, serta digit non-ASCII `"١٢٣"`. | Field tidak memakai `<input type="number">` polos. Detail per platform (responsive mobile, paste, IME, Android) di Lampiran F. Untuk integer/moneter: hanya digit ASCII `/^\d+$/` (setelah unmask separator ribuan) yang diterima & output moneter bertipe integer/`bigint`/`Long` (bebas `float`). Untuk pengukuran desimal non-moneter: hanya pola `/^\d+([.,]\d{1,4})?$/` yang lolos. |
| **2** | **Semantic Layout & Bottom Action (semua platform)** | Render Form, Modal, Drawer, atau layar transaksi pada viewport kecil (360×640) dan besar (1280×800); isi konten panjang; buka keyboard. | Primary Action berada di slot bawah dengan urutan `[Cancel (Kiri)] → [Submit (Kanan)]`, tetap terlihat (sticky) dan tidak tertutup keyboard/safe area. Lihat Lampiran C (matriks per platform & assertion posisi). |
| **3** | **4-State View & Text Overflow** | Suntikkan 4 kondisi state (`Loading`, `Empty []`, `Error`, `Success`) + teks ekstrem (200 karakter tanpa spasi & nominal `999999999999`). | Keempat state me-render elemen semantik yang sesuai (skeleton, empty CTA, tombol retry, data valid) tanpa crash; teks panjang ter-truncate tanpa merusak struktur action bar. |
| **4** | **Idempotency & Anti-Double-Submit** | Simulasikan *rapid double/triple click* pada tombol submit saat proses async berlangsung. | Handler submit/API/IPC hanya terpanggil **tepat 1 kali**; tombol berubah menjadi `disabled` / `aria-busy="true"` selama loading. |
| **5** | **Keyboard, Focus & Dirty Guard** | Ubah isi field (`isDirty = true`), lalu tekan `Esc` / klik tombol *Cancel/Back*; uji tekan `Enter` saat submit dan validasi gagal. | Saat `isDirty`, aksi keluar dicegat oleh konfirmasi; saat validasi gagal, pesan error memiliki role semantik (`role="alert"` / `aria-invalid="true"` / `SemanticsProperties.Error`) dan submit diblokir. |

---

## 2. Rubrik Analisis Testability & Trigger Refactor

Jika saat penulisan atau eksekusi test ditemukan kondisi di bawah ini, agen **wajib** mengeluarkan rekomendasi refactor pada laporan:

1. **Tight Coupling (Sulit Di-mock):** Komponen UI memanggil `axios`/`fetch`/IPC/DAO langsung di dalam template atau handler tombol → **Refactor:** Ekstrak ke Composable / Custom Hook / ViewModel; ubah komponen menjadi *stateless presentational* (input via `props`/`state`, output via `emits`/lambda).
2. **Ad-hoc Input / Button (Tidak Standar):** Menggunakan `<input>` atau `<button>` mentah di halaman fitur alih-alih komponen atomik (`<BaseNumericInput>`, `<BaseButton>`) → **Refactor:** Ganti dengan reusable component terpusat agar aturan regex, loading lock, dan styling konsisten.
3. **Non-Semantic Structure:** Tombol form diletakkan di dalam `<div>` sembarangan tanpa landmark `<footer>` / `bottomBar` atau tanpa label aksesibilitas → **Refactor:** Pindahkan ke slot footer semantik pada layout wrapper (`<BaseModal>`, `<BaseFormLayout>`, `<BaseScaffold>`).
4. **Implicit Float Arithmetic:** Perhitungan diskon, pajak, atau subtotal di frontend memakai operasi desimal JS/Float biasa → **Refactor:** Konversi ke integer sen / `bigint` / `BigDecimal`.

---

## 3. Format Laporan Standar (I/O Verification & Refactor Report)

Gunakan format ini di dalam bagian **Temuan** (AGENTS.md §7) untuk melaporkan hasil pengujian sekaligus menjadi referensi refactor bagi pengguna:

```markdown
Status I/O: PASS | FAIL | NEEDS REFACTOR
Stack & Runner: <Web-Vitest | Android-JUnit/Compose | Desktop-IPC> (<X> passed, <Y> failed)
Skor Testability: HIGH (Modular) | MEDIUM | LOW (Coupled / Butuh Refactor)

### 1. Matriks Verifikasi I/O & UI/UX
- [PASS/FAIL] 1. Input Regex & Presisi Moneter: <bukti input "1e5" / "abc" ditolak & bebas float>
- [PASS/FAIL] 2. Struktur Semantik & Bottom Action: <bukti tombol berada di footer/bottomBar>
- [PASS/FAIL] 3. 4-State View & Overflow Resilience: <bukti Loading, Empty, Error, Success & truncate>
- [PASS/FAIL] 4. Idempotency (Anti-Double-Submit): <bukti klik ganda hanya memicu 1x output>
- [PASS/FAIL] 5. Keyboard, A11y & Dirty Form Guard: <bukti role semantik & proteksi unsaved changes>

### 2. Analisis & Rekomendasi Refactor
[PRIORITY: HIGH | MEDIUM | LOW] path/to/File.ext:LINE — <Judul Masalah>
  Gejala I/O: <mengapa test gagal atau sulit diuji>
  Akar Masalah: <pelanggaran standar input / layout / coupling>
  Rekomendasi Refactor:
  ```<lang>
  // Potongan kode perbaikan yang direkomendasikan
  ```
```

---

## Lampiran B: Cypress E2E & Component Testing
- **Cakupan:** E2E hanya untuk alur kritis (login, checkout/pembayaran, CRUD utama); sisanya unit/component test. Cypress Component Testing untuk komponen `Base*`.
- **Selector:** utamakan yang dilihat pengguna (role + nama aksesibel, label); `data-cy`/`data-testid` untuk struktur atau elemen tanpa role unik. Dilarang class CSS/XPath. Dilarang `cy.wait(<ms>)` statis; gunakan `cy.intercept(...).as()` + `cy.wait('@alias')` dan assertion retry-able.
- **Isolasi:** state via `cy.session()` + seed API/`cy.task` (bukan UI login berulang); tiap spec independen; backend eksternal di-stub, backend sendiri di-test pada environment CI dengan DB terisolasi.
- **Matriks wajib per form kritis:** input angka sanitasi (`1e5`, `-1`, huruf), double-submit terkunci, 4-state (intercept delay/empty/500), guard dirty-exit, navigasi keyboard (`Tab`/`Enter`/`Esc`), a11y (`cypress-axe`).
- **CI:** `cypress run` headless, retry `retries: { runMode: 1 }` hanya dengan tiket flaky, simpan screenshot/video saat gagal, `--record` opsional.
- Nuxt/Vue: jalankan terhadap build produksi (`nuxt build && preview`) untuk E2E rilis.


---

## Lampiran C: Standar Layout Konsisten Lintas Platform (Web · Desktop · Android)
Satu aturan, implementasi per platform lewat komponen base. ID baku: `bottom-action-bar`, `btn-cancel`, `btn-submit`. Proyek Android yang komponen base-nya sudah memakai `testTag("BottomActionBar")` (LunaCycle, TargetIn) mempertahankannya; test mengikuti tag di komponen base proyek, satu gaya per proyek.

| Platform | Komponen/slot wajib | Penanganan bawah layar | Cara uji |
|---|---|---|---|
| **Web (Vue/Nuxt/React)** | `BaseModal`/`BaseFormLayout` slot `#footer` → `<footer data-testid="bottom-action-bar">` | `position: sticky; bottom: 0`, `padding-bottom: env(safe-area-inset-bottom)` | Vitest/Testing Library (role + urutan DOM) + Cypress/Playwright (bounding box) |
| **Desktop (Tauri/Electron)** | Komponen web sama; dialog native hanya via wrapper | Footer tetap terlihat saat window di-resize (min 800×600); `Esc`/`Enter` terhubung | Cypress/Playwright pada webview, uji resize; IPC di-mock |
| **Android Compose** | `BaseScaffold(bottomBar = { BottomActionBar(...) })` | `Modifier.navigationBarsPadding().imePadding()`; konten scrollable di atasnya | `testTag("bottom-action-bar")`, Compose UI test + screenshot test; layar kecil & font scale 1.3 |
| **Flutter** | `BaseScaffold` → `bottomNavigationBar`/`persistentFooterButtons` | `SafeArea`, `resizeToAvoidBottomInset` | `flutter_test` + `Key('bottom-action-bar')`, golden test |
| **React Native** | `BaseScreen` footer di luar `ScrollView` | `SafeAreaView` + `KeyboardAvoidingView` | RNTL `testID` + Detox/Maestro |

**Assertion posisi (wajib, bukan hanya "elemen ada"):**
- Web/Desktop (Cypress): `cy.get('[data-testid=bottom-action-bar]').then($f => { const r = $f[0].getBoundingClientRect(); expect(r.bottom).to.be.at.most(Cypress.config('viewportHeight')) })` dan `btn-submit` berada di kanan `btn-cancel` (`left` lebih besar); footer terlihat tanpa scroll pada konten panjang.
- Compose: `onNodeWithTag("btn-submit").assertIsDisplayed()` dengan `assertPositionInRootIsEqualTo`/bounds di bawah konten dan di kanan `btn-cancel`; tetap terlihat dengan IME terbuka.
- Varian `danger` (hapus/reset) terpisah + dialog konfirmasi; tombol primary hanya satu per footer.
- Konsistensi: tidak ada `<button>`/`Button` mentah di halaman fitur (lint rule `no-restricted-syntax`/detekt custom rule atau grep di CI); spacing mengikuti token 4/8px.

## Lampiran D: Konsumsi Amplop API di Client (Kontrak Lintas Backend–Client)
Client memiliki **satu** API wrapper (`apiClient`) yang mem-parse amplop AGENTS.md §4.5; test mocking (MSW / `cy.intercept` / MockWebServer / `http_mock_adapter`) memakai fixture amplop sah:
- [ ] Sukses: UI membaca `data`, pagination dari `meta.pagination`; `message` tidak dipakai sebagai logika.
- [ ] `422`: `errors[].field` dipetakan ke field form (`aria-invalid`, pesan di bawah field, fokus ke field pertama yang gagal).
- [ ] `401`: sesi dibersihkan + redirect login (tanpa loop); `403`: halaman/ aksi ditolak dengan pesan; `429`: hormati `Retry-After`; `5xx`: state Error + retry.
- [ ] **Respons non-amplop** (gateway 502 HTML, timeout, offline) tidak membuat crash: tampil state Error generik; `request_id` ditampilkan untuk dukungan bila ada.
- [ ] Logika kontrol memakai `error_code` (stabil), bukan teks `message`.

## Lampiran E: Standar Industri Tambahan
- **Piramida:** unit/component (Base*, composable/ViewModel) → integration (halaman + API mock) → E2E kritis saja (Cypress/Playwright; Compose UI test/Maestro untuk Android). Selector mengikuti Lampiran B; di Android gunakan semantics/teks aksesibel, lalu `testTag`.
- **Visual & A11y:** screenshot/golden test untuk Base* dan layar kunci; `cypress-axe`/`axe-core`, Android Accessibility Test Framework; target sentuh ≥ 44px/48dp.
- **Deterministik:** waktu/random/jaringan di-fake; animasi dimatikan di test; tanpa `cy.wait(ms)`.
- **Responsif & kompatibilitas:** viewport matrix (360, 768, 1280), font scale 1.3, dark mode, locale (id/en) untuk teks panjang.
- **CI gate:** unit+component+E2E+a11y; artefak screenshot/video saat gagal ([`devops-ci-cd`](../devops-ci-cd/SKILL.md)).

---

## Lampiran F: Standar Input Angka (Web Responsive, Desktop, Android)
Satu komponen base per platform (`BaseNumericInput` / `BaseNumericField`) menjadi satu-satunya pintu input angka. Halaman fitur dilarang membuat input angka sendiri.

### Web & Desktop (termasuk mode responsive mobile)
- **Wajib:** `<input type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" enterkeyhint="done">`. Desimal non-moneter: `inputmode="decimal"`. **Dilarang `type="number"`** (menerima `e`, `+`, `-`; scroll wheel mengubah nilai; leading zero hilang; perilaku berbeda antar browser).
- `inputmode` memunculkan keypad angka di browser mobile, jadi UX mobile tetap baik tanpa `type="number"`. OTP: tambah `autocomplete="one-time-code"`.
- **Sanitasi di `input`, `paste`, `drop`, dan IME/composition:** hapus non-digit ASCII, termasuk digit Arab/Devanagari (`١٢٣`) dan spasi, lalu normalisasi `,`/`.` sesuai locale. Jangan memotong saat `compositionstart` sebelum `compositionend`.
- Format ribuan hanya untuk tampilan. Nilai model adalah integer sen/`bigint`/string digit. Caret tidak melompat saat memformat. Batas `maxlength`/min/max divalidasi di komponen.
- **Uji otomatis (Cypress/Playwright/Vitest):**
  - `cy.get('[data-testid=input-amount]').should('have.attr','type','text').and('have.attr','inputmode','numeric')`.
  - Ketik `1e5`, `+-10`, `abc`, `10..50`, `٢٣`: nilai akhir hanya digit yang valid.
  - Paste `"1,000abc"` dan `"-99"` menghasilkan nilai yang sudah disanitasi.
  - Pada viewport 360×640 (mode mobile, emulasi `isMobile`), atribut `inputmode` tetap ada dan footer tidak tertutup keyboard.
  - Submit mengirim integer, bukan string terformat.
- **Guard di CI:** lint/grep melarang `type="number"` dan `<input` mentah di luar komponen base (ESLint `no-restricted-syntax` / `vue/no-restricted-html-elements`).

### Android (Compose, Flutter, React Native)
- **Compose:** hanya lewat `BaseNumericField(value: String, onValueChange, ...)` dengan `KeyboardOptions(keyboardType = KeyboardType.Number, imeAction = ImeAction.Done)` (OTP/PIN: `NumberPassword`). `onValueChange` hanya menerima `^\d*$`; format ribuan lewat `VisualTransformation` dengan `OffsetMapping` yang benar. State disimpan sebagai `Long`/digit string, bukan `Float`/`Double`.
- **Flutter:** `keyboardType: TextInputType.number` + `FilteringTextInputFormatter.digitsOnly` di dalam `BaseNumericField`. **RN:** `keyboardType="number-pad"` + sanitasi regex di `onChangeText`.
- **Reusable:** aturan, label, error, dan test tag ada di satu komponen; layar fitur tidak memakai `TextField`/`TextInput` mentah (detekt/lint rule atau grep di CI).
- **Uji otomatis (Compose UI test):**
  - `onNodeWithTag("input-amount").performTextInput("1e5abc")` lalu periksa hasilnya: `"15"` bila komponen menyaring karakter, atau nilai lama tetap bila komponen menolak seluruh input. Pilih satu perilaku per komponen base; keduanya tidak boleh meloloskan `e`.
  - Paste teks bercampur menghasilkan teks yang sudah disanitasi.
  - Test lain: nilai moneter diteruskan sebagai `Long`; error semantik (`SemanticsProperties.Error`) muncul bila kosong/di luar batas; keyboard IME `Done` menjalankan submit; font scale 1.3 tidak memotong nilai.
  - Satu test parametris untuk komponen base, lalu screen test cukup memeriksa pemakaian komponen (hindari duplikasi test per layar).

### Matriks Ringkas
| Aspek | Web/Desktop | Android |
|---|---|---|
| Komponen | `BaseNumericInput` | `BaseNumericField` |
| Tipe/Keyboard | `type=text` + `inputmode` | `KeyboardType.Number` / `number-pad` |
| Sanitasi | regex di input/paste/IME | `^\d*$` di `onValueChange` |
| Nilai model | integer sen/`bigint` | `Long`/digit string |
| Larangan | `type="number"` | `TextField` mentah/`Float` |
