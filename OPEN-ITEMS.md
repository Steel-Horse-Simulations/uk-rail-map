# Open items

Move an item to `DESIGN.md` once the owner confirms it.

## Agreed and waiting to be built

Kept here so it is not forgotten. Start after the map extension (done by a fork
on 14 December 2026) has finished.

1. Junction faults in the import (list below). Order chosen by the owner: hooks
   first, then rungs and stubs, missing or false track, jagged curves. All four
   kinds are fixed before the real website is updated.
2. Heritage and disused off by default; default switches chosen on the settings
   page and saved to the account (DESIGN.md section 8).
3. Dashed ring for stations yet to open.
4. Load Google's sign-in code only when needed; update the privacy note.
5. Browser walk-through of the newer account features, if the fork did not.
6. Test checklist for the owner, commit when asked, then ask before updating the
   real website.

Request stops and operators are agreed for step 3, which is not started.

## Going live (agreed 14 December 2026)

- Update the real website after the junction faults are fixed and one more
  checklist passes on the test website.
- Invite two or three testers first.
- Done: contact@steelhorsesimulations.app forwards to the owner and is in the
  privacy note. One SPF record holds both Firebase's and Cloudflare's includes.
- Done: the Firebase web key is limited to our websites (it is public by design;
  GitHub's alert about it is expected).
- Done: www.steelhorsesimulations.app redirects to the site.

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

## From step 1 testing

- Junction and station faults to be fixed by hand with the editor.

The owner's list of 14 December 2026, pictures 1 to 8 in
`reference/screenshots/faults/`. To fix in the import where possible, after the
map extension is finished:

1. Near Camelon (and all over): two lines that should meet at a fine angle end in
   a small hook.
2. Near Camelon: short rungs across two lines and a stub past the junction.
3. Near Gogarburn: curves are jagged (small steps).
4. Near Saughton: as 1.
5. Edinburgh Waverley: odd design; one side drops into the station with a kink.
6. Near Newcraighall: as 1.
7. Inverness: the two lines should join a little before the station, not at it.
8. East of Inverness: where lines split, one is not joined to the other.
9. Perth: the clearest case of 1 (`9-perth.png`; with the street map, `18-`).
10. Just south of Glasgow Central: many odd junctions close together, mostly
    hooks as in 1 (`10-glasgow-south.webp`).
11. Kelvindale, north west of Glasgow Central: lines turn at right angles into
    the other track instead of curving (`11-kelvindale.png`).
12. Channel Tunnel terminal loop near Sandling and Cheriton: small rectangular
    connector stubs.
13. In the Channel Tunnel: short parallel crossover strands with hooked ends all
    along it.
14. Near Kearsney, north of Dover: a loop-shaped hook at the junction.

Hooks (faults 1, 4, 9, 10, 14) fixed in the import on 15 December 2026, awaiting
the owner's look; not yet in the test site, installer or real website. A detector
counts about 2,700 hook-shaped bends before and 800 after (590 and 210 in the
UK and Ireland). Those left include ones where easing would strand another line,
such as one south of Glasgow Central. Rungs, missing or false track and jagged
curves are still to do.

## Germany, Netherlands, Belgium, Luxembourg and Norway

- Added to the app and the test website (main lines and main stations only).
- Known faults to check: Cologne Deutz may be listed twice; the IJsselmeer draws
  as land.

## Fade and line-end boxes

Built. The owner accepts the box names in `src/map/line-ends.ts` as stand-ins.

On 14 December 2026, with the owner's approval, a small fix went to the real
website: countries with nothing published are no longer drawn, and the Channel
Tunnel is hidden until England and France are both published. The rest of the
real site is still the older version: ask before updating it. (At that date only
England, Scotland and Wales were published.)

**Owner to do:** publishing used to put track and stations it could not place
into South East England, so French, Swiss and German pieces reached the real
site. This is fixed: install the newest installer, then republish South East
England.

At step 4, have the boxes take their names from the services.

## Stage 4, accounts

The owner approved the plan on 14 December 2026. Connected to the Firebase
project `shs-rail-map` (free plan): rules published, Google and email sign-in and
authenticator codes switched on, and on the test website. Not on the real
website, not committed. The Firebase tool on this PC is signed out again.

On 14 December 2026 the owner made their account on the test website (Google
sign-in, authenticator, username): all working.

The owner ran the eight checks on the test website: all passed.

Also built on 14 December 2026, tested against the emulator only: the settings
page, light or dark saved to the account, the signed-out message, reserved
usernames and the profanity filter (see DESIGN.md).

The owner published the new `firestore.rules` in the console on 14 December 2026.

The real website does not have accounts yet; ask before updating it.

## The full Eurostar network, Copenhagen and Oslo

Built on 14 December 2026 (see DESIGN.md section 2). Waiting for the owner to
look, including the colours of the newer countries.

Main lines for Italy, Spain, Sweden, Czechia, Poland, Slovenia and Croatia, the
closer phone opening view, all of Switzerland's passenger lines, thinner narrow
gauge and the small railways rule were added on 14 December 2026, on the test
website and in the installer. Waiting for the owner to look. The data stops at
14.5 degrees east, so only a sliver of Poland and Croatia is there, mostly in or
past the website's eastern fade.

## Emails from the site's own domain

Done on 14 December 2026: Firebase sends from a noreply address on
steelhorsesimulations.app (records added in Cloudflare). The owner tested it.

## Cookies and browser storage

No advertising or analytics cookies, so no pop-up is believed to be needed (not
legal advice; the ICO's guidance could not be read directly). To do:

- Load Google's sign-in code only when the sign-in box is opened (now it loads
  for every visitor on phones and Safari).
- Privacy note: list what is stored, including switches and light or dark saved
  to accounts, and offer a way to stop light or dark being remembered.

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

## Decided in scoping, 14 December 2026

- The eastern edge of the map data stays at 14.5° east.
- The first two or three testers concentrate on joining (invite, sign in) and
  using the map on different phones.
- Fewer than 20 devices are expected to use the Android app, so Google's free
  developer account is enough.

## City badges (proposed, not yet agreed)

Glasgow and Edinburgh are done. Each counts the city and its suburbs. The owner
will collect pictures; prompts come later.

- England: Bath (Roman Baths), Birmingham (Bullring bull), Bradford (City Hall
  clock tower), Brighton (Palace Pier), Bristol (suspension bridge and balloons),
  Cambridge (punting), Canterbury (pilgrim), Carlisle (castle), Chelmsford (early
  radio mast), Chester (Eastgate Clock), Chichester (Market Cross), Colchester
  (Roman soldier), Coventry (Lady Godiva), Derby (ram), Doncaster (green express
  steam engine), Durham (cathedral above the river), Ely (eel), Exeter (quayside),
  Gloucester (tall ships in the docks), Hereford (Hereford cow), Hull (Humber
  Bridge), Lancaster (Ashton Memorial), Leeds (owl), Leicester (fox), Lichfield
  (three spires), Lincoln (Lincoln Imp), Liverpool (Liver Bird), London (Tower
  Bridge), Manchester and Salford (worker bee), Milton Keynes (concrete cows),
  Newcastle (Tyne Bridge), Norwich (canary), Nottingham (Robin Hood), Oxford
  (Radcliffe Camera), Peterborough (cathedral), Plymouth (Smeaton's Tower),
  Portsmouth (Spinnaker Tower), Preston (Harris building), Salisbury (spire),
  Sheffield (molten steel), Southampton (ocean liner), Southend (pier train),
  St Albans (clock tower), Stoke-on-Trent (bottle kilns), Sunderland (Roker
  lighthouse), Truro (Cornish pasty), Wakefield (rhubarb), Winchester (Round
  Table), Wolverhampton (wolf), Worcester (swans), York (Minster)
- Scotland: Aberdeen (dolphin), Dundee (RRS Discovery), Dunfermline (abbey),
  Inverness (castle by the river), Perth (Stone of Destiny), Stirling (Wallace
  Monument)
- Wales: Bangor (pier), Cardiff (red dragon), Newport (Transporter Bridge),
  Swansea (Mumbles lighthouse), Wrexham (Pontcysyllte aqueduct)
- Northern Ireland: Belfast (yellow shipyard cranes), Bangor (marina), Derry
  (Peace Bridge), Lisburn (linen loom), Newry (Craigmore viaduct)
- Ireland: Dublin (Ha'penny Bridge), Cork (Shandon bell tower), Limerick (King
  John's Castle), Galway (red-sailed hooker boat), Waterford (cut glass),
  Kilkenny (castle)
- Left out for having no railway station: Ripon, Wells, St Davids, St Asaph,
  Armagh
