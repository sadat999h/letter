# Love Letter

A dreamy, interactive love letter: a 3D envelope, a stationery reading page, a photo gallery, a hidden message, optional music and a closing surprise.

Plain HTML, CSS and JavaScript. No dependencies and no build step.

## Make it yours

All the words are in `js/content.js`.

- **Photos:** add pictures to `photos/`, then set each `src`, for example `"photos/one.jpg"`. Aim for square images under 300 KB.
- **Music:** add a song to `audio/`, then set `music.src`, for example `"audio/our-song.mp3"`. The button appears only when this is set.

Anything committed to a public repository, including photos, can be seen by anyone.

## Run locally

```
python -m http.server 8000
```

Then open http://localhost:8000.

## Deploy on Vercel

Framework preset: Other. No build command.

## Closing screen

After "I've read your letter", a pixel-art red rose blooms. Scrolling shrinks it and reveals the closing message word by word. The rose is drawn in `js/pixelblast.js`; the word reveal is `js/scrollreveal.js`. On very short screens, with reduced motion, or without WebGL, the rose and text are simply shown.
