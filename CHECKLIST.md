# Checklist Proyek Christmas 2026 & New Year 2027 (10 Niche · 34 Master · 204 Klip · 408 Listing)

Progres pengerjaan `remotion-christmas-2026`. Strategi eksekusi disusun agar **Niche 1 (`2027`) + Niche 2 (Holiday Overlays)** selesai dan langsung di-upload paling awal guna mengejar momentum puncak Desember 2026.

---

## Ringkasan Progres

| Bagian | Target | Status |
| :--- | :---: | :--- |
| Fondasi Konfigurasi, OKLCH Themes & Katalog 144 Klip | 1 setup | `[x]` Selesai |
| Niche 1 — New Year `2027` (`M01`–`M03`) | 18 klip | `[x]` Kode & visual check selesai |
| Niche 2 — Holiday Overlays (`M04`–`M06`) | 18 klip | `[x]` Kode & visual check selesai |
| Niche 3 — Bokeh, Frost & Refraction (`M07`–`M09`) | 18 klip | `[x]` Kode & visual check selesai |
| Niche 4 — Festive Geometric & Nordic Grids (`M10`–`M12`) | 18 klip | `[x]` Kode & visual check selesai |
| Niche 5 — Sale & Promo Overlays (`M13`–`M15`) | 18 klip | `[x]` Kode & visual check selesai |
| Niche 6 — Stage LED & `2027` Party VJ Loops (`M16`–`M18`) | 18 klip | `[x]` Kode & visual check selesai |
| Niche 7 — Cozy Winter, Aurora & Embers (`M19`–`M21`) | 18 klip | `[x]` Kode & visual check selesai |
| Niche 8 — Luxury Champagne, Silk & Candlelight (`M22`–`M24`) | 18 klip | `[x]` Kode & visual check selesai |
| Niche 9 — Hanging Ornaments, Curtain Lights & Spiral Tree (`M25`–`M29`) | 30 klip | `[x]` Kode & visual check selesai |
| Niche 10 — Holiday Dioramas, Clockwork & Celestial Craft (`M30`–`M34`) | 30 klip | `[x]` Kode & visual check selesai |
| Sync ke MacBook Pro M1, Full 4K Render, QA & Upload | 204 klip | `[ ]` Belum dikerjakan |

---

## 1. Sudah Dikerjakan (`[x]`)

