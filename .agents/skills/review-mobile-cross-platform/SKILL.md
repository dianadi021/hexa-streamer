---
name: review-mobile-cross-platform
description: Activate this skill when reviewing Flutter (Dart) or React Native (TypeScript) mobile apps - state management, lifecycle, offline-first, performance, secure storage, accessibility, and store readiness.
---

# 📱 Skill: Review Flutter & React Native

Native Android Kotlin → `review-android-kotlin`. Keamanan umum → `review-security`. Aturan UI (4-state, bottom action, input angka) mengikuti AGENTS.md §4.6.

## 0. Protokol
Review hanya diff atau file yang disebut user; jika tidak jelas, tanyakan. Setiap temuan wajib `file:line`. Jalankan: Flutter `flutter analyze` · `flutter test` · `dart format --set-exit-if-changed .`; RN `tsc --noEmit` · `eslint` · `jest`. E2E: Detox/Maestro/`integration_test` untuk alur kritis.

## 1. Checklist
### A. Arsitektur & Typing
- [ ] Pemisahan UI / state / data (Riverpod, Bloc, Provider / Zustand, Redux Toolkit, React Query). Tidak ada logika bisnis/HTTP di widget/komponen.
- [ ] Dart: null-safety, `strict-casts`, model immutable (`freezed`/`equatable`). RN: TS strict, tanpa `any`.
- [ ] Kontrak API tervalidasi/ber-tipe pada batas sistem.
### B. Lifecycle & Memori
- [ ] Dispose `Controller`/`StreamSubscription`/`Timer` (Flutter); cleanup `useEffect`, listener, subscription (RN).
- [ ] Tidak ada `BuildContext` dipakai setelah `await` tanpa cek `mounted`.
- [ ] Request dibatalkan saat layar ditutup; tidak ada request per item list.
### C. UI/UX
- [ ] 4-state (Loading/Empty/Error/Success), pull-to-refresh, retry.
- [ ] Primary action di bottom bar + safe area; keyboard tidak menutup field (`SafeArea`, `KeyboardAvoidingView`).
- [ ] Input angka: `KeyboardType.number` + `FilteringTextInputFormatter.digitsOnly` / sanitasi regex; moneter integer sen.
- [ ] Submit terkunci saat proses; guard form dirty; teks panjang `ellipsis`.
- [ ] Aksesibilitas: `Semantics`/`accessibilityLabel`, target ≥ 48dp/44pt, dukungan font scaling & dark mode.
### D. Performa
- [ ] List besar: `ListView.builder`/`FlatList`/`FlashList` + key stabil; `const` widget / `memo`/`useCallback` bila terukur.
- [ ] Gambar di-cache & di-resize; tidak ada kerja berat di UI thread (`compute`/isolate, worklet).
### E. Offline & Jaringan
- [ ] Strategi offline jelas (cache, antrean mutasi idempoten, resolusi konflik); timeout, retry backoff; status koneksi ditangani.
### F. Keamanan
- [ ] Token di Keychain/Keystore (`flutter_secure_storage`/`react-native-keychain`), bukan `SharedPreferences`/`AsyncStorage`.
- [ ] Tidak ada secret/API key privat di bundle; certificate pinning untuk aplikasi sensitif; deep link divalidasi; log produksi tanpa PII.
- [ ] Obfuscation/minify rilis (`--obfuscate`, Hermes/ProGuard).
### G. Rilis
- [ ] Versi/build number otomatis, signing via CI secret, izin (permission) minimal & dijelaskan, kebijakan privasi sesuai store, crash reporting (Sentry/Crashlytics).

- [ ] Syarat toko dicek saat rilis: `targetSdk` Play dan page size 16 KB (lihat `review-android-kotlin` §E2), *privacy manifest* + label privasi App Store. SDK pihak ketiga ikut diperiksa.
- [ ] Versi Flutter/React Native masih didukung; dependensi native RN kompatibel dengan New Architecture.
- [ ] Performa diukur di build release pada perangkat kelas bawah, bukan emulator/debug.

## 2. Format Laporan
Format §7 AGENTS.md. Severity: **BLOCKER** (crash, secret/token tidak aman, data loss) · **MAJOR** (leak, jank, state salah, tanpa offline handling) · **MINOR** · **NIT**.
