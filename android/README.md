# WANRIFAL CRAFT — Android Kotlin + JavaScript Project

Proyek Android ini membungkus aplikasi web **WANRIFAL CRAFT** (React + TypeScript/JavaScript + Canvas 2D) ke dalam aplikasi Android native menggunakan **Kotlin** (`MainActivity.kt`), `WebViewAssetLoader`, dan jembatan `@JavascriptInterface` (`AndroidBridge`) agar fitur ekspor **PNG/JPG, PDF, Excel (`.xlsx`), CSV, dan JSON** serta unggah gambar berjalan native di perangkat Android.

## Struktur Utama
- `app/src/main/java/com/petakgrid/studio/MainActivity.kt` — Activity Kotlin yang memuat aset web offline melalui `WebViewAssetLoader`, menangani pemilih file/galeri Android (`onShowFileChooser`), dan menyediakan `AndroidBridge.saveFileBase64(...)` untuk menyimpan file ekspor ke folder `Downloads/WANRIFAL_CRAFT` serta membuka menu Share Android.
- `app/src/main/assets/www/` — Hasil build produksi dari web app (`dist/`) yang dimuat oleh WebView.
- `../src/utils/androidBridge.ts` — Jembatan JavaScript (`window.AndroidBridge`) yang otomatis mendeteksi lingkungan Android WebView.

## Cara Build menjadi File `.apk`
1. Setiap kali ada perubahan pada kode web (`src/`), sinkronkan bundle JavaScript ke folder aset Android:
   ```bash
   npm run android:sync
   ```
2. Buka folder `android/` di **Android Studio** (JDK 17, Android SDK 35), lalu pilih **Build > Build Bundle(s) / APK(s) > Build APK(s)**.
3. Atau lewat terminal di dalam folder `android/` (pastikan Gradle & Android SDK sudah terpasang):
   ```bash
   gradle assembleDebug
   ```
   File APK hasil build akan berada di `android/app/build/outputs/apk/debug/app-debug.apk`.