- [x] Scaffold proyek dari boilerplate ke `remotion-christmas-2026` + `npm install`.
- [x] Update `package.json` dan `project.config.json` (`8` niche, `24` master `M01`–`M24`, `expectedClipCount: 144`).
- [x] Konfigurasi 4 palet OKLCH musiman di `src/config/themes.ts` (`crimsonGold`, `nordicFrost`, `emeraldPine`, `midnight2027`).
- [x] Generate `72` mutasi varian (`m01a`–`m24c`) di `src/config/variant-presets.json`.
- [x] Susun katalog lengkap `144` klip (`288` listing) di `catalog.md` dan verifikasi `npm run sync:metadata`, `npm run export:csv`, serta `npm run render:dry`.
- [x] Siapkan `src/compositions/MasterScaffold.tsx` dan daftarkan seluruh `24` komposisi di `src/Root.tsx` (`npm run typecheck` lolos).
- [x] **Niche 1 — New Year `2027` (`M01`–`M03`, 18 klip)**: `Countdown2027Master.tsx`, `Kinetic2027Master.tsx`, `FireworksGoldMaster.tsx` terverifikasi `typecheck`, `build`, still check visual, & `render:dry --niche=1`.
- [x] **Niche 2 — Holiday Overlays (`M04`–`M06`, 18 klip Alpha + Green Screen)**: `SnowfallOverlayMaster.tsx`, `SparkleDustMaster.tsx`, `FestiveWipeMaster.tsx` terverifikasi `typecheck`, still check visual (termasuk full-screen coverage frame 45 `M06`), & `render:dry --niche=2`.
- [x] **Niche 3 — Bokeh, Frost & Refraction (`M07`–`M09`, 18 klip)**: `GoldenBokehMaster.tsx`, `FrostedGlassMaster.tsx`, `RibbonRefractionMaster.tsx` terverifikasi `typecheck`, still check visual, & `render:dry --niche=3`.
- [x] **Niche 4 — Festive Geometric & Nordic Grids (`M10`–`M12`, 18 klip)**: `SnowflakeGridMaster.tsx`, `GreetingFrameMaster.tsx`, `FestiveBentoMaster.tsx` terverifikasi `typecheck`, still check visual, & `render:dry --niche=4`.
- [x] **Niche 5 — Sale & Promo Overlays (`M13`–`M15`, 18 klip Alpha + Green Screen)**: `HolidayLowerThirdMaster.tsx`, `PromoBadgeMaster.tsx`, `RibbonBannerMaster.tsx` terverifikasi `typecheck`, still check visual, & `render:dry --niche=5`.
- [x] **Niche 6 — Stage LED & `2027` Party VJ Loops (`M16`–`M18`, 18 klip)**: `GoldTunnelMaster.tsx`, `LaserGrid2027Master.tsx`, `BeatRingsMaster.tsx` terverifikasi `typecheck`, still check visual, & `render:dry --niche=6`.
- [x] **Niche 7 — Cozy Winter, Aurora & Embers (`M19`–`M21`, 18 klip)**: `AuroraSnowMaster.tsx`, `EmberGlowMaster.tsx`, `WinterNightSkyMaster.tsx` terverifikasi `typecheck`, still check visual, & `render:dry --niche=7`.
- [x] **Niche 8 — Luxury Champagne, Silk & Candlelight (`M22`–`M24`, 18 klip)**: `ChampagneCausticsMaster.tsx`, `VelvetSilkMaster.tsx`, `StarlightOrbsMaster.tsx` terverifikasi `typecheck`, still check visual, full `export:csv`, & `render:dry` (seluruh `144` klip).

- [x] **Niche 9 — Hanging Ornaments, Curtain Lights & Spiral Tree (`M25`–`M29`, 30 klip)**: Terpasang `HangingStarsMaster.tsx`, `HangingSnowflakesMaster.tsx`, `HangingBaublesMaster.tsx`, `FairyLightCurtainMaster.tsx`, dan `GoldenSpiralTreeMaster.tsx` (`174` klip / `348` listing) terverifikasi `typecheck`, `export:csv`, `render:dry --niche=9`, & still check visual.
- [x] **Niche 10 — Holiday Dioramas, Clockwork & Celestial Craft (`M30`–`M34`, 30 klip)**: Terpasang `SnowGlobeDioramaMaster.tsx`, `MidnightClockworkMaster.tsx`, `CrystalMandalaMaster.tsx`, `PaperCutVillageMaster.tsx`, dan `CometArcSkyMaster.tsx` (`204` klip / `408` listing) terverifikasi `typecheck`, `export:csv`, `render:dry --niche=10`, & still check visual.

---

## 2. Belum Dikerjakan (`[ ]`)

### 2.1 Render Batch 4K per Niche (MacBook Pro M1)
- [ ] Render Niche 1 & 2 dulu (`node scripts/render-batch.mjs --niche=1 --skip-existing` & `--niche=2`) lalu langsung upload batch pertama.
- [ ] Render Niche 3–10 secara bertahap (`--niche=3` s/d `--niche=10`).

### 2.2 QA & Upload ke Microstock Agency
- [ ] Uji loop seamless 4K, transparansi `_alp.mov` (Niche 2 & 5), dan chroma key `#00FF00` (`_gs.mp4`).
- [ ] Upload `204` klip + `dist/metadata/adobe_stock_upload.csv` ke **Adobe Stock** (`204` listing).
- [ ] Upload `204` klip + `dist/metadata/shutterstock_upload.csv` ke **Shutterstock** (`204` listing).

