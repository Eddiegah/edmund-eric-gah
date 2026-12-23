# Edmund Eric Gah

My portfolio. A portrait, eight flagship projects with a solid 3D object each, then everything else I have built, my research, awards and contact details.

![The first page](public/og.jpg)

## Things to try

- Click any object around the portrait to open its project.
- Drag an object to spin it. Tap the heart to hear it beat.
- Scroll to the end, then pick something up and throw it.

## What is real in it

| Object | Drawn from |
|---|---|
| Protein | Measured coordinates of KRAS G12D, Protein Data Bank entry 4DSN |
| Laptop | The screen shows this site's own source code |
| Robot arm | Two-link inverse kinematics, solved live to follow your pointer |
| Pitch | Player tracks from Touchline, on its simulated match |
| Ghana, Earth | Natural Earth borders and coastlines. Earthquakes are live from the USGS |

The processor, heart and football are illustrations. The heartbeat is a synthesised sound, not a recording.

## Run it

    npm install
    npm run dev          # http://localhost:3400
    npm test             # content rules: links, contrast, missing files
    LINKS=1 npm test     # also requests every link on the site
    npm run build        # static files in dist/

## Change it

All words, links and colours are in `src/content.ts`. Each 3D object is one function in `src/models.ts`, and `src/stage.ts` lights and places them.
`scripts/bake-geo.mjs` rebuilds the coastlines. `scripts/cutout.py` cuts out the portrait and needs your own photo at `scripts/portrait-source.jpg`, which is not in the repository.
