# babolat-aero-98-motion-video

A 34-second motion film about the Babolat Pure Aero 98 (Gen9, 2026), drawn entirely in code. It lists the racket's specs and features, with simulated ball, string and racket physics, and comes in two formats:

| Composition | Size | Layout |
| --- | --- | --- |
| `PureAero98` | 1920×1080, 60 fps | `src/film.js` |
| `PureAero98Shorts` | 1080×1920, 60 fps (YouTube Shorts) | `src/film-vertical.js` |

## Folders

- `pure-aero-98-remotion/`: the current film (Remotion, three.js). `archive-v2/` and `archive-v3/` hold the source of earlier cuts.
- `pure-aero-98/`: the first version (plain three.js page).
- `.claude/skills/`: two MIT-licensed skills by other authors, with their licences.

## Render

Needs Node, Python 3 with NumPy, and ffmpeg. Videos and sound files are not stored here; these steps make them.

```bash
cd pure-aero-98-remotion && npm ci
```

Widescreen:

```bash
node src/export-timing.mjs && python3 src/audio.py && ./render.sh out/work-wide
```

Shorts:

```bash
node src/export-timing.mjs vertical && python3 src/audio.py vertical && COMP=PureAero98Shorts AUDIO=audio-vertical.wav OUT=pure-aero-98-shorts.mp4 ./render.sh out/work-shorts
```

`export-timing.mjs` runs the physics and writes every collision to a file, so `audio.py` can place each hit exactly where the picture shows it. Use a new work folder after changing the film: finished chunks are reused. Set `CHROME` to a chrome-headless-shell binary to skip Remotion's own browser download.

Quick stills (needs a global Playwright with Chromium):

```bash
NODE_PATH=$(npm root -g) node test/stills-vertical.mjs out/stills 4 1 4 12 33
```

## Skills left out

Two more skills were used but are not copied here because of their licences: [Remotion's skills](https://github.com/remotion-dev/skills) and the [motion graphics skill](https://awesomeclaude.ai/claude-motion-graphics-skill.md).

## Sources and credits

- Unstrung figures: Babolat. Strung figures, colour and power level: Tennis Warehouse. The "≈6% less drag" figure is Babolat's own claim.
- Typeface: Archivo, SIL Open Font License (`pure-aero-98-remotion/public/archivo-LICENSE.txt`).
- Remotion has [its own licence](https://www.remotion.dev/license); companies may need a paid one.
- Unofficial: not made or endorsed by Babolat, whose names and logos belong to it.
