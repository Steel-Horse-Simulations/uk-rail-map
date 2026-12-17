# Open items

Move an item to `DESIGN.md` once the owner confirms it.

## Agreed and waiting to be built

Kept here so it is not forgotten. Start after the map extension (done by a fork
on 14 December 2026) has finished.

1. Junction faults in the import (list below). Order chosen by the owner: hooks
   first, then rungs and stubs, missing or false track, jagged curves. All four
   kinds are fixed before the real website is updated.
2. DONE 2026-12-15 (awaiting the owner's test): heritage and disused off by default; default switches chosen on the settings page and saved to the account.
3. DONE 2026-12-15 (awaiting the owner's test): dashed ring for stations yet to open.
4. DONE in code (2026-12-15, not on the test site yet): Google's sign-in code loads only when Continue with Google is pressed; privacy note updated; remember-light-or-dark switch added. Follow-up: web/site/settings.ts still writes the saved light or dark straight to the browser (it is wiped on the next map or admin page load while the switch is off); it should use web/site/memory.ts.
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
the owner's look. A second pass the same day (rungs, missing or false track,
jagged curves) is also awaiting the owner's look. The new data is in the computer
app's data folder only (old data saved in `%APPDATA%\Rail Map\data-before-rungs`,
and `data-before-hooks` before that); not yet in the test site, installer or real
website. Hook detector count: about 2,700 at the start, 800 after the first pass,
556 now (214 to 158 in the UK and Ireland). No station lost by name; open national
track grew 90 km (restored missing track).

Second pass, fault by fault (before and after pictures `rungs-*.png` in the
scratchpad):

- 3 Gogarburn jagged curves: fixed. Cause was rounding to about a metre when
  saving; now about 10 cm. File sizes grew about 20 percent.
- 11 Kelvindale right-angle connectors: fixed. Cause was separate railways 40 to
  90 m apart near a station being taken as platform tracks and joined across open
  ground; this also removed rungs elsewhere.
- 7 Inverness: the missing avoiding loop is back. The two lines still end at the
  station dot, not a little before it: not fixed.
- 5 Waverley: the real north through line is now drawn (it was missing). A
  dead-end stub east of the station (bay platforms) and a small kink at the
  southern join remain.
- 10 Glasgow south: the hook at bottom right is gone. A small U hook at the lower
  left, where one line meets a curve, remains.
- 12 Tunnel terminal: connector stub at Cheriton cut. The French end (Coquelles)
  still has small square-ended strands: not fixed.
- 13 Tunnel crossover strands: mid-tunnel is a single line in this data, so
  nothing to fix there; the strands near the terminals remain as above.
- 14 Kearsney, 9 Perth: fixed in the first pass; no regression seen.
- 4 Saughton: looks clean by eye, before and after.
- 2 Camelon rungs: could not be reproduced; none found in the current data.
- 8 East of Inverness: not fixed; no clear break found in the data.
- 6 Newcraighall: not re-checked in the second pass.
- The detector still finds 44 short joined pieces and 130 steep line ends UK-wide;
  many are real junctions, so they are not counted as faults.
- About 150 of 15,400 stations moved more than 30 m on the map (largest about
  300 m, e.g. Liverpool James Street) because they snap to the nearest track and
  the tracks changed. Worth a look.

Third pass, 15 December 2026 (before and after pictures `faults-*.png` in the
scratchpad; the new data is in the computer app's data folder only, old data in
`%APPDATA%\\Rail Map\\data-before-faults`; not in the test site, installer or real website):

- 7 Inverness: the two lines now join 25 m before the station dot instead of both
  running into it (also done at any terminus where two lines come in from the same
  side). A small change.
- 10 Glasgow south: the small U hook at the lower left is gone. A different small
  hook on the north-south line further left remains.
- 12 and 13 Coquelles: both square-ended strands now taper into the main line.
- 5 Waverley: FIXED. The real bay stub is kept; the invented north-south connector and the southern kink are gone (ease now allows station-width spacing). Test: waverley-throat fixture.
- 8 East of Inverness: FIXED in the import (joinTouching): a line ending within 2 m of another now shares an exact point with it, at the left join and at the fork; the X is a shared point. Bridges are to be marked by hand in the PC app later.
- 2 Camelon, 6 Newcraighall: nothing to fix in this data.
- Hook detector: 556 before, 248 now (UK and Ireland 158 before, 116 now).
- Stations: none lost by name. Stations that moved more than 30 m: 150 before this
  pass, now 21 (largest are in Germany and Belgium, e.g. Crailsheim 568 m).
