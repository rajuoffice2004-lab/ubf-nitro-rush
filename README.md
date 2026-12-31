# UBF Nitro Rush

A browser-based endless 3D coastal racing game by UBF INDIA. Includes endless racing with rivals, free drive, touch controls, four car colors, camera modes and collectible UBF tokens.

## Play

Open the published game: https://apex-coast-racing.impressivelodge64.chatgpt.site

To host on GitHub Pages, put the contents of this repository at the root of the main branch, then go to Settings > Pages, select "Deploy from a branch", choose main and / (root), and save. The generated Pages URL is shown once deployment completes.

## Run locally

Serve this directory with any static HTTP server, for example:
```bash
python -m http.server 8000
```

Open http://localhost:8000 in a modern browser. WebGL hardware acceleration is recommended; a canvas compatibility renderer is included.

## Controls

- W / Up Arrow: accelerate
- S / Down Arrow: brake
- A / D or Left / Right Arrow: steer
- Shift: nitro
- C: change camera
- P / Escape: pause
- R: reset
- Touch buttons are available on mobile.

## Project files

- index.html — game shell and menus
- game.js — endless route generation, rendering, cars, racing mechanics, collectible tokens and audio
- style.css — responsive game interface
- assets/ — models, textures, sprites and UBF INDIA branding
- three.module.js and three.core.js — Three.js browser rendering library

See THREE-LICENSE.txt and assets/ASSET-LICENSES.txt for included third-party asset credits. The UBF INDIA logo is supplied by the channel owner. No additional software license has been granted for the original game code or branding by this packaging step.

Channel: https://www.youtube.com/@ultrabossff2.0
