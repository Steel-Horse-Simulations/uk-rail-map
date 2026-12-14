# Open items

Move an item to `DESIGN.md` once the owner confirms it.

## Build order (approved)

Step 1 is finished and tested. Step 2 (website) has the go-ahead, built in four
stages: coming soon page, map, publishing, accounts. Each step
ends with a test checklist.

1. Computer app views the imported map
2. Website with that map, publishing from the computer app, invites and login
3. Editing lines and stations by hand (see DESIGN.md), then operators
4. Sections, routes and services, line ordering, zoom stages
5. Buses and ferries
6. Tracking, friends and statistics
7. Train Sim World view
8. Android app

## Website (step 2, being built)

- Stages 1 and 2 are live and tested (the map is on the unlisted preview
  address until the first publish). Stage 3 is below.
- Owner asked for two-step sign-in without Google. Authenticator app codes need
  the free upgrade to Firebase Authentication with Identity Platform (3,000 daily
  users on the free plan). Confirm in the console that no payment details are
  asked.
- Stage 3, publishing, is finished: the owner tested all seven checks and they
  work. Storage: Workers KV `shs-rail-map-data` and a Durable Object, both free
  plan. The publish key is in `%APPDATA%\Rail Map\publish-key`, never in the
  repository. `npm run web:deploy` updates the real site, `npm run web:preview`
  the test copy.
- Believed: Firebase file storage and Cloudflare R2 need payment details.

## Request stops (step 3)

- How a request stop looks on the map (show pictures).
- Whether to pre-mark them from OpenStreetMap, which tags some stations as
  request stops, for the owner to correct.

## From step 1 testing

- Junction and station faults to be fixed by hand with the editor.

## Germany, Netherlands, Belgium, Luxembourg and Norway

- Added to the app and the test website (main lines and main stations only).
- Known faults to check: Cologne Deutz may be listed twice; the IJsselmeer draws
  as land.

## Owner-only features in the Android app (step 8)

- Some computer app features in the app, for the owner's account only. Scope when
  step 8 is reached.
- Bear in mind earlier: edits made on a phone and on the PC would have to stay in
  step, so publishing and editing should not assume there is only the PC.

## Fade and line-end boxes

Built, waiting for the owner's test: the names in `src/map/line-ends.ts` were
written by Claude and need checking.

The owner wants nothing changed on the real website until they publish each
country. The fade, Denmark's colour and the boxes are on the test website and in
the computer app only; `npm run web:deploy` has not been run since. Before
Denmark is published the real site needs that update, which would show Denmark's
land and the fade at once: ask first.

At step 4, have the boxes take their names from the services.

## Needed later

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