- Cause of the wide hooks: easing a join only worked for gaps up to 30 m; it now
  copes with gaps up to 90 m, and with track that was running alongside within 30 m.

## Germany, Netherlands, Belgium, Luxembourg and Norway

- Added to the app and the test website (main lines and main stations only).
- Known faults to check: Cologne Deutz may be listed twice; the IJsselmeer drew as land (fixed 15 December 2026 for the IJsselmeer and Markermeer, in the app only; Cologne Deutz is two real stations, not a fault; Bodensee, Lake Geneva, Maggiore, Lugano, Como, Zurich, Lucerne, Mjosa and Vanern also fixed in the app only on 15 December 2026; Vattern still draws as land until the Ostergotland extract is downloaded).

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

- DONE in code, awaiting the test site: Google's code loads only on pressing the Google button; privacy note lists what is stored and has a switch to stop light or dark being remembered.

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


## Capital city and RhB badges (owner wants these after the UK ones)
- Capitals: DECIDED (owner 2026-12-15): only those inside the mapped area. See DESIGN.md.
- RhB lines: DECIDED (owner 2026-12-15): one ticket per named line, whole line travelled. See DESIGN.md.

## Bridge and crossing markers (PC app only)
- Owner wants to mark where one track goes over another, so routes do not change line there. Hidden on the website and Android app.
- Confirmed: click the crossing point with a Bridge tool; marked manually (no automatic marking); saved in the shared map data, hidden, so the Android app can route with them. Was open: whether the marks are saved with the map data the website uses (hidden) or only in the PC app. This belongs to a later step, not built yet.

Station fix, 15 December 2026 (new data in the computer app's data folder only; the data before
this fix is in `%APPDATA%\Rail Map\data-before-station-fix`; not in the test site, installer or real website):

- Cause of stations jumping 100 to 300 m (Liverpool James Street, Earlestown, Heathrow T2&3,
  Hither Green, Crystal Palace, Watford Junction, Helsby, Shipley, Virginia Water, Crailsheim,
  Neunkirchen, Dortmund and others): `lowerPlatforms` in `src/import/levels.ts` moved a station
  to where a second line crosses its own, up to 300 m away, and cut the line back to it. Once
  track joined up better there were many more such crossings, and most were just other
  junctions. It is now limited to 100 m. `moveToEnds` was not the cause and is unchanged.
- Against the raw OSM station positions (UK and Ireland, 2,763 stations with a raw node): more than
  30 m away 166 before the rungs work, 168 before this fix, 151 now; more than 100 m 42, 54, 35.
  Only two are more than 30 m worse than before the rungs work (Liverpool Central 3 to 42 m,
  St Pancras 33 to 63 m); 13 are better. The 142 that remain over 30 m are mostly stations drawn
  at the end of their platforms, which is intended.
- The station count of 15,436 rising to 15,454 was not duplicates: main station dots are 15,201 in
  every version. The difference is second-level platform dots, which were disappearing when dots
  moved (now 15,557 including platform dots and name points).
- Not done: the remaining 142 stations over 30 m, and continental stations (not compared with raw).

## Mockups made 2026-12-15 (all approved as directions except the website badges and profile, which needs the unlock details and four totals pictures)
- reference/previews/website-signin-settings.html: sign-in, signed in with no invite, invite link, used invite, signed-out message, settings page (heritage and disused off by default, dashed ring for yet to open, privacy note, Google only contacted on pressing the button).
- reference/previews/website-badges-profile.html: profile totals, milestone tickets with progress, earned and greyed place badges using the pictures received so far.
- reference/previews/pc-services-routes.html: adding a service, finding a route, and the Bridge tool (PC app only; markers hidden in the shared map data).
- reference/previews/android-screens.html: map, station sheet, adding a journey in a phone frame.
- All wording, layouts and figures are examples. The owner has not approved any of them.

## Profile page (built 15 December 2026, not deployed)

