# Orders of magnitude

**Live: https://orders-of-magnitude.vercel.app**

The portfolio of Edmund Eric Gah: one continuous zoom from an atom (10⁻¹⁰ m) to the Milky Way (10²¹ m), with a real project at every stop, shown at its true size.

## What is real in it

| Stop | Drawn from |
|---|---|
| Atom | Points sampled from hydrogen's wave functions. Tapping it samples one position by the same odds. |
| Protein | Measured coordinates of KRAS G12D, Protein Data Bank entry 4DSN |
| Laptop | The screen shows this site's own source code |
| Pitch | Player tracks from Touchline, on its simulated match |
| Akwatia | Ground elevation from the Open-Meteo elevation API |
| Ghana, Earth | Natural Earth coastlines and borders. Earthquakes are live from the USGS |
| Solar system | Planet positions for today, from JPL orbital elements |

The transistor, processor, retina, heart, robot arm and galaxy are illustrations.

## Run it

    npm install
    npm run dev          # http://localhost:3400
    npm test             # content rules: order, contrast, counts
    LINKS=1 npm test     # also requests every link on the site
    npm run build        # static files in dist/

## Change it

All words, links, sizes and colours are in `src/content.ts`. Each scene is one function in `src/scenes.ts`.
`scripts/bake.py` and `scripts/bake-geo.mjs` rebuild the data in `public/data`. The portrait step needs your own photo at `scripts/portrait-source.jpg`, which is not in the repository.
