# Microstock Catalog & Metadata Source

File ini adalah satu-satunya sumber daftar klip (`catalogFile` di `project.config.json`) yang diparse oleh `scripts/sync-metadata.mjs` dan divalidasi oleh `scripts/export-csv.mjs`.

## Aturan Format Wajib per Klip

1. Prefix nama file sebelum underscore pertama (`m01a_...`) harus terdaftar di `src/config/variant-presets.json`.
2. Nama file maksimal `30` karakter, huruf kecil semua, tanpa spasi:
   - `*_169.mp4` -> `3840x2160` H.264 Loop
   - `*_916.mp4` -> `2160x3840` H.264 Vertical Loop
   - `*_alp.mov` -> ProRes 4444 Alpha (`bgMode: "alpha"`)
   - `*_gs.mp4` -> H.264 Green Screen (`bgMode: "greenScreen"`)
3. **Adobe Stock**: Title maksimal `70` karakter, tanpa koma, dan tanpa istilah teknis (`4k`, `hd`, `uhd`, `1080p`, `30fps`, `60fps`, `prores`); `15`–`49` keyword.
4. **Shutterstock Video**: Description maksimal `200` karakter; `1`–`2` kategori resmi Video (`Backgrounds/Textures`, `Holidays`, `Technology`, `Signs/Symbols`, `Arts`, dll.); `7`–`50` keyword.

---

## Starter Batch (4 Clips / 8 Listings)

* **Clip 1 (`16:9 4K Loop`) — `m01a_sample_loop_169.mp4`**
  * **Adobe Stock:** Title: `Abstract Soft Glass Wave Background Minimalist Loop` | Category: `Graphic Resources (ID: 8)` | Keywords: `abstract, background, loop, minimalist, gradient, glass, wave, modern, sleek, motion, backdrop, wallpaper, clean, light, tech, design, digital, smooth`
  * **Shutterstock:** Description: `Seamless looping abstract glass wave background in soft luminous gradient tones for corporate presentations and modern tech backdrops.` | Categories: `Backgrounds/Textures, Technology` | Keywords: `abstract, background, loop, seamless, minimalist, gradient, wave, modern, clean, digital, backdrop, technology, corporate, motion, wallpaper, subtle, light, smooth`

* **Clip 2 (`9:16 4K Vertical Loop`) — `m01a_sample_loop_916.mp4`**
  * **Adobe Stock:** Title: `Vertical Abstract Glass Wave Minimalist Social Loop` | Category: `Graphic Resources (ID: 8)` | Keywords: `vertical, abstract, background, loop, minimalist, gradient, glass, wave, modern, social, backdrop, wallpaper, clean, story, mobile, design, digital, smooth`
  * **Shutterstock:** Description: `Vertical seamless looping abstract glass wave background in soft luminous gradient tones for mobile reels and digital signage displays.` | Categories: `Backgrounds/Textures, Technology` | Keywords: `vertical, abstract, background, loop, seamless, minimalist, gradient, wave, modern, clean, digital, backdrop, mobile, social, wallpaper, subtle, light, smooth`

* **Clip 3 (`16:9 4K ProRes 4444 Alpha`) — `m02a_sample_frame_alp.mov`**
  * **Adobe Stock:** Title: `Minimalist Glass Lower Third Frame Overlay Alpha` | Category: `Graphic Resources (ID: 8)` | Keywords: `overlay, frame, lower third, glass, minimalist, hud, interface, broadcast, graphic, template, motion, transparent, ui, element, modern, clean, corporate, title`
  * **Shutterstock:** Description: `Minimalist glass lower third frame graphic overlay with clean animated accent bar for broadcast titles and corporate video editing.` | Categories: `Signs/Symbols, Backgrounds/Textures` | Keywords: `overlay, frame, lower third, glass, minimalist, hud, interface, broadcast, graphic, template, motion, transparent, element, modern, clean, corporate, title, design`

* **Clip 4 (`16:9 4K Green Screen`) — `m02a_sample_frame_gs.mp4`**
  * **Adobe Stock:** Title: `Minimalist Glass Lower Third Frame Green Screen Overlay` | Category: `Graphic Resources (ID: 8)` | Keywords: `overlay, frame, lower third, green screen, chroma key, minimalist, hud, interface, broadcast, graphic, template, motion, element, modern, clean, corporate, title, design`
  * **Shutterstock:** Description: `Minimalist glass lower third frame graphic overlay on chroma key green screen background for broadcast titles and editorial video editing.` | Categories: `Signs/Symbols, Backgrounds/Textures` | Keywords: `overlay, frame, lower third, green screen, chroma key, minimalist, hud, interface, broadcast, graphic, template, motion, element, modern, clean, corporate, title, design`