- Done: profile page with example (zero) data at /profile on the website, tap-to-unlock tickets, 19 place badges, milestone tickets, totals boxes, Profile link in the signed-in header. See DESIGN.md. Needs the next preview deploy (`npm run web:preview`) to be seen on the test site.
- DONE (built, not yet on the live site; the rules change must be published by the owner in the Firebase console): a Miles / Kilometres choice on the settings page, saved as `units` ('miles' or 'km') on the account, with a rules test (16/16 rules tests pass). The profile reads it. The settings page also links to the profile.
- To do when tracking exists (step 6): fill the counts in `COUNTS` in web/site/profile.ts, percentages of each area, earned dates and progress such as "4 of 38 stations".
- Owner to decide: operators milestone gold at 10 or 7 (see DESIGN.md).
- Badges with no confirmed unlock rule show "Unlock details to come" (Lake District, Peak District, Sea Wall, First ferry; Glasgow, Edinburgh and Aberdeen need their station lists).
- Other new badges still to add to the list when their pictures are done: Over the border, Flying Scotsman and Mallard places, Chiltern, city badges, and so on. Add each to src/profile/badges.json and run node scripts/make-badge-pictures.mjs.

Owner's check of the fixes, 16 December 2026 (in the computer app):

- Good: Glasgow Central south and Kelvindale, Kearsney, Saughton, Newcraighall, Camelon, Gogarburn, the Cologne search. The rest of the Edinburgh area is good or needs only tiny changes once the editor exists.
- Edinburgh Waverley: two stations sit on tracks that run next to each other. FIXED in the import (second dot only 90 m or more from the first), awaiting the owner's look.
- Perth: an extra track has been added, and there are now 3 station dots. FIXED in the import, awaiting the owner's look: the extra track was a platform track 44 m from the main line, just outside the 40 m open-ground rule (now 48 m); the third dot was on that track (and second dots within 90 m are no longer made). Two dots remain, one on each line, as the owner first saw it.
- Inverness: no visible change (the join 25 m before the station is not showing). FIXED in the import, awaiting the owner's look: the join was made, then undone by the platform step, which moved the station dot to the join and cut the line back to it.
- Channel Tunnel: DECIDED (owner, 2026-12-16): drawn as ONE line only, not two bores (an earlier note here said some doubling was real; that is withdrawn). Done in the import: the 11 pieces of the second bore are dropped (src/import/tunnel.ts), the Coquelles terminal is untouched. Awaiting the owner's look.
- Coquelles: a bit wrong; the owner will fix it by hand with the editor (very complex).
- Stations moved more than 30 m: not yet checked by the owner.
- Waverley (update): the 90 m rule alone left an 82 m dot on the neighbouring track; a "runs beside for 400 m" rule now removes it too. UK-only test import shows one Waverley dot. Extra (second) dots UK-wide fell from 25 to 23 in the test import. Awaiting the owner's look.

Owner's check of the dev website, 16 December 2026: settings page, profile page and privacy page (tick box works) all good; lakes and the small rings working. Liechtenstein still looks like the OLD colour on the owner's screen, although the dev site's served site.js holds the new colour (#DDEBAA light, #4A5522 dark), no sea shape covers it, and the dev site draws every country. To find out: browser cache, or what exactly the owner sees.

Owner's results, 16 December 2026 (second look): Perth and the Channel Tunnel good; Waverley still two tracks through the station; Inverness better but the join looks sharp. Fork E (16 Dec): Waverley now one line (the one through the station dot) and Inverness's join bends in smoothly. Awaiting the owner's look. Small thing left at Waverley: a slight hump in the line just east of the station where the old loop's east end curved up and rejoined.

Junction faults (owner, 2026-12-16): all closed. Waverley, Inverness, Coquelles and the hump east of Waverley are close enough; the owner will finish them with the editor in step 3. Perth and the Channel Tunnel are good.

## Step 3, first slice: test checklist for the owner

Built 16 December 2026, not on the test site (it is the computer app only). Start with `npm start`. Your map and edits file are untouched: `edits.json` does not exist until you make an edit.

1. The left panel has a new "Editing" section with an Edit button. Everything else looks as before.
2. Press Edit. A bar appears at the top (Done editing, Select, Box select, Tidy this, Delete, Undo, Redo) and a panel on the right (Selected, Your changes). Done editing hides both.
3. Select: click a main line. It turns blue and the right panel shows its kind, state, length and points. Click empty ground and it lets go. Dragging still moves the map.
4. Box select: drag a box round some lines. The lines wholly inside the box turn blue and the left panel says how many. A line that crosses the edge of the box is not selected (tell me if you would rather it were).
5. Delete (button or the Delete key): the selected lines vanish and "Deleted ..." appears under Your changes.
6. Undo and Redo (buttons, Ctrl+Z, Ctrl+Y): the line goes and comes back.
7. In Your changes, "Put back" on an older change brings that line back while later changes stay; "Switch on again" undoes that.
8. Click a change in the list: the map flies to it.
9. Close the app and start it again: the edits are still there and drawn without pressing Edit.
10. Tidy this: choose it and drag a box round a junction (try west of Edinburgh near -3.405, 55.930 on the map, or any junction). A list of suggestions appears. Show flies to one and draws the old part red and the new part green; Accept makes the change; Reject drops it; Accept all takes them all. Check that what is offered looks like a clean join.
11. Turn off "Miniature and small railways" or "Heritage railways" in Show: Box select and Tidy leave those lines alone.
12. Press Update, and Apply if offered: your edits are still there afterwards. A change whose line has gone from the new data says "(no longer applies)".
13. Known gaps, not faults: lines cannot be drawn, reshaped or split yet; kind and state cannot be set; there are no station tools or Bridge tool yet; Publish does not include your edits yet.

