# Notes for Claude

## Publishing
- Always push changes to `main`. A push to `main` deploys the live site.
- If asked to "preview first", don't push to `main` until approved.

## Videos handed over for upload
Ask (if not already said): which post or event, which part to keep (or suggest a trim),
an optional caption, and whether tapping for sound should be allowed.

Then:
- Never commit the original file.
- Trim, then convert with ffmpeg to H.264 MP4 (`yuv420p`, `+faststart`), longest side at most 1280px.
  Drop the audio track unless sound was asked for.
- Strip metadata, including location (`-map_metadata -1`).
- Make a still image (poster) from the clip, also without metadata.
- Put files in `src/assets/video/` and add the clip to the page.
- Report file sizes before and after.

Playback: muted, looping, `playsinline`, plays when scrolled into view and pauses when out of view,
loads lazily, and does not autoplay for readers who prefer reduced motion.
This is handled by `src/assets/clips.js`. Add a clip to a page like this
(`data-sound` only if sound was asked for; `aria-label` describes what is shown):

```html
<figure class="clip">
  <video src="/assets/video/name.mp4" poster="/assets/video/name.jpg" preload="none"
    controls muted loop playsinline data-sound aria-label="Description"></video>
  <figcaption>Caption</figcaption>
</figure>
```
