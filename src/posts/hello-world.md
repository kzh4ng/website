---
title: Hello, world (sample post)
date: 2026-12-02
summary: A sample post showing images, video and embeds. Delete or edit this file.
draft: true
---
This is a **sample post**. It's marked `draft: true`, so it only shows up when you run `npm start` locally. Remove that line to publish it.

## Pictures

Put images in `src/assets/img/` and reference them like this:

![Portrait of Kevin Zhang](/assets/img/me.webp)

For a caption, use HTML:

<figure>
  <img src="/assets/img/me.webp" alt="Portrait of Kevin Zhang">
  <figcaption>A caption goes here.</figcaption>
</figure>

## Embeds

Paste the embed code from SoundCloud, YouTube, Bandcamp and so on directly into the file:

<iframe title="SoundCloud player" loading="lazy" allow="encrypted-media" style="height:166px;aspect-ratio:auto"
  src="https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/soundcloud%253Atracks%253A2403911406&amp;color=%23ff5500&amp;visual=false"></iframe>

Self-hosted video works too: `<video controls src="/assets/video/clip.mp4"></video>`.