Decisions for the owner: should Box select also take lines that cross the box edge? Should Publish include edits as soon as they exist, or only when you press a separate button?

## Where we stopped (2026-12-16, owner out of ChatGPT usage; carry on tomorrow)
- Golden Ticket: all five scenes built and on the dev site. Scene 5 is built by scripts (build-golden-scenes, build-golden-scene-5, build-golden-train, make-badge-pictures), see DESIGN.md.
- Unicorn: currently the green cut-out (unicorn.png) at 54 px behind the wall left of the cottage. Owner may get ChatGPT to paint it into the plain gold picture (prompt in reference/badge-prompts.md); if so, cut only the unicorn patch from that picture and paste it onto the base.
- Ticket edge: owner asked for it less jagged; last change was a mask plus one clean line, owner has not yet confirmed it looks smooth.
- Not committed yet: all the profile work (pictures, scripts, clock hands, layout, sizes, groups). Ask the owner before committing.
- Still to do: batches of 10 ticket pictures, Flying Scotsman deflector pictures, Firebase rules (owner), real-site go-live (ask first), step 3 later stages.

Later tonight (owner, 2026-12-17, not at the PC yet): change the Operators used ticket so it shows a different number of trains at each level. Not started; details (how many trains per level, and whether it replaces the single-train stages in DESIGN.md "Operators picture stages") to be asked when the owner is back. The owner also said everything in the last update sounds good.
Correction (owner, 2026-12-17): the ticket to change is the "Operators used" MILESTONE ticket (picture web/site/badges/operators.webp, three Azuma trains in a station with a "3 OPERATORS" sign), not the totals-box pictures (those stay as they are, "already perfect"). It should show a different number of trains at each level (bronze 3, silver 5, gold 7 are the thresholds). Waiting for the owner tonight.
Update (owner, 2026-12-17): the Operators used milestone ticket should show just 1 train for each level (not 3, 5 and 7 trains). Open: which train at each level, and whether it is the same train in different colours or the four totals-box trains (Class 231, 220, 802, ScotRail HST). Asked the owner; nothing built.
Operators used milestone ticket (2026-12-17): prompts written (empty station, three train stages, digit sheet). Waiting for the owner's pictures; then build: cut out the trains, stack by level, draw count and live clock from the digit sheet, nothing at 0 operators. To confirm: bronze 1 train, silver 2, gold 3 (stacking), rather than only the level's own train.
Operators ticket (2026-12-17): stacking confirmed; bronze = 802, silver = adds 220, gold = adds HST. Prompts reordered and given to the owner one at a time (scene 0 first).
Operators ticket (2026-12-17): ChatGPT attempts to add trains to the station put them off the track and with wrong liveries. New method: each train drawn alone on flat green from the owner's reference photos, placed on its track by script. Station picture operators-ticket-0.png is approved. Waiting for the owner to agree and send the train pictures.
Operators ticket (2026-12-17): layout and order settled (see DESIGN.md: HST nearest and bronze, 220 silver, 802 furthest and gold). Waiting for the owner's ChatGPT picture; then ask ChatGPT to remove trains one at a time (gold, then silver) to get the stages; I cut out and stack them.

Suggestions page (owner idea, 2026-12-17, NOT for now; bring it up when the time is right, e.g. once friends are using the site/app): a page for users with accounts to write suggestions, with a drop-down to say which area the change is about (e.g. map, stations, badges, profile, app). The owner is notified when one is made, and there is an easy way to hand the suggestions to Claude so the owner and Claude can discuss whether each should be added. Open questions for later: how the owner is notified (email, a badge in the owner page, a phone notification), where suggestions are stored (database rules so only the owner can read all of them), whether users see their own, spam limits, and the hand-over format (an export button or a "copy all" in the owner page).
Android (2026-12-17): app project, dev app, icons, service worker and dev gate built; both debug apps compile. To do: test on the emulator (offline, dev gate screen), owner installs on their phone and tries (checklist to be given), an in-app "update available" message, a download page on the website for the signed real app, profile data offline.

