# Remotion Microstock Boilerplate

Kerangka proyek **Remotion 4K** yang dapat dipakai ulang (*config-driven*) untuk produksi massal klip microstock (**Adobe Stock** & **Shutterstock Video**). Dirancang agar bebas angka/daftar klip *hardcoded* — cukup ganti `project.config.json`, `themes.ts`, `variant-presets.json`, `catalog.md`, dan komposisi di `src/compositions/` saat membuat proyek niche baru.

---

## 1. Setup Sebagai GitHub Template Repository

1. Buka repository GitHub `taqin98/remotion-microstock-boilerplate` → **Settings** → centang **Template repository**.
2. Setiap kali membuat proyek niche baru (misalnya `remotion-christmas-2026`):
   - Klik tombol **Use this template → Create a new repository** di GitHub, **atau**
   - Jalankan di folder tujuan mana pun:
     ```bash
     npx degit taqin98/remotion-microstock-boilerplate remotion-christmas-2026
     cd remotion-christmas-2026
     npm install
     ```

---

## 2. Alur Kustomisasi untuk Niche Baru

Saat membuat proyek baru (contoh: tema Christmas & New Year 2027), ubah bagian berikut:

1. **`project.config.json`** — Daftarkan nama file katalog (`catalogFile`), target jumlah klip (`expectedClipCount`, atau `null` jika dinamis), daftar folder niche (`niches`), dan spesifikasi setiap master (`masters`, termasuk `isOverlayNiche: true` untuk niche ProRes Alpha / Green Screen).
2. **`src/config/themes.ts`** — Ganti daftar palet warna OKLCH (misalnya `crimsonGold`, `nordicFrost`, `emeraldPine`, `midnight2027`) menggunakan helper `buildThemeDefinition` dari `src/utils/colorMath.ts`.
3. **`src/config/variant-presets.json`** — Definisikan mutasi props varian (`m01a`, `m01b`, dst.). Prefix sebelum underscore pada nama file klip (`m01a_...`) harus cocok dengan key di file ini.
4. **`catalog.md`** — Tulis daftar klip + judul/deskripsi/kategori/keyword Adobe Stock & Shutterstock sesuai format yang diparse `scripts/sync-metadata.mjs`.
5. **`src/compositions/` & `src/Root.tsx`** — Implementasikan komposisi visual (WebGL shader quad via `FullScreenShaderQuad` atau React/SVG loop via `getCircularPhase`), lalu daftarkan `<Folder>` dan `<Composition>` secara statis di `src/Root.tsx` agar sidebar editing Remotion Studio aktif penuh.

---

## 3. Perintah CLI Utama

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Buka Remotion Studio (`remotion studio src/index.ts`) |
| `npm run typecheck` | Validasi TypeScript strict (`tsc --noEmit`) |
| `npm run sync:metadata` | Parse `catalog.md` + `project.config.json` → `src/data/clips-metadata.json` |
| `npm run export:csv` | Validasi aturan Adobe Stock & Shutterstock Video → `dist/metadata/*.csv` |
| `npm run render:dry` | Cek daftar render, deteksi arsitektur CPU (`arm64`/`x64`), & codec tanpa render |
| `npm run render:batch` | Jalankan batch render produksi 4K ke `dist/renders/` |

### Flag Filter Batch Render
```bash
# Render 1 niche saja dan lewati file yang sudah ada
node scripts/render-batch.mjs --niche=1 --skip-existing

# Smoke test cepat resolusi 10% untuk 1 master
node scripts/render-batch.mjs --master=M01 --scale=0.1 --limit=2

# Render klip tertentu
node scripts/render-batch.mjs --clip=m01a_sample_loop_169.mp4,m02a_sample_frame_alp.mov
```

---

## 4. Catatan Arsitektur & Kepatuhan Agensi

- **Auto-Concurrency `arm64` vs `x64`**: `scripts/render-batch.mjs` otomatis mendeteksi Apple Silicon (`os.arch() === 'arm64'`, concurrency `4`–`6`) dan Intel Mac (`x64`, concurrency `1`) dengan renderer OpenGL `angle`.
- **Browser Custom (macOS lawas)**: Jika menjalankan Chromium lokal khusus, set environment variable `REMOTION_BROWSER_EXECUTABLE=/path/to/Chromium` atau flag `--browser-executable=...`.
- **Output Dual Overlay**: Untuk master dengan `isOverlayNiche: true`, akhiran nama file `*_alp.mov` otomatis dirender sebagai **ProRes 4444 Alpha (`yuva444p10le`)** dan `*_gs.mp4` sebagai **H.264 Chroma Key (`#00FF00`)**.
- **Validasi CSV Ketat (`scripts/export-csv.mjs`)**:
  - Nama file `<= 30` karakter, huruf kecil, tanpa spasi.
  - Adobe Stock: Title `<= 70` karakter, tanpa koma, bebas istilah teknis (`4k`, `hd`, `uhd`, `1080p`, `30fps`, `60fps`, `prores`), `15`–`49` keyword.
  - Shutterstock Video: hanya menerima kategori resmi **Video** (termasuk `Holidays`, `Backgrounds/Textures`, `Arts`, `Signs/Symbols`, `Technology`), `1`–`2` kategori, `7`–`50` keyword, dan menolak kategori khusus foto (`Abstract`, `Vintage`, `Miscellaneous`, dll.).
