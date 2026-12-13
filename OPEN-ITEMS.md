# Open items

Move an item to `DESIGN.md` once the owner confirms it.

## Build order (approved)

Step 1 is finished and tested. No later step has the go-ahead yet. Each step
ends with a test checklist.

1. Computer app views the imported map
2. Website with that map, publishing from the computer app, invites and login
3. Editing lines and stations by hand (see DESIGN.md), then operators
4. Sections, routes and services, line ordering, zoom stages
5. Buses and ferries
6. Tracking, friends and statistics
7. Train Sim World view
8. Android app

## In progress separately: extending the map to Germany and Norway

- Built by a fork in `%APPDATA%\Rail Map Extension\project`, to be merged into this
  project after the owner has tested step 1. Colours approved, Norway included.

## Request stops (step 3)

- How a request stop looks on the map (show pictures).
- Whether to pre-mark them from OpenStreetMap, which tags some stations as
  request stops, for the owner to correct.

## From step 1 testing

- Junction and station faults to be fixed by hand with the editor.

## Germany and Norway: on hold until the website works

- Built, not merged, on the owner's instruction.
- In `%APPDATA%\Rail Map Extension`. Faults: Cologne Deutz listed twice; the
  IJsselmeer draws as land; some station names in English.

## Needed later

- The domain name itself (at website setup).
- Zoom switching points (tune on the working map).
- Any further detail about services from the owner.

## Build notes

- Any admin key is a server-side secret, never in the repository.
- Invite-only access has to be enforced by the database rules, not just the page.
- Data comes from the download.openstreetmap.fr extracts (Geofabrik ran at about
  0.6 MB/s; it still supplies the Isle of Man and Channel Islands).
- Following roads needs road data, though roads are not drawn.
- Merging parallel tracks is the main risk in the first version.
- Map pieces must fit Cloudflare Pages limits (25 MiB a file, 20,000 files).
- Android developer verification goes global in 2027. A free limited account covers
  20 devices (possibly 50, unconfirmed); a full one costs $25 and needs ID.