Account settings: change email and password, drop Google (owner request, 2026-12-17): the owner currently signs in with Google for the main account and wants a separate email address and password instead, and to stop using Google sign-in. Wanted on the settings page: change password, change email, and for people who joined with Google, add an email and password to the SAME account (so owner status and all data are kept) and then remove the Google sign-in. Things to settle: whether Google sign-in is removed for everyone or only available per account; the account has an authenticator (two-step) so each change needs a fresh sign-in with the code; changing email sends a confirmation link to the new address. Not built yet.

- Operators ticket (2026-12-17): ChatGPT's latest try still stacked the trains; the owner wants all three trains on the same Y level. Tickets paused until the owner is back at the PC.

- Operators ticket paused (2026-12-17, ChatGPT not working): best base is reference/badges/operators-ticket-gold-try5.png; the last whole-picture prompt (HST copied from the model picture hst-model.png, platform hiding the wheels) is in the chat and DESIGN.md. Also waiting: simpler website logos (real and dev) from ChatGPT; the website uses the app picture meanwhile.

- Operators ticket (2026-12-17): the whole-picture prompt (try5 + hst-model uploaded) worked: `reference/badges/operators-ticket-try6.webp` is the owner's "perfect" picture bar two small things. I removed the two odd curls on the HST skyline by script: `reference/badges/operators-ticket-try6-fixed.png`. Still open: the Class 220 (middle train) is a little too small; sign and clock board are still blank (operator count and live clock to be drawn later).
- Operators ticket stages (2026-12-17): final picture `operators-ticket-final.png` and the empty station `operators-ticket-empty.png` (ChatGPT, after removing trains one at a time failed). `scripts/make-operators-ticket.mjs` cuts the trains out by hand-traced nose outlines and builds `operators-ticket-none|bronze|silver|gold.png` (bronze = HST, silver adds the 220, gold adds the 802). Checked zoomed: clean edges. Next: the operator count on the sign and the live clock on the board (digit sheet from ChatGPT), then web versions and the profile page hook-up. Not committed yet.
- Operators ticket (2026-12-17): stage pictures dropped (see DESIGN.md). Waiting for the owner to say what the ticket shows instead of trains appearing by level; the count on the sign and the live clock on the board are still wanted.
- Operators ticket (2026-12-17): digit sheet `reference/badges/digits.webp` (yellow-orange seven-segment, orange outline) tried on the real sign and clock board: `operators-ticket-digits-mock.png` looks good. Waiting for the owner to confirm the digits, then build the profile hook-up (empty station at 0 operators, three-train picture otherwise; count on the sign, live clock on the board).
- Milestone tickets (2026-12-17): new Distance picture received (Chiltern Class 68 with four coaches, red tail lights, blank milepost): `reference/badges/distance-new.png`. Waiting for the owner's digit sheets in each picture's style: `digits-stations.png` (platform sign; the sign is tilted about 1.3 degrees down to the right, so the app rotates the digits), `digits-miles.png` (milepost: digits, comma, MILES, KM). Operators uses the new empty-station and three-train pictures with the amber digits (`digits.webp`) and the live clock. Then hook all three into the profile page.
- Milestone tickets (2026-12-17): all three digit sets received and tested on the real pictures (mock-ups in reference/badges: stations-digits-mock-250.png, distance-digits-mock.png, operators-ticket-digits-mock.png). Stations: dark navy straight digits `digits-stations.webp`, the app tilts them 1.3 degrees clockwise to follow the sign board (board face about x 1039 to 1331, y 402 to 486 in stations.png). Distance: `digits-miles.webp` (0-9, comma, MILES, KM), milepost face about x 1432, y 508, 128 by 262 in distance-new.png. Operators: amber LED `digits.webp`. Waiting for the go-ahead to build them into the profile page (drawn live, updating with the counts; live clock on the Operators ticket).
- Milestone tickets (2026-12-17): numbers re-centred (owner: "centred better"): measured, the Stations number was 6 px low on the board (now centred at about (1184.5, 440) in stations.png) and the Distance number 2 px right and 3 px low on the milepost face (now centred at about (1494, 636) in distance-new.png); the Operators sign and clock were already within a pixel. Use these centres when building the profile tickets.
