---
name: voxel-lyric-reels
description: Build and maintain a polished 9:16 voxel lyric reel studio with audio, synchronized lyrics, animated voxel scenes, visual controls, and project export. Use when working on this repository or requests involving voxel lyric reels, lyric video editors, or reel-style audio visualizers.
---

# Voxel Lyric Reels

Use this skill for the `voxel-lyric-reels` repository.

## Project goal

Create a browser-based lyric reel editor that can:

- Upload MP3, WAV, or M4A audio.
- Upload optional artwork.
- Edit lyric lines.
- Synchronize lyric lines to audio time.
- Preview a vertical 9:16 reel.
- Render animated voxel scenes.
- Customize typography, colors, animation, motion, and glow.
- Export a project file or generated reel package.

## Repository structure

- `index.html`: application shell and editor panels.
- `styles.css`: dark studio UI and 9:16 phone preview.
- `app.js`: audio playback, lyric timing, canvas animation, controls, and export behavior.
- `assets/`: bundled demo tracks and media.
- `favicon.svg`: app icon.

## UI conventions

- Keep the main layout at 260px left panel, flexible preview, and 320px right panel.
- Keep the reel preview at a 9:16 aspect ratio.
- Use the existing dark professional editor style.
- Preserve lime green as the primary accent by default.
- Make controls compact, keyboard-friendly, and visually consistent.
- Do not break mobile or narrow viewport behavior unless the task explicitly asks for a desktop-only editor.

## Implementation rules

- Prefer plain HTML, CSS, and JavaScript; do not add a framework unless the user asks.
- Keep audio playback synchronized to the HTML `<audio>` element.
- Base lyric timing on the real audio duration.
- Distribute lyric lines evenly unless exact timings are explicitly provided.
- Add the current line, previous line, and word-level emphasis where suitable.
- Escape lyric text before inserting it into HTML.
- Use `requestAnimationFrame` for canvas and progress updates.
- Preserve existing interactions and add focused tests for changed behavior.
- Check the app in a browser after functional changes.

## Audio workflow

1. Use the file input to receive the uploaded track.
2. Create an object URL for browser playback.
3. Read `audio.duration` from `loadedmetadata`.
4. Update track name, duration, transport, and line timings.
5. Revoke temporary object URLs when they are no longer needed.

The bundled sample is `assets/kinna-sona-30-sec.mp3`.

## Canvas scenes

Keep scenes in separate drawing functions and select them with `state.scene`.

Supported scenes:

- `city`: neon voxel skyline and perspective grid.
- `mountains`: layered voxel mountain silhouettes.
- `tunnel`: concentric animated tunnel rings.

When artwork is uploaded, keep it as a separate background layer instead of permanently overwriting canvas scene state.

## Lyric synchronization

Use this default timing model:

```js
const usableDuration = Math.max(duration - offset, 1);
const lineIndex = Math.min(
  lines.length - 1,
  Math.floor((Math.max(0, currentTime - offset) / usableDuration) * lines.length)
);
```

For each line, calculate line timing by:

```js
const lineTime = offset + (usableDuration * index / lines.length);
```

If a line has explicit timestamps, prefer those timestamps over evenly distributed timing.

## Styling

Keep colors configurable in `state` and CSS custom properties:

- `--preview-accent`
- `--preview-text`
- scene background
- active word color
- glow strength

## Export

Before implementing real video export:

- Generate a clear project payload containing track name, lyric lines, timings, scene, font, and colors.
- Keep existing project export functioning until a media encoder is added.
- For MP4/WebM export, use a browser-native encoder or explicit server-side worker.
- Never claim video export works unless recording and download were verified in the browser.

## Validation

Run:

```bash
node --check app.js
python3 -m http.server 4173
```

Verify:

1. Page loads without JavaScript errors.
2. The 9:16 preview renders.
3. The bundled audio loads.
4. Play, pause, seek, and restart work.
5. Lyrics change with playback time.
6. Scene and style controls update the preview.
7. Upload and export controls do not produce console errors.
