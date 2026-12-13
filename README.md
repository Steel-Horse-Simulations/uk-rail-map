# Rail Map

A map of the railways of the UK, Ireland, the Isle of Man, the Channel Islands and
a corner of France. See `DESIGN.md` for what is planned.

## Commands

| Command | What it does |
|---|---|
| `npm install` then `node node_modules/electron/install.js` | Set up a fresh copy |
| `npm start` | Build and run the app |
| `npm run installer` | Build the Windows installer into `release/` |
| `npm test` and `npm run typecheck` | Checks |
| `npm run import -- <downloads> <out>` | Fetch and process the railway data |
| `node scripts/make-land.ts <downloads> <water_polygons.shp>` | Rebuild `assets/land` (rarely needed) |

## Layout

- `src/map`: map style and colours, shared with the website later.
- `src/import`: downloads OpenStreetMap data and builds lines and stations.
- `src/desktop`: the Windows app.
- `assets`: land, sea and label font, shipped with the app.

The app keeps its railway data in `%APPDATA%\Rail Map\data`.

## Data

Railway data is © OpenStreetMap contributors (ODbL), fetched from
download.openstreetmap.fr and, for the Isle of Man and Channel Islands, Geofabrik.
Sea shapes are from osmdata.openstreetmap.de.
