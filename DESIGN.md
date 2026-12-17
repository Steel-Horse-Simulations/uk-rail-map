# Design

Only what the owner has said or confirmed. Questions live in `OPEN-ITEMS.md`.
Nothing is to be built until the owner gives the go-ahead.

## 1. Products

1. **Computer app**: where the owner edits the map. Windows only.
2. **Website**: hosts the map on the owner's domain, on free hosting, shared with
   friends, with accounts for personal tracking. Built early so features can be
   added to it easily.
3. **Android app**: for phone and tablet.

The first goal is the computer app working at a very basic level.

## 2. Map base

- OpenStreetMap is the base layer.
- Every railway station and line in the UK and Ireland is shown, plus the Isle of
  Man and Channel Islands.
- The part of France visible in the bottom right corner when fully zoomed out is
  included in full, like the UK: every line and station, editable, with French
  operators and services. France has its own soft colour.
- The map covers the Eurostar network and reaches Copenhagen and Oslo. The
  website opens on the same view as before and can be **dragged south to
  Marseille and the Alps, and east to just past Copenhagen** (about 13°E). These
  countries go into the computer app and the test website now, and reach the real
  site only when published.
- Past those edges the website **fades away**: to the east from 13°E, gone by
  about 14.3°E; to the south from about 43.2°N, below Marseille. The data carries on a
  station or two further (to 14.5°E and 43°N). The computer app has no fade and
  can be dragged and zoomed to everywhere there is data, so services can be added
  that run into the fade.
- Italy, Spain, Sweden, Czechia, Poland, Slovenia and Croatia have their **main
  lines and main stations**, as far as the map reaches (no empty countries). Each
  is its own publish area, so on the real website it stays hidden until it is
  published. Andorra has no railway: it is land only and appears with France.
- On a phone the **Where am I** button sits under the zoom buttons, clear of the
  south coast.
- The **Channel Tunnel is hidden** until both England and France are published.
- On a phone (a narrow screen) the website **opens closer in**, with Britain and
  Ireland filling the width: from about 49.6°N, 10.6°W to 60.9°N, 1.9°E (the
  owner's choice, option B). It can still be zoomed out as far as before. Wider
  screens open as before.
- The "To …" boxes saying where lines go past the east are **hidden** (too
  cluttered), on the website and in the computer app. The code is kept:
  `LINE_ENDS` in `src/map/layers.ts` brings them back, with their switch and a
  website. Their positions were set for the old fade at 8°E, so they would need
  moving out to the new one.
- On the real website a country does not show at all, land or boxes, until at
  least part of it has been published.
- France south of the northern regions, Belgium, the Netherlands, Germany,
  Luxembourg, Switzerland, Austria, Liechtenstein, Denmark, Norway and the
  countries above are **main
  lines and main stations only**, imported automatically with no upkeep.
- A lesser passenger line that **crosses a border** into a main-lines-only area is
  still shown, through to where it joins the drawn network (for example the
  Centovalli line to Domodossola, and Tirano). They are listed in
  `src/import/borders.ts`; the neighbours' other branch lines are not read.
- Only land and sea are drawn, each country a single shade. No roads, towns or
  other background detail at any zoom.
- Stations and lines are imported from OpenStreetMap; the owner then corrects,
  hides or renames.
- Lines follow the real track, not a schematic. Screenshots are a guide to markers
  and line styles, not to geometry.

### Colours (preview: `reference/previews/colours.html`)

| Area | Light | Dark |
|---|---|---|
| Sea | `#E3F3F9` | `#0F1C24` |
| England | `#FFFFFF` | `#33373C` |
| Scotland | `#BED9EF` | `#243A4C` |
| Wales | `#F5CFCF` | `#452F33` |
| Northern Ireland | `#D4EFD3` | `#2C4231` |
| Ireland | `#BCE6C9` | `#1F392A` |
| Isle of Man | `#E6DDF3` | `#383049` |
| Channel Islands | `#F6EBC8` | `#443D28` |
| France | `#C7D0F4` | `#2B3158` |
| Belgium | `#F9EDAE` | `#4A431C` |
| Netherlands | `#FBD9B5` | `#54361D` |
| Germany | `#DEDBD5` | `#403C38` |
| Luxembourg | `#D5E5BF` | `#35422A` |
| Norway | `#EBD3EA` | `#4A2E48` |
| Denmark | `#C3E8E2` | `#1E4341` |
| Switzerland | `#F4CCDB` | `#4B2836` |
| Austria | `#E0E7BC` | `#404424` |
| Liechtenstein | `#CBE0F4` | `#29405A` |
| Italy | `#D3EBCB` | `#2C4228` |
| Spain | `#F7E3B5` | `#4D3F1A` |
| Andorra | `#E3D3F0` | `#3C2D4E` |
| Sweden | `#CFE0F7` | `#243752` |
| Czechia | `#F9D4CC` | `#4F2F28` |
| Poland | `#E8E3C3` | `#45401F` |
| Slovenia | `#D0EDD8` | `#234533` |
| Croatia | `#EFD5E4` | `#4A2A3D` |
| Track grey | `#5A6B7A` | `#9AAAB8` |

### Light and dark mode

- The computer app is dark mode.
- The website and Android app default to light, with a remembered dark switch.
- Dark mode darkens the map colours as well as the menus.

## 3. Computer app

- Fresh design. The old app is only an occasional source of ideas.
- Used purely for editing the map. Works offline.
- Edits are private until published. The **Publish** button is in the computer app,
  not on the website.
- Pressing Publish shows the list of changes, grouped by area, to be confirmed
  group by group.
- Publishing is delayed by 1 hour. Each new publish restarts the hour, so several
  rounds of changes go out as one update and mistakes can be caught.
- Areas in the change list are assigned automatically: England's nine official
  regions, Scotland in two (split by a line from
  Helensburgh to Stonehaven, Perth and Dundee being South; option A in
  `reference/previews/scotland-split.html`), and Wales, Northern Ireland,
  Ireland, the Isle of Man, the Channel Islands and France one each.
- A group that is not confirmed stays in the editor and appears in the next list.
- Confirmed changes upload straight away, stay hidden online and go live after the
  hour, so this works with the PC off.
- During the wait the owner sees a countdown and what is waiting.
- **Cancel** pauses the countdown; the owner ticks what to cancel, and the rest
  carries on from the time that was left. If the app is closed while paused, it
  stays paused until the owner returns.
- **Publish now** lets the owner tick which changes go immediately.
- The list of changes is down the left side, with the map in view; clicking a
  change flies to it (option A in `reference/previews/publish.html`).
- Areas start unticked.
- The first publish is also confirmed area by area.
- **First version:** views the whole map with zoom and pan. No editing yet.

### Imported data

- National network (passenger and freight-only), heritage, metro, light rail, tram,
  miniature, closed and under-construction lines.
- **One line per railway:** parallel tracks are merged.
- **Narrow gauge** (metre gauge and the like) passenger lines are drawn thinner,
  at 0.6 of the standard width, everywhere. Heritage, tram and metro lines are
  unchanged. It is in the key.
- **Switzerland** has all its passenger lines and stations, not only the main
  ones, so the mountain lines and resorts show. No sidings, industrial,
  military or freight-only lines.
- All former railways are imported. Disused lines and removed lines are each behind
  a toggle, off by default.
- Sidings, yards and depots are not shown at all, and short loose pieces of line
  are removed.
- Lines are drawn fairly wide (about 4 px at city zoom).
- Corners are slightly curved.
- Trams are hollow (two thin edges) from city zoom and a thin line further out
  (option C in `reference/previews/trams.html`). The owner tried cross ticks
  first and did not like them.
- Track whose stops are tram stops counts as tram, even if OpenStreetMap calls
  it light rail (Manchester Metrolink).
- Heritage railways are drawn at half the width of other lines. Lines under
  construction are the same width as open ones.
- A heritage railway that shares a main line station meets it at one dot.
- The computer app has a street map (OpenStreetMap) switch, off by default, to
  help find places in cities. It needs the internet.
- Stations sit on the middle of their line. Where a line ends at a station, the
  station is at the very end of the line.
- A station with platforms on a second line: where that line crosses the
  station's own (as at both Glasgow termini) there is one dot, at the crossing.
  Where the lines do not cross, a dot on each, with one name halfway between them
  and nothing drawn between. (The editor can link two dots by hand.)
- Stations can be marked as request stops (built with station editing, step 3).
  It is set on the station and applies to every service.
- The map can only be dragged towards parts that are off the screen. When all of
  it fits in the window, it stays put. You cannot zoom out further than that.
- Closed stations are imported but hidden until their layer is switched on.
- An **Update** button fetches newer data when the owner chooses. Corrections are
  kept and the owner reviews what changed.

### Track with no service

| Line | Appearance | Shown by default |
|---|---|---|
| Open | Solid track grey | Yes |
| Under construction | Grey outline with diagonal hatching | Yes |
| Disused, track or route still there | Lighter grey | No |
| Removed | Faint thin grey | No |

- It stays grey after services are added.
- Under-construction style: `reference/screenshots/under-construction-style.png`.
- Separate on/off switches: heritage, metro, tram, disused, removed, under
  construction, closed stations, miniature and small railways (off by default).
- **Small railways:** a stand-alone piece of national track (open, disused or
  under construction, joined to no longer network) under 1 km is shown with the
  miniature railways, along with its stations. Heritage (cliff lifts included),
  tram and metro are not touched, nor is anything in the areas where only main
  lines are read. Sidings count as joining track up.
- Unserved stations have grey names. In the first version, stations are small
  white dots with a grey edge and there are no major dots yet.

## 4. Map appearance

### Zoom stages (preview: `reference/previews/zoom-stages.html`)

1. **Far:** one line per operator; only major stations named.
2. **Middle:** one line per operator; all stations named.
3. **Close:** each service individually, with stop circles, pills and one-way arrows.

Exact switching points are to be tuned on the working map.

### Stations, stages 1 and 2

- Major station: a big dot, as on the London Underground map.
- Other station: a small white dot on the line.
- Non-major station where two or more lines run side by side: one circle the size
  of a major dot, with a grey border instead of black.
- Up to 4 operators sit side by side. With more than 4, a single line: black
  (`#000000`) in light mode, off-white (`#F2F2F2`) in dark mode.

A station yet to open is drawn as a dashed ring (option B in
`reference/previews/request-stops.html`).

### Stations, stage 3

Style example: `reference/screenshots/station-style-example.png`.

- One **major** setting per station controls both the big dot and the pill.
- Stop: a white circle on the line, ringed in the service colour. A service ending
  there looks the same.
- Several services side by side at a non-major station each get their own circle.
- Major station: a white, black-bordered pill. With only one line through it, a
  larger black-bordered round dot instead.
- A pill covers only the lines that stop. A passing line runs by. If it lies
  between stopping lines, the pill splits, joined by a thin bar running underneath
  the passing line.
- Passed station: the line runs straight through with no dot.
- Pick-up only: up arrow in the circle. Set-down only: down arrow. Seen when zoomed
  in close.

- Two separate stations with a walk between them are joined by a thin double
  line, as on the London Underground map (option A in
  `reference/previews/station-choices.html`).
- Which stations are major starts from a suggested list (termini, big
  interchanges) that the owner corrects.

### Station names

- Placed automatically; the owner can move any of them.
- Operator's colour if one operator calls, black if several, grey if unserved.

## 5. Operators, routes and services

### Operators

- Every operator can be added, with a main country, other countries served and a
  colour.
- Countries group the menus, filter the website and break down statistics.
- Each operator has a default service type, which a service can override.
- Also recorded: a short name (such as LNER), a logo the owner adds, and whether
  it is a past operator (kept for old statistics).
- In step 3 operators are only a list. Lines are not coloured by operator until
  services are added.

### Routes and sections

- A **route** is built from smaller **sections**, e.g. East Coast Main Line =
  Edinburgh to Newcastle + Newcastle to York + and so on.
- A section is made by picking its two end stations; the app follows the track. Add
  a "via" point if it picks the wrong way.
- A section can be used in more than one route, and a fix applies everywhere.

### Services

- Every railway service is to be added, by hand. (The owner may add more detail.)
  In the UK all by hand. Elsewhere mostly automatic: suggested from
  OpenStreetMap, for the owner to approve.
- Suggestions are approved an operator at a time: untick the wrong ones and
  accept the rest. A later OpenStreetMap change is listed to accept or ignore.
- Station names abroad are the local ones; searching an English name still finds
  them. Each person chooses miles (the default), kilometres, or each country's own
  unit (miles in the UK, kilometres elsewhere).
- A service is assigned to routes, then narrowed to sections within them.
- Each station is marked **passed**, **stop**, **pick-up only** or **set-down only**.
- Entered once for both directions, except where marked one-way or where a stop
  differs. Pick-up only flips to set-down only on the return (and the reverse),
  and can be changed.
- Every distinct stopping pattern is its own service. A tick box marks it rare;
  rare services are hidden behind a toggle that everyone can use.
- Shows in the operator's colour, with an optional own colour. Switching the
  own-colour toggle off shows the operator colour.

- A service is named automatically from its operator and end stations (such as
  "LNER: London King's Cross to Edinburgh"), with an optional note like "via
  Leeds".
- A service can also have a route number, as used in much of Europe; it is
  optional and shown with the name.
- Its stops are set from a tick list: choose the sections, every station appears
  in order ticked as a stop, then untick or change them.
- A variation is made by copying a service and changing it. Each copy is its own.
- Also recorded: days it runs, seasonal, how often, and sleeper.

### Service types

| Type | Appearance |
|---|---|
| Main (default) | Solid, full width |
| Metro | Same width as main; middle 50% white, edges coloured |
| Heritage | About 50% of main width |

### One-way working

- Applies to services, not routes or track; whole service or chosen sections.
- Solid white chevrons spanning the line width, evenly spaced, pointing in the
  direction of travel. Shown only when zoomed in.

## 6. Line ordering

- Automatic, to avoid crossings; where unavoidable, the minimum number.
- The owner can override the order on a section, with a warning if that adds
  crossings.
- When a service joins partway, existing lines shift to keep the bundle centred,
  very gradually over a long distance so it is barely noticeable.

## 7. Buses and ferries

- Operators for each are added in their own menu sections, with the same details as
  train operators.
- Buses: major connections, chosen by the owner from routes imported from
  OpenStreetMap, with missing ones drawn by hand. Dotted line. Stops are placed by
  hand, snapped to the road centre; the app follows the road between them, with via
  points to correct it.
- Ferries: dashed line. Imported from OpenStreetMap; the owner picks which to show
  and assigns operators. Routes going the same way share one line until they split.
- Ferries leaving the map: a box at the port listing destinations when further out,
  dashed lines to the map edge when zoomed in on the port.
  (`reference/previews/overseas-ferries.html`)
- Buses and ferries appear once zoomed in enough not to get in the way.

## 8. Website

### Access and accounts

- Anyone can view the map. Accounts are by invitation; only they can track.
- The owner makes one-time invite links on the website, on an admin page only the
  owner can use, and removes accounts there.
- Login: Google, or email and password.
- Usernames are unique and fixed; only the owner can change one. 3 to 20 letters,
  numbers or underscores; capitals do not make a name different.
- The owner can **reserve usernames** on the admin page and send one with an
  invite. The person sees it filled in and may change it; if they do, it stays
  reserved. Only the invite it was sent with can take a reserved name.
- A **strict profanity filter** on usernames: rude words are refused anywhere in
  a name, including number swaps. The database rules enforce it. A name the
  owner sends with an invite is allowed whatever it is.
- Pressing your username opens a **settings page**: light or dark, two-step
  sign-in, sign out, delete account. Light or dark is saved to the account, from
  that page or the moon button, and follows you to any device.
- A message says when an account has been signed out, however it happened,
  including when the owner removes it.
- A short privacy note, and a way to delete an account.
- Deleting or removing an account erases its records at once. The username stays
  reserved until the owner releases it on the admin page.
- When the owner removes someone, the owner deletes their sign-in (email
  address) by hand in the Firebase console; the admin page says which one. No
  secret key is kept on the server for it.
- Two-step sign-in with an authenticator app (not text messages): required for
  the owner, optional for everyone else. The owner does not need Google sign-in.
- Until the first publish, the site shows a plain "Coming soon" page.

- Heritage railways and disused lines are off by default, on the website and in
  the computer app.
- On the website's settings page a person chooses which switches start on. It is
  saved to their account and restored every time the map is opened; changes made
  on the map last until it is closed. The Android app is to do the same. The
  computer app has no sign-in and keeps remembering its switches as now.
  Visitors without an account get the usual defaults each time.

### Sharing

- Statistics are private until shared. Sharing is by friend request: once accepted,
  both see each other's.
- TSW records are shared only if a separate TSW switch is on.

### Hosting (all free plans)

- Domain: `steelhorsesimulations.app`, registered with Cloudflare. Not used for
  anything yet, so the map takes the main address.
- Website and map: Cloudflare Workers, with static files.
- Login and user data: Firebase.
- Ask the owner before using anything that needs payment details.

### First website version

The published map (as in the first computer app, with layer switches and dark
mode), invite links, usernames and login. Tracking and friends come later.

- Extras: station search and a "where am I" button. No street map switch and no
  shareable links.
- Works properly in a phone browser: switches fold into a menu, all by touch.
- A visitor lands straight on the map, with a small Sign in button.
- An invite link works once, for one person, within 7 days.
- Logo: a railway line with one station, on dark blue (option A in
  `reference/previews/logos.html`).
- The site is called **SHS Rail Map**. Search engines are asked not to list it.
- Admin page: invite links (each with a note saying who it was for), unused
  invites with cancel, who has joined (username, join date, last sign-in),
  removal, and publish history.
- Visitors see only a small "Map updated" date.
- Members have a **what's new** list they can open; nothing is sent to them.
- The owner's edits are backed up automatically each day, with one copy online;
  any day can be restored.
- Clicking a station shows the services and operators calling there, and your
  own history there.
- Members can **report a mistake**; reports are listed with the spot on the
  admin page. Only the owner invites people.
- A link to a station or a route can be shared, and opens for anyone.
- Approved layouts: `reference/previews/website-map.html` (computer and phone,
  light mode) and `website-accounts.html` (sign in, invite, admin).

## 9. Personal tracking

- Tracks stations visited, track travelled, and services and operators used.
- Each user chooses in settings: **log a journey** (start, end, service, which ticks
  everything) or **tick things off** individually.
- Dates are optional.
- A station where the user's train stopped is **visited**. One passed without
  stopping is **passed through**, a separate state.
- On the map, what has been done stays coloured and the rest fades. Visited: filled
  circle. Passed through: half-filled circle. Neither: empty circle. (Option A in
  `reference/previews/progress-view.html`, with the half-filled circle chosen
  later so that dashed only ever means yet to open.)
- Statistics: stations visited and passed through with percentages; distance and
  percentage of track per route; operators and services used; by country, and by
  year where dated.
- Logged journeys are kept as a list with dates, which can be edited or deleted;
  the ticks follow from it.
- A journey that matches no service is made by picking start, end and any via
  stations, then unticking the stops passed through.
- A journey can also record the train type or number.
- Friends are compared by figures side by side, and a friend's map can be opened
  on its own.
- Ticks and journeys are kept when a station closes or a service stops.
- Percentages are of a chosen area: the UK, one country, or everything.
- Ferry and bus trips can be logged too, with their own figures.
- Progress bars, and **badges** for completing an area or country, for
  milestones (such as 100 stations), and special ones the owner makes up.
- Milestone badges have bronze, silver and gold levels; place badges are
  earned or not. A badge stays earned when a new station opens, showing what is
  left to visit. The owner makes special badges from a list of stations, lines
  or services. Accepted friends see them; unearned ones show greyed with
  progress.
- Badges are **tickets** (`reference/previews/badge-tickets.html`). A country's
  ticket has its flag as the base. A special badge is a plain purple ticket
  until it has its own picture. The first two: **Highlands**, a Highland cow;
  **West Highlands**, a Black 5 steam engine on Glenfinnan viaduct.
- Highlands covers Inverness to Wick and Thurso, to Kyle of Lochalsh, south to
  Blair Atholl and east to Forres. West Highlands covers Glasgow to Oban, and
  to Fort William and Mallaig. Custom pictures are to be cartoon style; the
  owner may supply them (12:7 landscape, clear of the right fifth and the
  middle of both ends).
- A ticket not yet earned is grey with a padlock. The Highland cow looks over a
  drystone wall.
- Clicking an earned custom ticket opens its whole picture, not as a ticket.
- **Ends of the Line** (a thistle): Thurso, Wick, Kyle of Lochalsh, Mallaig,
  Oban, Stranraer, North Berwick and Tweedbank. **Glasgow** and **Edinburgh**
  badges cover each city and its suburbs.
- Tickets with a custom picture have no tear line or star.
- **Fife** (the Forth Bridge): every station in Fife. **Nessie** is the Inverness badge (see
  below).
- **Skye**: travel from Kyle of Lochalsh to Portree by bus, so that bus route is
  one of those to add.
- A milestone badge is one picture; the ticket's edge shows bronze, silver or
  gold, and the app writes the level's number on it (on the station sign for
  stations visited), on the full picture too.
- Stations visited: bronze 10, silver 100, gold 250 (the owner may change
  these).
- Distance travelled: bronze 100, silver 500, gold 1,000 miles.
- Operators used: bronze 3, silver 5, gold 7 (owner, 2026-12-15, to match the totals picture).
- First trip abroad: the picture flies the flag of the country that first
  trip abroad by train reached.
  Abroad means outside the UK (England is not abroad from Scotland).
- City badges count the city and its suburbs. Pictures agreed: Birmingham
  (Bullring bull), Manchester and Salford (worker bee), Liverpool (Liver Bird),
  Leeds (owl), Sheffield (molten steel), Bristol (suspension bridge and
  balloon), Newcastle (Tyne Bridge), York (Minster), Nottingham (Robin Hood),
  Aberdeen (granite buildings), Dundee (RRS Discovery), Cardiff (red
  dragon), Swansea (Mumbles lighthouse), Belfast (yellow shipyard cranes),
  Dublin (Ha'penny Bridge), Cork (Shandon bell tower), Brighton (Palace
  Pier), Bath (Roman Baths), Galway (red-sailed hooker boat).
- More city pictures agreed: Bradford (City Hall), Cambridge (punting),
  Canterbury (Cathedral), Carlisle (Hadrian's Wall), Chelmsford (radio mast),
  Chester (Eastgate Clock), Chichester (Market Cross), Colchester (Roman
  soldier), Coventry (Lady Godiva), Derby (ram), Doncaster (green steam
  engine), Durham (cathedral above the river), Ely (eel), Exeter (quayside),
  Gloucester (tall ships), Hereford (Hereford cow), Hull (Humber Bridge),
  Lancaster (red rose), Leicester (fox), Lichfield (three spires), Lincoln
  (Lincoln Imp), Milton Keynes (concrete cows), Norwich (canary), Oxford
  (Radcliffe Camera), Peterborough (cathedral), Plymouth (Smeaton's Tower),
  Portsmouth (Spinnaker Tower), Preston (Harris building), Salisbury (spire),
  Southampton (ocean liner), Southend (pier train), St Albans (clock tower),
  Stoke-on-Trent (bottle kilns), Sunderland (Roker lighthouse), Truro (Cornish
  pasty), Wakefield (rhubarb).
- Bletchley has its own badge (owner asked), although it is in Milton Keynes. Picture: a wartime
  code machine.
- Also agreed: Winchester (Round Table), Wolverhampton (wolf), Worcester
  (swans). That completes England.
- Scotland: Dunfermline (Robert the Bruce), Perth (Stone of Destiny),
  Stirling (Wallace Monument).
- The Nessie picture is now the Inverness badge: visiting Inverness earns it,
  and Fort William is no longer part of it.
- Wales: Bangor (pier), Newport (Transporter Bridge), Wrexham (Pontcysyllte
  aqueduct).
- Northern Ireland: Belfast, Bangor (marina), Derry (Peace Bridge), Lisburn
  (linen loom), Newry (Craigmore viaduct).
- Ireland: Dublin, Cork, Galway, Limerick (King John's Castle), Waterford
  (cut glass), Kilkenny (castle).
- **Over the border**: first train between England and Scotland; a bagpiper.
- **Settle to Carlisle** (whole line; Ribblehead viaduct; picture received, reference/badges/settle-carlisle.png, Northern Class 158 on the viaduct), **Lake District**
  (Windermere and the Cumbrian coast; lake, fells, sheep), **Peak District**
  (Hope Valley line; hiker).
- **Cornwall** (every station; tin mine engine house), **Sea Wall** (the coast
  at Dawlish; train and waves), **Isle of Wight** (every station; the Needles),
  **Under the Sea** (first Channel Tunnel trip; train among fish).
- **Snowdonia** (Conwy Valley line; mountains, slate), **Heart of Wales**
  (Shrewsbury to Swansea; sheep), **Cambrian Coast** (Machynlleth to Pwllheli;
  Harlech Castle), **The Long Name** (Llanfairpwll station; its sign).
- **Causeway Coast** (Derry to Coleraine and Portrush; Giant's Causeway),
  **Belfast to Dublin** (first train across the Irish border; Irish dancer).
- London has four, by kind of travel: main terminus stations, Underground, DLR
  and trams, everything else. Pictures: Tower Bridge, Big Ben, red double-decker
  bus, Tube train.
  Pairing: terminus stations Big Ben, Underground Tube train, DLR and trams
  Tower Bridge, everything else the bus.
- A line or route counts as done when all of it has been travelled, whether
  or not the train stopped everywhere.
- No record of past journeys to bring in.

## 10. Train Sim World view

- An option that hides the main map and shows the TSW routes. UK and Ireland only.
- Only the owner adds routes, in the computer app, by marking sections of the map.
- Each route has its own colour. Alternative colourings, one at a time: owned or
  not, main operator, developer.
- Routes sharing track run side by side.
- Upcoming routes have a release date. They look like under-construction track
  until then, and become normal automatically. Users can record a pre-order where
  one is available.
- Users track routes owned, and sections driven (pick two stations on a route).
- A whole route can also be marked driven in one go. No driving history is kept.

## 11. Android app

- For the owner and invited friends, using the website login.
- View the map; update your own real-world and TSW tracking.
- Downloaded from the website, not Google Play. The app says when there is an update.
- Works without a signal and syncs later.
- Location: shows where you are and offers to tick a nearby station, only while the
  app is open.
- For the owner only (with the authenticator code), the app can edit station
  details (including moving them and walking links), operators, routes and
  services, and TSW routes, and can publish as fully as the computer app. Track
  is drawn and reshaped on the computer only.
- Edits are kept as small change notes, stored online so phone and computer stay
  in step, and held on the phone while there is no signal. So the computer app
  saves edits that way from step 3.

## Editing lines and stations (step 3, approved)

Built after the website. Picture: `reference/previews/edit-mode.html`.

- An **Edit** button shows the tools. Changes save automatically, with undo, redo
  and a list of changes where any one can be found or put back.
- Lines: draw, delete, drag points, redraw a stretch, split, set kind and state.
  Drawing snaps to lines, stations and the real track from OpenStreetMap.
- Stations: add, remove, move (sticks to lines; a key places freely), rename, set
  kind, state and request stop, link or unlink two dots. Stations move with a
  reshaped line.
- A request stop is a smaller dot with × after the name (option C in
  `reference/previews/request-stops.html`). Stations that OpenStreetMap tags as
  request stops are marked to start with, for the owner to correct.
- Update keeps the owner's version and lists what OpenStreetMap changed.
- Clicking a line selects one stretch, junction to junction; clicking again
  nearby adds the next.
- A **tidy this** tool for messy junctions: drag a box round them, and it suggests
  clean joins to accept or reject.
- Dragging a box selects everything inside, to delete at once.
- Details of the selected station or line are in a panel down the right.
- Operators follow after this.

Special badge prompts: pictures use a word-only style description (no reference picture, which caused problems for the owner) and a local train in the real livery for the route (Settle to Carlisle: Northern Class 158; Cornwall: GWR green Class 150). Cornwall picture received (reference/badges/cornwall.png, engine house, lighthouse, Class 150 in GWR green). Dawlish Sea Wall keeps a Class 800 by the owner's choice; picture received (reference/badges/sea-wall.png), the owner may retry another time. Future prompts should be more detailed about what ChatGPT tends to get wrong (layout and direction, which side the sea is on, trains in real livery).

Later badge sets (owner, 2026-12-15): once the UK ones are done, every capital city gets a ticket, and every Rhaetian Railway (RhB) line gets a ticket. Which capitals (those on the map only, or all of Europe) and how the RhB lines are split (by named line or by route) are still to be agreed; see OPEN-ITEMS.md.

Aberdeen: picture received (reference/badges/aberdeen.png), a navy Class 158 in front of the harbour, oil ship and granite skyline with the Marischal College tower. No saltire on the train. The train's front gangway looks wrong and may be redone. What worked for prompts: a postcard-style three-quarter view with the train in the foreground; a strict flat side-on layout gave a building with a train stuck in front.
Aberdeen retry later (owner): the Class 158 front should have a central corridor connection (tall narrow gangway with a black rubber frame between the two windscreens); ChatGPT keeps drawing a plain door. The current picture stays in the ticket until a better one arrives.
Under the Sea (Channel Tunnel): picture received (reference/badges/under-the-sea.png), a cross-section with ferry, fish, chalk and a Eurostar-like train in the tunnel. Replaced by the second version (five coaches, a nose at both ends); the owner said "much better".

East of Inverness (owner, 2026-12-15): first answer "a bridge, no junction" was then CORRECTED by the owner: the real problem is that one line joins the other, runs along it for a bit, then leaves. The lines should be connected where they join and where they leave. Exact drawing still to be confirmed (see OPEN-ITEMS.md).
East of Inverness, confirmed by the owner: join the two lines where the second one first meets the first on the left, join them again where they separate, and draw the X between them as a proper crossing where the lines swap sides (shared track where they run together). To be built after the station-fix fork finishes, since both rewrite the same data.

Bridge and crossing markers (owner, 2026-12-15, not yet approved to build): the PC app should let the owner mark where one track goes over another, so route finding does not take silly routes through a crossing that has no junction. The markers are an editor tool only and are not shown on the website or the Android app.
Bridge markers, how to mark (owner): choose the Bridge tool and click the crossing point; the app marks that crossing as no connection, with a small bridge symbol shown in the PC app only.
Bridge markers (owner): marked manually, no automatic marking by the import. The owner will add services in the Android app, so route finding there needs the markers: they are saved in the shared map data (hidden, never drawn) so the PC app and Android app both use them for routing; the website ignores them and shows nothing.

Mockup review (owner, 2026-12-15): the website sign-in and settings page mockup is good (approved as a direction). Profile totals: the owner wants a way to see what unlocks each badge, and a small picture in each of the four total boxes (stations visited, stations passed through, miles of track travelled, operators used); the pictures are still to be chosen.
Badge details (owner): tapping or clicking a badge turns the ticket to show, inside the ticket, how to unlock it, with a progress bar and info. Applies to earned and not-yet-earned badges.
Totals pictures (owner): the owner will get four new cartoon pictures for the profile totals boxes (stations visited, stations passed through, miles of track travelled, operators used); prompts written 2026-12-15, square, plain pale background.
Mockup review (owner, 2026-12-15): the website accounts page mockup (reference/previews/website-accounts.html) is good (approved as a direction).
Mockup review (owner, 2026-12-15): the PC app services and routes mockup (pc-services-routes.html) is good (approved as a direction). The owner is getting a small bridge icon made for the Bridge tool.
Mockup review (owner, 2026-12-15): the Android app screens mockup (android-screens.html) is good (approved as a direction).
Bridge icon (owner): picture received, an old stone arch bridge with a steam train on top and a track passing underneath, cut to a transparent circle at reference/badges/bridge-icon.png (512 by 512) for the PC app Bridge tool.

Isle of Wight (owner): the prompt train must look like a real Island Line Class 484 (ex-London Underground): boxy, flat upright front with two separate windscreens in a dark navy-black upper panel, bright yellow lower front panel, dark navy blue sides, pale blue-white doors, thin yellow stripe. Prompt updated in reference/badge-prompts.md.
Profile totals boxes (owner, 2026-12-15): each picture fills the whole rounded box and fades away where the text is (text on the left, picture on the right). The four totals prompts must be changed to a wide format for this, after the owner approves a rough drawing; the rough drawing is in reference/previews/website-badges-profile.html (not approved yet).
Profile totals boxes (owner): the whole box is filled with sky (and ground) behind the text, lightened a little under the text so it stays readable; the main subject sits on the right half. So each totals picture must have sky across its whole width, with nothing important on the left half.
Totals pictures (owner): sketch approved. Prompts are wide (3 to 1), sky across the whole picture, subject in the right half, and do not mention the fade; the website adds the fade itself. Prompts in reference/badge-prompts.md section E (local, not pushed).
Profile totals boxes text (owner): the small label goes on top and the big number below it; the percentage of the UK goes in small text under the number (example: label "Stations visited", number "137", "4.9% of the UK").
Profile totals boxes (owner): the text sits near the top of each box, so the lower part of the picture (ground, grass, platform) has room for more detail; the boxes are a little taller (about 86 px in the mockup).
Operators picture (owner): the four trains run on four parallel tracks side by side in a three-quarter view, each train on its own track further back and a little smaller than the one in front, staggered to the right (not stacked straight above each other). Prompt updated in reference/badge-prompts.md; sketch in website-badges-profile.html.
Profile totals (owner): stations visited and stations passed through share one wider box, with a platform display board in the picture that the app writes both numbers on; so three boxes in total (Stations, Track travelled, Operators used), all wider than before (about 350 px each, 4 to 1 pictures). The sketch is in website-badges-profile.html; prompts not yet changed to match.

Totals prompts (owner approved the three-box sketch): rewritten as three 4 to 1 prompts (Stations display board blank, Track travelled milepost blank, Operators on four staggered tracks) with a little extra ground detail across the bottom fifth. In reference/badge-prompts.md section E.

Operators picture trains (owner): four real-style British trains, legally distinct (similar shapes and colours, no logos or lettering): orange London Overground-style Class 378, navy and purple Northern-style Class 158, dark green Great Western-style Class 800, red-maroon CrossCountry-style Class 220 Voyager; all four face right, nose at the right-hand end.

Operators picture update (owner, 2026-12-15): two ChatGPT pictures faced the wrong way (right), so all four trains now face LEFT, with their rear carriages running off the right edge of the picture (noses must stay inside). Trains now: orange London Overground-style Class 378, navy ScotRail-style Class 170, red Welsh Transport for Wales-style Class 175, dark green Great Western-style Class 800 (the Northern Class 158 and CrossCountry Voyager were dropped). No flags, saltire or dragon.
Operators picture (owner): the intercity train is LNER-style (Class 800 Azuma: white body, deep red nose and thin lower band) instead of Great Western-style.
Operators picture (owner, 2026-12-15): ChatGPT trains were too generic and liveries not quite right, and the tracks must end somewhere: each track now ends in a short buffer stop in front of its train on flat grass (no steps). Train and livery details made more specific; the owner may send photos of the real liveries.

Pictures received 2026-12-15: Aberdeen (new, corridor connection fixed), Sea Wall (new, Class 800 with tunnel, wall on the beach), Isle of Wight (Class 484), Peak District, Lake District (Northern Class 158), and the totals pictures for Stations (blank display board) and Miles (blank milepost): reference/badges/aberdeen.png, sea-wall.png, isle-of-wight.png, peak-district.png, lake-district.png, totals-stations.png, totals-miles.png. Their prompts were removed from reference/badge-prompts.md. Owner asked that the trains in all remaining prompts be very accurate and detailed.
Operators picture (owner, 2026-12-15): twice ChatGPT drew an extra empty fifth track, drew a raised wedge of grass, and the buffer stops looked like logs; the prompt now says exactly four tracks, one flat field, and describes a British buffer stop (steel frame, red beam, two round buffers, diagonal braces). The owner offered reference pictures of the trains; trains still looked wrong.
Operators picture (owner, 2026-12-15): reference photos received and saved locally (not committed) in reference/train-photos: London Overground Class 378, ScotRail Class 170 (dark blue with white/pale-blue dots, yellow front), Transport for Wales Class 231 (red nose, silver-grey body), TransPennine Express Class 802 (sky blue and navy), and two buffer stops. The four operators trains are now 378, 170, 231 (Welsh) and 802 (the owner wrote 321 for the Welsh train but their photo and earlier message say 231, to be confirmed); buffer stops use the red-and-white painted beam on black legs.
Welsh train in the operators picture (owner, confirmed): Class 231, not 321 (typo).
Profile totals (owner, 2026-12-15): the display board text is smaller so it stays inside the board; the milepost number and unit sit higher on the post so the flowers do not cover them; there is also a kilometres version (842 miles = 1,355 km, "KM" on the post). Miles or kilometres is a setting (to be added to the settings page).
Operators picture (owner, 2026-12-15): liveries are right, but ChatGPT got the SHAPE of the Class 170, 231 and 802 wrong (the 378 is right); shape descriptions rewritten from the owner photos in reference/train-photos (nose profile, windscreen, lower nose, doors, windows).
Operators picture (owner, 2026-12-15): the owner is pausing the Operators totals picture after several ChatGPT attempts (each in a different chat). The prompt and train descriptions stay in reference/badge-prompts.md. Until a picture arrives, the profile mockup keeps the rough sketch for that box.
Operators picture (owner, 2026-12-15): new idea, a single train instead of four, with a nicer background: TPE Class 802 in rolling green countryside (layered hills, hedgerows, trees, stone wall, village with church tower), facing left with its rear off the right edge, one track ending at a red-and-white buffer stop. Prompt in reference/badge-prompts.md section E.
Operators picture stages (owner, 2026-12-15): the Operators totals picture changes with progress. One blank picture before any operators are used (empty track, no train), one picture before bronze, then bronze, silver and gold; trains offered: TfW Class 231, ScotRail HST (owner to send a photo), CrossCountry Class 220 Voyager (photo received, reference/train-photos/class-220.png), TPE Class 802. The track runs right through the picture with no buffer stop. Which train goes with which stage is still to be confirmed.
ScotRail HST photos received (reference/train-photos/hst-front.png, hst-side.png); HST prompt written for the Operators stage pictures.
Operators pictures (owner, 2026-12-15): the owner likes the countryside Class 802 picture already made; other stages are made by editing it (edit prompts in reference/badge-prompts.md), not from fresh prompts.
Operators picture stages (owner, confirmed 2026-12-15): Blank (no operators used) = empty track; no medal = TfW Class 231; bronze = CrossCountry Class 220; silver = TPE Class 802; gold = ScotRail HST.
Operators no-medal picture (Class 231): owner says the second, corrected version is better; the nose-fix wording is noted in reference/badge-prompts.md.
Class 231 extra photos received (reference/train-photos/class-231-b.png, -c.png): red wraps the windscreen frame and the whole roof top, pale white-grey chin and skirt, large cab door with handrails, thin orange line under the roof, grey lower band.
Operators no-medal picture (Class 231) finished (owner happy), saved as reference/badges/operators-231.png.
Operators pictures finished (owner, 2026-12-15), saved in reference/badges: operators-blank.png (none), operators-231.png (no medal), operators-bronze-220.png, operators-silver-802.png, operators-gold-hst.png. The numbers of operators needed for each stage are not decided yet.
Operators used stages (owner, confirmed 2026-12-15): no medal 0-2 operators (blank picture at 0, Class 231 at 1-2), bronze 3-4 (Class 220), silver 5-6 (Class 802), gold 7+ (ScotRail HST). Replaces the earlier "gold at 5".
Class 172 prompts (owner, 2026-12-15): replaced by the Class 730. West Midlands Railway version (photos in reference/train-photos/class-730-wmr-*.png) applied to Birmingham, Coventry, Lichfield, Stoke-on-Trent, Wolverhampton, Worcester. Milton Keynes and Bletchley get the second operator version (owner confirmed: London Northwestern Railway, LNWR, not LNER) once a photo arrives.
Class 730 placement (owner asked Claude to decide, 2026-12-15): WMR orange for Lichfield; LNWR green for Milton Keynes and Bletchley; both operators on two tracks for Birmingham, Coventry, Wolverhampton. Stoke-on-Trent and Worcester: no 730 (not their routes); proposed picture without a train, to be confirmed. LNWR photos in reference/train-photos/class-730-lnwr-*.png.
Stoke-on-Trent and Worcester pictures have no train (owner, 2026-12-15): empty track with the scenery as before.
Birmingham New Street (owner, 2026-12-15): a separate stop with its own picture (platform scene, WMR and LNWR Class 730 either side of an island platform); Birmingham stays the Bullring bull. Not every picture needs a track or a train.
Class 720 (Greater Anglia) from owner photos (reference/train-photos/class-720-*.png) applied to Cambridge, Chelmsford, Colchester. Ely, Norwich, Peterborough are Class 755 routes (owner: use both 720 and 755; 755 to follow with a photo). Cambridge may also get a 755.
Class 755 (Greater Anglia, Stadler FLIRT; the owner typed 455, meant 755) from owner photos (reference/train-photos/class-755-*.png): used for Ely, Norwich, Peterborough; Cambridge shows both 720 and 755 on two tracks.
Electric trains (owner, 2026-12-15): prompts for electric trains must say so and draw a pantograph and overhead wires on slim masts. Done for the Class 730 and Class 720 prompts. Note: Class 450, 375, 377 (and Tube/DLR) use a third rail or no overhead wires, so they get none; Class 700 depends on the route.
Chiltern Railways Class 68 (diesel locomotive, blue livery) photos received (reference/train-photos/class-68-chiltern-*.png); Mk5 coach photos to follow. Pictures to use them in are still to be decided.
Chiltern Mk5 coach photos received (reference/train-photos/mk5-chiltern-*.png). Owner: the Class 68 with Mk5 coaches is for completing the whole Chiltern route the Class 68 runs on; other Chiltern units to follow.
Chiltern route pictures (owner, 2026-12-15): High Wycombe, Banbury, Bicester with the Class 68 and Mk5 coaches; one picture of each train type (High Wycombe and Banbury Class 68 leading, Bicester Mk5 driving coach leading). Landmarks for High Wycombe and Bicester are suggestions, Banbury is Banbury Cross; to be confirmed. Prompts in reference/badge-prompts.md.
Class 68 and Mk5 reference photos at many angles received (reference/train-photos: class-68-*.png, mk5-*.png; none in Chiltern livery); Chiltern prompts rewritten from them, the livery taken from the Chiltern photos.
Irish Rail 22000-class from owner photos (reference/train-photos/irish-22000-*.png) applied to the seven Irish prompts (Belfast to Dublin, Dublin, Cork, Galway, Limerick, Waterford, Kilkenny).
Northern Ireland Railways Class 3000 from owner photos (reference/train-photos/class-3000-ni-*.png) applied to the six NI prompts (Causeway Coast, Belfast, Bangor, Derry, Lisburn, Newry).
Great Western Class 165 from owner photos (reference/train-photos/class-165-gwr-*.png) applied to the five Class 165 prompts.
South Western Railway Class 450 (third-rail electric, no pantograph, no overhead wires) from owner photos (reference/train-photos/class-450-swr-*.png) applied to the four Class 450 prompts.
East Midlands Railway Class 170 livery from owner photos (reference/train-photos/class-170-emr-*.png): aubergine purple, pale silver-grey doors, yellow band over windscreen and yellow lower nose, pale wavy pinstripe. Applied to Nottingham, Derby, Leicester, Lincoln.
Class 375 (Southeastern, navy and sky blue, third rail) and Class 377 (Southern, mint green and white, third rail) from owner photos (reference/train-photos/class-375-se-*.png, class-377-southern-*.png) applied to Canterbury, Brighton, Chichester. St Albans left unchanged: it is a Thameslink route (Class 700), not a 375; to decide.
Class 700 (Thameslink) from owner photos (reference/train-photos/class-700-thameslink-*.png) applied to London main terminus (ground rail, no wires) and St Albans (changed from Class 375 to Class 700, overhead wires and a raised pantograph).
Routemaster bus from owner photos (reference/train-photos/routemaster-*.png) applied to the London everything-else prompt.
Steam engines (owner, 2026-12-15): Flying Scotsman (green, 60103) is the Doncaster picture and Mallard (blue, 4468) has its own prompt; names and numbers on both must be written exactly. Place for Mallard still to be chosen. Photos in reference/train-photos/flying-scotsman-*.png and mallard-*.png.
Steam engines (owner, confirmed 2026-12-15): Mallard goes in the York picture (with the Minster); Flying Scotsman stays at Doncaster and needs one more place (to be chosen). Names and numbers exact on both.
Grantham (owner, 2026-12-15): new place with the Mallard (near where it set its 1938 speed record). Landmark suggested by Claude: St Wulfram's church spire and an apple tree; to be confirmed.
Flying Scotsman second picture (owner, corrected 2026-12-15): the England/Scotland border badge, not Berwick-upon-Tweed. Landmark suggested by Claude: a border standing stone with a thistle and a Tudor rose, on a clifftop by the North Sea; to be confirmed.
The Border badge (owner, 2026-12-15, corrected: it is the BORDER that is the badge, not Berwick-upon-Tweed): the Scottish-English border on the East Coast Main Line, with the Flying Scotsman; to unlock it you have to travel that section of line (not just visit the station). Section confirmed (owner): exactly the track that crosses the border itself, with no station of its own; when the tracking step is built, find the start and end of that track from the England/Scotland border on the map.
The Border badge picture (owner, 2026-12-15): shows the real railway border sign (photo reference/train-photos/border-sign.png): board reading ENGLAND and SCOTLAND, panel reading ACROSS THE BORDER, St George cross and saltire, Tudor rose, thistle, lion and unicorn; the words BRITISH RAILWAYS are included (owner: it is not a logo, so fine), and the sign is to be copied as closely as possible.
Flying Scotsman wording rewritten in detail from the owner photos (smoke deflectors, smokebox, number plate, frames, front end, colour); applied to the Doncaster and Border prompts.
Flying Scotsman deflectors (owner tests, 2026-12-15): correct orientation is deflector plates parallel to the engine, smokebox door seen only as a thin sliver from the side; wording saved in the Doncaster and Border prompts. Owner-tested picture for the Border works (reference only, not saved yet).
Flying Scotsman / Border pictures (owner, 2026-12-15): paused after many ChatGPT tries; owner is giving up on these for now. Best so far is the plain side-view picture (smokebox door drawn as a full circle, two small deflector tabs); the three-quarter front view and the photo-detail versions came out worse (artifacts, extra tracks, engine sunk in the ground). Lessons: keep the engine simple and side-on; ask for exactly two tracks and no points; deflector geometry (plates parallel to the boiler) is the thing ChatGPT gets wrong. Revisit at final picture polish; the saved Doncaster and Border prompts hold the latest wording, and reference/train-photos/flying-scotsman-front-plan.png is a rough guide drawing.
Flying Scotsman deflectors (owner, 2026-12-15, overrides the earlier note about accepting a flaw): the smoke deflector error is NOT acceptable in any final picture. The engine and its names must be right (respect for the Flying Scotsman and Sir Nigel Gresley). The Doncaster and Border pictures stay unfinished until the deflectors are correct. Moving on to the other trains meanwhile.
DLR train (owner photos, 2026-12-15): the new DLR B23 (white with turquoise-teal lower sides, black front with a central door); the DLR prompt (London DLR and trams, Tower Bridge) rewritten from the photos. Photos in reference/train-photos/dlr-b23-*.png.
London Underground train (owner, 2026-12-15): changed from the Piccadilly line 1973 Tube Stock to the Metropolitan line S Stock (owner preference; photos reference/train-photos/s-stock-*.png); prompt rewritten. Red front and doors, silver-white body, blue lower stripe. Third and fourth rail, no overhead wires.
Southend Pier train (owner photos, 2026-12-15): the modern green and cream pier train; prompt rewritten (names on the sides left out). Photos in reference/train-photos/southend-pier-*.png. An older blue train also exists (in one photo); green chosen as the main one.
Edinburgh Trams badge (owner, 2026-12-15): new badge for completing the whole Edinburgh Trams line (airport to Newhaven). Croydon trams: no separate picture; they count in the London DLR and trams badge. Prompt added from owner photos (reference/train-photos/edinburgh-tram-*.png): white tram, crimson band, grey-black front, pantograph under overhead wires; Edinburgh Castle suggested as the landmark, to be confirmed. DLR colours line fixed to white and turquoise-teal.
Edinburgh Trams picture (owner confirmed, 2026-12-15): the Scott Monument and Princes Street Gardens, not the castle (Edinburgh Castle is used in another ticket). No Croydon Tramlink picture or badge: confirmed.
Edinburgh Trams picture (owner made it with the prompt, 2026-12-15): saved as reference/badges/edinburgh-trams.png; looks good (tram, Scott Monument, gardens, clock tower).
Notch (owner, 2026-12-15): ChatGPT drew the ticket notches (white semicircles) onto the Edinburgh Trams picture; owner does not want them. All prompts now say not to draw any notch or cut-out on the edges. The saved reference/badges/edinburgh-trams.png has the notches and needs to be redone or cropped.
Edinburgh Trams picture fixed (2026-12-15): notches removed; reference/badges/edinburgh-trams.png replaced with the clean version. Done.
Chiltern landmarks confirmed (owner, 2026-12-15): High Wycombe = red kite, Windsor chair and beech woods; Bicester = colourful cobbled shop lane in a honey-stone town; Banbury = Banbury Cross. All three Chiltern prompts are final wording, still to be tested in ChatGPT. Other Chiltern units: owner will send photos later.
Owner decisions (2026-12-15): capital badges only for capitals inside the mapped area (London, Edinburgh, Cardiff, Belfast, Dublin, Paris, Brussels, Amsterdam, Copenhagen, Oslo, Bern and so on); RhB badges are one per named line (Albula, Bernina, Arosa, Landquart to Davos, Engadine and so on), each needing the whole line travelled; Ends of the Line (Scotland) also includes Largs, Gourock, Wemyss Bay and Helensburgh, so twelve places; station snapping stays at 100 m (no rebuild).
Search (owner report, 2026-12-15): searching "Cologne" found nothing because stations abroad keep their local names (Köln). Search now also tries the local spelling for common English city names (Cologne, Munich, Vienna, Brussels, Copenhagen, Prague, Rome and so on); test added. Not yet on the test site or the installer. The "Cologne Deutz listed twice" worry: there are two real stations, Köln Messe/Deutz and Köln Messe/Deutz (tief), the underground platforms, so nothing to fix.

Privacy and Google (2026-12-15, built, not yet on the test site): sign-in uses initializeAuth without a pop-up resolver, and passes the resolver only to the Google pop-up call, so nothing from Google loads until Continue with Google is pressed (email and authenticator sign-in never use it; the content security policy is unchanged and still allows Google). Privacy page lists what the browser keeps (switches, light or dark, sign-in session, signed-in note) and has a tick box to stop light or dark being remembered, on the device and in the account; the flag is the localStorage key rememberMode (0 = off), code in web/site/memory.ts and web/site/privacy.ts.
IJsselmeer and Markermeer (owner chose these two only, 2026-12-15): they were drawn as Dutch land because the sea outline (OpenStreetMap ocean polygons) leaves out inland lakes. `scripts/add-lakes.ts` (run: `node scripts/add-lakes.ts <netherlands.osm.pbf>`; the extract is in `%APPDATA%\Rail Map Extension\downloads`) appends the IJsselmeer, Markermeer and IJmeer (the Amsterdam end of the Markermeer) to `assets/land/sea.geojson` (13.26 to 13.30 MB), safe to re-run. Backup of the old land files: scratchpad `land-before-lakes` (copy back to restore). Not in the test site, installer or real website. Second batch (owner, 2026-12-15): Bodensee, Lake Geneva, Maggiore, Lugano, Como, Zurich, Lucerne, Mjosa and Vanern are now water too, by the same script (now takes the downloads folder: node --max-old-space-size=8192 scripts/add-lakes.ts <downloads folder>; it reads 13 extracts, about 20 minutes; islands under 0.05 km2 are left as land-coloured water). sea.geojson is 13.69 MB (was 13.26). Backups in the scratchpad: land-before-lakes (original) and land-before-lakes2 (with the two Dutch lakes). Vattern is NOT done: its eastern shore is in Ostergotland, an extract that is not downloaded (54 of 370 shoreline ways missing); it needs sweden/ostergotland (about 40 to 60 MB).
Heritage and disused off by default, and the dashed ring (built 2026-12-15, not yet deployed or committed): heritage and disused lines start off in the app and on the website. The website settings page has a "Map: what is on when the map opens" section (heritage, disused, removed, metro and light rail, trams, under construction and yet to open, closed stations), saved to the account as users/{uid}.opening and restored when the map opens after sign-in; switches changed on the map last only until the page is closed (session storage), and visitors with no account get the usual defaults. The computer app keeps remembering its switches, under a new storage key so the new defaults show once. Stations yet to open (status construction) are drawn as a dashed ring, from the same zoom as other dots; the key has a new line for it. firestore.rules allows only the seven switches, each true or false, to be saved on your own account (rules not yet published to the console). Light or dark on the settings page now goes through memory.ts.
Profile page (built 2026-12-15, owner chose "profile page with example data"; not deployed): `web/site/profile.html`, `profile.ts`, `profile.css`, reached from a Profile link in the signed-in map header (hidden until signed in); the settings page was not changed (another fork owns it), so it has no Profile link yet. Shows the username and joined date, three totals boxes (Stations with the display board "VISITED / PASSED", Track travelled with the milepost, Operators used with the stage picture by count: 0 blank, 1-2 Class 231, 3-4 bronze 220, 5-6 silver 802, 7+ gold HST), three milestone tickets (stations 10/100/250, distance 100/500/1,000 miles, operators 3/5/10) with a progress bar, and 19 place and special badge tickets from `src/profile/badges.json`. There is no tracking yet, so every figure is zero and every ticket is grey with a padlock. Tapping any ticket opens a box with its picture and how to unlock it; the unlock text is only what this file confirms, otherwise "Unlock details to come". "Percentages of" (UK, a country or everything) and a miles/kilometres switch are view-only for now. The saved account setting `units` ("miles" or "km", miles if missing) is read from the user's own document; there is no way to save it yet (the settings page and firestore.rules need a `units` field: to do). Pictures are 800 px WebP copies made by `node scripts/make-badge-pictures.mjs` into `web/site/badges/` (1.6 MB in all), added to the website build only when Firebase is configured. Tickets are drawn by the page with the notch; the pictures are plain rectangles.
Profile page open question: the operators milestone ticket (bronze 3, silver 5, gold 10, from the earlier list) and the Operators used totals picture (bronze 3-4, silver 5-6, gold 7+, confirmed 15 December) disagree on gold (10 against 7). The page uses 10 for the milestone and 7 for the picture; the owner should say if the milestone gold should be 7 as well.
Operators ticket (owner, 2026-12-15): gold at 7, matching the totals picture; src/profile/badges.json and its test updated. Open question on line above is settled.
Top to Bottom ticket (owner, 2026-12-15): a new special ticket for visiting both Thurso and Penzance stations, named Top to Bottom. Picture: a wooden signpost with two arrow boards (THURSO and PENZANCE, exact wording) beside the track, with a navy ScotRail-style HST; prompt in reference/badge-prompts.md section B. Thurso also still belongs to Ends of the Line and Highlands.
Top to Bottom picture (owner, 2026-12-15): a Highland coo on one side (Thurso, right) and something Cornish on the other (Penzance, left). Cornish feature chosen by Claude: a ruined tin-mine engine house with a tall chimney; to confirm. Fixed a clash in the prompt (it said no diesel train, but the HST is diesel).
Top to Bottom coo (owner, 2026-12-15): wears a traditional tartan hat (a tam o' shanter with a red pom-pom, red, green and navy tartan, no clan crest).
Top to Bottom (owner, 2026-12-15): plain red/green/navy tartan hat on the coo is good; tin mine good; two HSTs, ScotRail on the Thurso side and GWR on the Penzance side of the sign; scenery local to each side (Cornish coast, St Michael's Mount, engine house; far-north Scottish cliffs, lighthouse, coo). GWR HST livery is a guess (Brunswick green, lighter band, no logos): owner photo wanted.
Top to Bottom train (owner, 2026-12-15): not two trains: ONE HST with the signpost in front of it, Great Western livery on the left of the post and ScotRail livery on the right, the same train; GWR photo received (reference/train-photos/gwr-hst-1.png): dark teal-green body, yellow bulging nose chin, no GWR lettering in the picture.
Top to Bottom (owner, 2026-12-15): rough drawing approved (reference/train-photos/top-to-bottom-sketch.png). The HST has a power car at each end (either end can be the front): GWR-style power car and coaches left of the signpost, ScotRail-style right; coo in the right foreground; prompt updated.
Top to Bottom first ChatGPT try (owner, 2026-12-15): close. Problems: train shape wrong (curved track made the near end huge), and the Thurso side did not feel Scottish. Prompt changed to a straight, level, side-on track with both ends the same size, and a more Scottish right side (purple heather, thistles, ruined castle on a sea cliff, sea stack, misty mountains). Try picture: reference/train-photos/top-to-bottom-try1.png.
Top to Bottom (owner, 2026-12-15): restarted from scratch; the signpost is now big, rising from the bottom edge with large boards high up; straight track; train in the middle band.
Top to Bottom liveries (owner, 2026-12-15): corrected from the owner photos (reference/train-photos/gwr-hst-1.png and hst-front.png, hst-side.png). GWR: all dark green, only the lower nose chin yellow. ScotRail: navy, NO yellow on the lower nose; yellow only as a panel on the upper cab front around the windscreen with a thin orange line; rear half of side silver-grey.
Top to Bottom third ChatGPT try (owner, 2026-12-15): everything is perfect except the train liveries, which are not accurate. Keep the signpost, coo, scenery and straight track as drawn. Try picture: reference/train-photos/top-to-bottom-try3.png.
Top to Bottom liveries, second correction (owner, 2026-12-15): rest of the picture is perfect. GWR must be clearly green (racing green), yellow only on the lower chin. ScotRail: navy front half, white-grey rear half with a Scottish skyline silhouette (Edinburgh castle on its rock, horse-and-rider statue, monument spire; Glasgow clock tower, crane, arch bridge), yellow angled panel around/under the windscreen, no yellow on the chin; coaches royal blue with a wavy pale blue/lilac/white ribbon at the end next to the power car and grey skirt.
Top to Bottom (owner, 2026-12-15): the GWR green of the photo was correct (keep the photo green, not racing green); the problem was too much grey. Grey is now only a thin line on the carriages.
Top to Bottom fourth ChatGPT try (owner, 2026-12-15): almost perfect. Fixes: no grey stripe on the GWR coaches; no wavy swoosh on the ScotRail coaches (plain royal blue). Try picture: reference/train-photos/top-to-bottom-try4.png.
Top to Bottom (owner, 2026-12-15): the ScotRail coaches KEEP their grey lower band; only the swoosh is removed. The GWR coaches lose their grey line.
Top to Bottom fifth try (owner, 2026-12-15): ScotRail coach grey too dark (make it a light silver-grey); a white band at the front of the GWR power car must go. Try picture: reference/train-photos/top-to-bottom-try5.png.
Top to Bottom (owner, 2026-12-15): the grey band on the ScotRail coaches must be exactly the same grey as the white-grey rear half of the ScotRail power car.
Top to Bottom picture FINAL (owner, 2026-12-15): the fifth try is the final picture, saved as reference/badges/top-to-bottom.png. Further ChatGPT edits were making it worse, so no more changes. Known small flaws accepted by the owner: GWR coach grey line and ScotRail coach grey shade as drawn. Added to the profile badge list (id top-to-bottom, unlock: visit both Thurso and Penzance stations; greyed with example data) with a WebP copy in web/site/badges/.
Settings (built, not yet live): a Distance choice (Miles or Kilometres) saved as users/{uid}.units (values miles or km; the rules allow only those); the profile page uses it; the settings page links to the profile.

More lakes (owner-approved lakes work, 2026-12-15, fork): `scripts/add-lakes.ts` now knows 99 lakes (12 from before, Vättern, 86 new) and takes `--new-only` (only lakes not in the file) and `--only=key,key`. Each lake is added only if it lies in the mapped area and is not already water in the sea shapes, and its area is compared with the real figure (warning above 5%). `sea.geojson` is 14.27 MB (was 13.69), 98 lakes in it. Added: Switzerland (Neuchâtel, Thun, Brienz, Biel, Murten, Zug, Walen, Sempach), Italy (Garda, Iseo, Orta, Varese, Trasimeno), France (Annecy, Bourget, Serre-Ponçon, Lac du Der, Lac d'Orient), Germany (Müritz, Schwerin, Plau, Kummerow, Chiemsee, Starnberg, Ammersee, Steinhude, Dümmer, Plön, Eder), Austria (Attersee, Traunsee, Wörthersee, Mondsee, Wolfgangsee, Millstatt, Ossiach), Norway (Randsfjorden, Tyrifjorden, Øyeren, Tinnsjø, Norsjø), Denmark (Arresø, Furesø, Mossø, Esrum, Tissø), Sweden (Bolmen, Skagern, Ivösjön, Ringsjön), Great Britain (Windermere, Ullswater, Derwent Water, Bassenthwaite, Coniston, Kielder, Rutland, Bala, Vyrnwy, Trawsfynydd, Lomond, Ness, Awe, Maree, Morar, Tay, Shiel, Shin, Rannoch, Ericht, Lochy, Arkaig, Earn, Katrine, Fannich), Ireland (Neagh, Erne, Corrib, Derg, Ree, Mask, Conn, Allen, Sheelin, Melvin, Leane). Not added: Ringkøbing Fjord (already sea), Balaton (outside the map), Vättern (needs the Östergötland extract). Areas more than 5% from the real figure are mostly reservoirs or lakes whose real figure varies: Øyeren 14% (delta marsh), Bala 13%, Eder 11%, Rutland 10%, Lochy 7.5%, Katrine 7%, Kielder 6.5%, Dümmer 6.4%, Earn 6%, Ivösjön 5.6%, Varese 5.4%; Loch Shin is 30 km2 against 22.5 (34% out, check). The ireland extract holds only the Republic: Lough Neagh and Lough Erne (north) come from united_kingdom. Backup of the land files before this: scratchpad `land-before-lakes3`. Vättern looked "blue" in the pictures because it is Sweden's land colour (pale blue #CFE0F7, close to the sea #E3F3F9); it is land with no lake drawn, not sea. Not in the test site, installer or real website yet.
Vättern and Loch Shin (owner approved the download, 2026-12-16): downloaded the Östergötland extract (49.8 MB, openstreetmap.fr mirror) to %APPDATA%\Rail Map Extension\downloads\ostergotland.osm.pbf and added it to the Vättern entry in scripts/add-lakes.ts. Vättern is now in assets/land/sea.geojson: one outline, 25 islands (Visingsö shows), water 1830.6 km2 against the real 1856 (0.8% out); sea.geojson is 14.32 MB (99 lakes). Loch Shin: nothing wrong with the shape (one ring, 27.9 km long like the loch, drawn correctly in the pictures); the 30.1 km2 is the OSM outline at the raised hydro level, and Wikipedia 22.5 km2 is probably an older figure (unconfirmed), so no real area is set for it. The importer list (src/import/download.ts) was NOT changed, so the app does not download Östergötland; only add-lakes needs it. Backup of the land files before this: scratchpad land-before-lakes4. Pictures: scratchpad preview lakes5-vs-light.png and lakes5-vs-dark.png (read; Vättern and Loch Shin both show correctly in light and dark). Not in the test site, installer or real website yet.
Liechtenstein colour (owner, 2026-12-16): was pale blue and looked like a lake in light mode; now a pale lime (light #DDEBAA, dark #4A5522), not close to its neighbours Switzerland and Austria (red/pink).
Station-yet-to-open ring size (owner, 2026-12-16): rings were far bigger than normal dots when zoomed out (icon image has pixelRatio 2, so css radius = 11 x icon-size); sizes now follow the dot sizes: 0.09 at zoom 4 up to 0.8 from zoom 14.

Step 3 scoping (owner, 2026-12-16; the go-ahead to BUILD has NOT been given): draft stages are edit mode and saving, stations, lines, the tidy tool, the Bridge tool, update-keeps-your-edits, operators (list only). When the go-ahead comes, the tidy this tool goes first (to fix the owner's remaining junction faults such as Coquelles and Waverley). Editing stays in the computer app only (no website editor).

Going live (owner, 2026-12-16): the plan is to start step 3 after the junction-fault fork finishes, the Firestore rules are published by the owner, and the owner has done the browser walk-through on the test site. Updates to the main website are to be done through the PC app (publishing the map from the PC app), not by deploying from the command line. Real-site page code (npm run web:deploy) is never run without asking.

Who does what on updates (owner, 2026-12-16): map data goes to the main website from the PC app; anything else needed (website page code, deploys, console steps Claude can do) is done by Claude, not left to the owner. Still agreed: Claude asks the owner before the first update of the real website (going live), and the owner publishes the Firestore rules in the Firebase console.

Channel Tunnel is ONE line (owner, 2026-12-16, CONFIRMED): the map draws the tunnel as a single line from portal to portal, joined at both ends to the main lines, not as two bores. The station and terminal points stay. The import drops the second bore as its last step (`src/import/tunnel.ts`, `singleBore`: an open main line lying wholly between the two mouths and beside other track along all of it; the through line reaches out past the mouths, so it stays; the mouth areas are left alone). Test: `test/import-tunnel.test.ts`. The Coquelles terminal loop is left as it was; the owner fixes it by hand in the editor.

Owner's check of 2026-12-16, fixes built (owner to look; not yet in the test site, installer or real website):
- Inverness: the join 25 m before the station was being undone because `lowerPlatforms` (levels.ts) took the V's join for platforms underneath and moved the station dot to it, cutting the line back. A line that merely ends on another (within 5 m of its own end) no longer moves the station, and a line that runs into a served line just short of the dot counts as served too (no extra dot on the other leg).
- Waverley, Perth, and any station: a second dot is only made if it is at least 90 m from the station's own (how far platform tracks spread at a big station, AT_STATION in merge.ts). Closer than that it is one station on tracks side by side. This removes the second dots on parallel tracks (Waverley 35 m, Perth 46 m, Liverpool James Street 45 m and the like). Perth's far dot (116 m, on the diverging main line) stays. NOT yet confirmed by the owner for stations other than those two.
- Perth extra track: the second platform track sits 44 m from the main line, and the open-ground rule (OPEN_GROUND, merge.ts) was 40 m, so it was drawn as a line of its own. It is now 48 m; Kelvindale and the other separate railways 40 to 90 m apart are unchanged in the pictures checked; across the UK about 27 short stretches changed (6 km out, 3.5 km moved).

- Second-dot rule, addition (2026-12-16, not yet confirmed for other stations): a line that runs beside the station's own for 400 m or more (within 400 m of the station, 3 to 60 m off) is the next track over, so it gets no second dot even if its nearest point is over 90 m away (`runsBeside` in `src/import/levels.ts`). Test: "a line that runs beside the station's own for 500 m…". This is what removes Waverley's second dot.
Luxembourg colour (owner, 2026-12-16): the owner meant Luxembourg (not Liechtenstein) when they said a country looks like a lake: its pale blue (#D4EEF9) was almost the sea colour. Now a soft orange (light #F7CFA6, dark #5A3A1C), clear of its neighbours Belgium (yellow), France (lavender) and Germany (grey). Liechtenstein keeps its lime colour.
Liechtenstein colour (owner, 2026-12-16): put back to its old pale blue (light #CBE0F4, dark #29405A); the owner had meant Luxembourg, which is now soft orange.
Luxembourg and Liechtenstein colours swapped (owner, 2026-12-16): Luxembourg is the pale lime (light #DDEBAA, dark #4A5522); Liechtenstein is the soft orange (light #F7CFA6, dark #5A3A1C).
Luxembourg and Liechtenstein colours (owner, 2026-12-16, FINAL): Luxembourg soft orange (light #F7CFA6, dark #5A3A1C); Liechtenstein pale lime (light #DDEBAA, dark #4A5522). The owner tried them the other way round and preferred this.

Waverley and Inverness (owner, 2026-12-16, after checking the earlier fork's data): Perth and the Channel Tunnel are good. Waverley still had two parallel tracks through the station and should have ONE line; Inverness's join was there but sharp. Fixed in src/import/station-fixes.ts (an import step after the tunnel step; scripts/station-fixes.ts applies it to saved data): Waverley keeps the line through the station dot and drops the second track of the pair (found by the points the lines share, so it only acts on that pattern inside the Waverley box), the stub past the loop is cut; Inverness's line from the east now bends into the other line over about 130 m, ending on the same join point (25 m before the dot), which does not move. Both are targeted at these stations only, not general rules (a general "parallel lines at a station" rule would flatten real multi-track stations). Not yet confirmed by the owner.

Junction faults closed (owner, 2026-12-16): Waverley and Inverness are close enough from the pictures; the owner will finish them by hand with the editor (step 3). Perth and the Channel Tunnel are good. Coquelles and the small hump east of Waverley are also left for the editor. The junction-fault work is finished.

Step 3 go-ahead (owner, 2026-12-16): step 3 (editing) is approved to build, first slice only: Edit mode with saving, undo and redo, the changes list, the Tidy this tool and box select. Stations and line drawing follow later. Computer app only.
All tickets on the test site (owner, 2026-12-16): every planned ticket (about 90) goes on the profile page, greyed with example data and a plain placeholder picture where there is no finished picture yet. Pictures are swapped in batches: the owner sends finished pictures one at a time, and Claude saves each to reference/badges/<id>.png and updates the test site after every tenth.
Placeholder picture (owner, 2026-12-16): received and saved as reference/badges/placeholder.png (sign reading PLACEHOLDER / PICTURE COMING SOON, blue-grey train behind). It is the one shared picture for every ticket without its own picture.

All tickets on the profile page (owner, 2026-12-16; built, not yet seen on the test site): src/profile/badges.json now lists 108 place tickets (the 20 from before plus 88 new ones taken from the prompt headings in reference/badge-prompts.md) and 3 milestones. New tickets are marked "placeholder": true and share ONE picture, web/site/badges/placeholder.webp, made from the owner's reference/badges/placeholder.png (a sign reading PLACEHOLDER / PICTURE COMING SOON). To swap a finished picture in: save it as reference/badges/<id>.png and run node scripts/make-badge-pictures.mjs, which makes web/site/badges/<id>.webp and removes the flag. Unlock text is only what DESIGN.md says, otherwise "Unlock details to come" (cities: "Covers the city and its suburbs. The station list is to come."). Two Bangors (bangor-wales, bangor-northern-ireland); Inverness is the Nessie ticket, so no second one. The page groups tickets as Special badges, London, England, Scotland, Wales, Northern Ireland, Ireland, with jump links at the top, two columns on a phone.

Step 3, first slice BUILT 2026-12-16 (go-ahead given; NOT yet confirmed by the owner, awaiting the test checklist in OPEN-ITEMS.md). Computer app only, nothing on the website.
- Edit button (left panel, "Editing") shows a tool bar (Done editing, Select, Box select, Tidy this, Delete, Undo, Redo) and a right-hand panel (Selected, Tidy suggestions, Your changes). Picture: reference/previews/edit-mode.html.
- Edits are small change notes kept in `edits.json` in the app's data folder beside (not inside) the imported `data` folder, saved automatically about a quarter of a second after each change. A note says which lines (by a key made from the line's shape) it took away and which it put in their place; the map is the imported lines with the notes that are switched on laid over them. So an Update never touches the owner's edits; after an Update the notes find their lines by shape again, and a note whose line has gone is marked "no longer applies".
- Undo and Redo (buttons, Ctrl+Z, Ctrl+Y) step through the notes; any one change can also be put back, whatever order it was made in, and switched on again. Clicking a change in the list flies to it.
- The window draws edits without reloading the imported lines: the main process serves `lines.geojson` with each line's position in the file added as `ix` (the file on disk is unchanged), edits hide lines by `ix` with a filter, and the lines a note put in their place are drawn from a small source of their own in the same styles.
- Select: click a line to see its kind, state, length and points (read-only for now). Box select: drag a box; lines wholly inside it are selected (a line that crosses the edge of the box is not), then Delete (button or Delete key).
- Tidy this: drag a box round a junction; it offers (a) cutting a hook (a turn of more than 120 degrees within 70 m of a line's end), (b) closing a gap of 2 to 15 m between a line end and the line beside it, (c) making lines that touch within 2 m share exactly one point, by the import's own `joinTouching`. Each can be shown (red is the old part, green the new, drawn only within 150 m of the place), accepted or rejected, or all accepted. Accepted ones are change notes like any other. Only open railways are joined to each other, trams are left out of (b) and (c), and the tools reach only the lines that are showing with the switches as they are.
- Not built yet (later in step 3): drawing, reshaping, splitting, redrawing a stretch; setting kind and state; the station tools and request stops; the Bridge tool; a separate listing of what Update changed against the owner's edits. Publishing does NOT include the owner's edits yet: Publish sends the imported data.
- On the current data Tidy has nothing to offer at Waverley, Perth or Inverness (already tidied by the import); about 540 small places across Britain have at least one suggestion (mostly gaps).

Step 3 first slice decisions (owner, 2026-12-16): Box select takes only lines wholly inside the box. Publish keeps sending the imported map; the owner's edits are included only when a separate button is pressed (to be built with the publishing part of editing).
The Golden Ticket (owner, 2026-12-16): a new special ticket for reaching gold in all three main tickets (250 stations, 1,000 miles, 7 operators). Picture: a golden steam locomotive at a station with three gold medals (station, track, train) on the platform; prompt in reference/badge-prompts.md section B. On the profile page with the placeholder picture until the picture arrives.
The Golden Ticket stages (owner, 2026-12-16): Scottish setting (Highland station, viaduct, loch, mountains, thistle medals). Four pictures by the number of main tickets at gold: 0 = empty stands, no train; 1 and 2 = that many medals, no train; 3 = three medals and the golden steam locomotive. Medals fill from the left whichever tickets earned them (count-based, not per ticket). Prompts in reference/badge-prompts.md section B. The profile page needs the same picture-by-count code as the operators ticket once the pictures arrive.
The Golden Ticket, revised (owner, 2026-12-16): EIGHT pictures, one per combination of the three main tickets at gold; each ticket has its own fixed medal in its own stand in the order shown on the website (left stations with a little station building, middle distance with straight track, right operators with the front of a small train; thistle on each). The train arrives only when all three are gold. The station clock is drawn with a BLANK face (no hands); the website draws live hands showing the real time on top (to be built when the pictures arrive: needs the clock centre and size, the same in all eight pictures). Prompts: reference/badge-prompts.md section B.
The Golden Ticket, revised again (owner, 2026-12-16): bronze, silver and gold medals. Not 64 pictures: TWO scene pictures (A: empty stands, no train; B: the golden train, shown when all three are gold) plus NINE small medal pictures (stations, distance, operators x bronze, silver, gold; pure white background, square, cut out by Claude). The website places the medals on the three stands (left stations, middle distance, right operators) and draws live clock hands on the blank clock. A stand is empty until bronze, then bronze, upgraded to silver then gold. The owner makes the medal pictures in ChatGPT. Page code to be built when the pictures arrive: needs the stand and clock positions measured from scene A (same in scene B).
The Golden Ticket level rule (owner, 2026-12-16): the Golden Ticket has its own level (bronze, silver, gold) and it only levels up when all three medals are at that level or higher. Its level is never higher than the lowest of the three medals (level = the lowest of stations, distance and operators).
The Golden Ticket display (owner, 2026-12-16): the scene stays the same at every level; the ticket frame (and a small level marker) turns bronze, silver, then gold according to the lowest of the three medals, and the golden train arrives only when the ticket reaches gold. Each stand still shows its own medal (bronze, silver or gold), which can be higher than the ticket level. Frame colour and marker are drawn by the website, no extra pictures.
The Golden Ticket, revised again (owner idea, 2026-12-16): FIVE whole-scene pictures made in one chat (1 empty stands; 2 three bronze; 3 three silver; 4 three gold, no train; 5 three gold with the golden train). The website cuts each into three equal strips and shows, for each stand, the strip from the picture matching that ticket's level (e.g. two bronze and one silver: the first two thirds of the bronze picture and the last third of the silver one). Stands are centred at 1/6, 1/2 and 5/6 of the width; left stations, middle distance, right operators. Train picture only when the ticket is gold. Replaces the nine separate medals. Risk: seams where thirds from different pictures meet, so the scenery must be identical (one chat, edit requests), and the website can blend the seams.

The Golden Ticket page code (built 2026-12-16, not yet confirmed by the owner; waits for the real pictures): src/profile/golden.ts (pure: lowest-of-three level, which of the five scenes each strip comes from, seam positions, clock hand angles, example counts), web/site/golden.ts (canvas assembly with a soft seam blend), drawing in web/site/profile.ts (frame and corner marker B/S/G turn with the ticket level, grey with a padlock at none; live clock hands that move each minute; the dialog shows the same picture bigger). Settings are the "goldenTicket" object in src/profile/badges.json: clock.x, clock.y, clock.radius (GUESSES 0.5, 0.36, 0.06, to be measured from the real scene 1), blend (0.012 of the picture width), scenes (5). Until all five reference/badges/golden-ticket-1.png to -5.png exist the ticket stays "placeholder" and shows the shared placeholder; node scripts/make-badge-pictures.mjs converts them and removes the placeholder flag only when all five are in. The test page shows an example (stations gold, distance silver, operators bronze) and takes ?golden=none|bronze|silver|gold|mixed|real (real = the actual zero counts). Not done: measuring the real clock position, checking the seams with the real pictures, the real counts from tracking (step 6).
The Golden Ticket placement (owner, 2026-12-16): it sits in the Milestones part of the profile page, after the three main tickets, not in the Special badges group (it stays in the data under Special badges; the page moves it).
The Golden Ticket, complete picture extras (owner, 2026-12-16): the fully complete picture (scene 5, all three gold) also has a few Highland coos in the glen in the background, a haggis hiding in the heather bush on the platform, and a unicorn standing behind the low stone wall beside the white cottage. The wall is in all five scenes (empty behind it in 1 to 4). The owner can supply reference pictures of the haggis (they know specific species); the haggis wording is provisional until then.
Golden Ticket layout (owner, 2026-12-16): it sits on its own row BELOW the three main tickets with the same border (bronze, silver, gold by level) and the same progress bar. Its bar shows how many of the three medals are already at the ticket next level (e.g. 2 of 3 medals at silver = 67 percent); full once gold. Shown with the placeholder picture until the five scenes arrive.
The Golden Ticket scene 1 received (owner, 2026-12-16): reference/badges/golden-ticket-1.png (empty stands, clock tower, viaduct; the clock face also shows a printed 12 at the top and the 12 dots, no hands). Stands sit at about 0.19, 0.50 and 0.81 of the width, inside their thirds. Clock measured: centre x 0.5, y 0.239, radius 0.049 (config updated in badges.json). Train change (owner): instead of the golden steam locomotive, the complete picture (scene 5) has a Black 5 (black LMS 4-6-0) with crimson coaches crossing the viaduct in the background, on its left part; nothing on the platform track. Scene 5 prompt updated.
Haggis hiding place (Claude, 2026-12-16): behind the wooden barrel of purple heather to the right of the station door in scene 5 (the foreground heather in scene 1 is cut by the picture edge).
Clock numeral (owner, 2026-12-16): the owner likes the printed 12 at the top of the clock and wants it kept in all five scenes. The silver scene (3) lost it and needs it added. The clock sits in the MIDDLE strip, which comes from the distance medal's scene, so every scene must have the same clock (12, twelve dots, no hands). Prompts updated.
Golden Ticket corner marker (owner, 2026-12-16): the small coloured level marker in the corner is removed; the ticket edge colour (bronze, silver, gold) and the progress bar remain.
Clock 12 (owner, 2026-12-16): ChatGPT drew the 12 differently in another scene, so Claude puts it back: scripts/make-badge-pictures.mjs now copies scene 1 clock face (centre and radius from badges.json) over the clock in scenes 2 to 5 when converting, so all five scenes have the same clock with the 12 as in scene 1. Tested on a fake scene (an XII was replaced by the 12, no visible seam).
Haggis reference (owner, 2026-12-16): the Common Garden Haggis (Haggii s. hortensis), saved locally as reference/train-photos/haggis-1.png and haggis-2.png (not committed): a plump, almost spherical russet-brown furry animal, short sturdy legs with dark paws, tiny round black eyes, small rounded ears, a small solemn downturned mouth, and a dark round bonnet-like cap on its head with faint rust-red radial stripes and a round knob on top, which is part of the animal. It lives in gardens, beside old walls and hedges, so hiding behind the barrel of heather by the station fits. Scene 5 prompt updated; the reference picture carries a Haggis Wildlife Foundation logo and plate text that must not be copied.
Scene 5 first try (owner, 2026-12-16; saved as reference/badges/golden-ticket-5-try1.png): the picture is a good start, but the Black 5 is a funny shape, the coaches must be plain CRIMSON (no cream), the unicorn was far too big and must be to the RIGHT of the building, the three gold stars looked randomly placed (removed), no coos and no visible haggis. Fixes written as four separate edits (train and stars, unicorn, coos, haggis) in reference/badge-prompts.md; the owner may send a Black 5 photo.
Scene 5 first try, extra fault (owner): the Black 5 is drawn in FRONT of the viaduct, not on it; fix 1 now says it must run along the top of the viaduct, wheels on its track.
Scene 5 combined edit (owner, 2026-12-16): the owner asked for ONE prompt for the gold medal picture, so scene 5 is again one combined edit of the gold picture with the fixes built in (train on the viaduct, plain crimson coaches, no stars, small unicorn right of the cottage, coos on the left hillside, visible haggis). The four separate fixes stay in the prompts file as a fallback.
Scene 5 second try (owner, 2026-12-16; reference/badges/golden-ticket-5-try2.png): the combined prompt made it worse. The owner will use the four separate fixes instead, one at a time, from the gold medal picture.
Scene 5 (owner, 2026-12-16): the owner starts again from the plain gold medal picture and adds one thing at a time: Add 1 the Black 5 on the viaduct (one locomotive at the right-hand front end, four plain crimson coaches behind it), Add 2 a small unicorn right of the cottage, Add 3 three coos on the left hillside, Add 4 the garden haggis behind the right-hand barrel. The earlier combined and fix prompts are replaced. No stars.
Scene 5 Add 1 (owner, 2026-12-16; reference/badges/golden-ticket-5-add1.png): train now sits on the viaduct with plain crimson coaches, but the locomotive looks German, not a Black 5. A follow-up edit asks for a Stanier Black 5 look (tapered boiler, stovepipe chimney, curved cab roof, high-sided tender); the owner may send a Black 5 photo.
Black 5 reference photos (owner, 2026-12-16; reference/train-photos/black5-1..3.png, local only): black LMS Stanier 4-6-0 with a tapered boiler with thin red lining bands, a short thick stovepipe chimney with a flared top, a large round smokebox door, two low domes on the boiler, a sloping front footplate with a red buffer beam and round buffers, outside cylinders with Walschaerts valve gear and long silver coupling rods on three large spoked driving wheels, a small leading bogie, a cab with a curved roof and side window, and a high-sided straight tender with coal piled on top. Used for the scene 5 locomotive fix.
Scene 5 Add 1 (owner, 2026-12-16): the owner prefers a fresh prompt from the plain gold picture, not a fix, so Add 1 now carries the Black 5 description from the photos.
Scene 5 Add 1 try 2 (owner, 2026-12-16; reference/badges/golden-ticket-5-add1b.png): very close, but the red patch at the front of the locomotive must go, the train still looks in front of the bridge, and the coaches need redoing. Coach reference photos saved locally (reference/train-photos/coach-1..4.png; three are model photos, one real): BR Mark 1 carriage in crimson-maroon with thin cream lining along the body above and below the windows, grey roof, black ends and underframe. Add 1 prompt rewritten: train kept over the clearly visible left span of the viaduct, parapet in front of the wheels, black front (no red buffer beam).
Scene 5 train (owner, 2026-12-16): the Black 5 and coaches came out blurry when drawn small in the scene (both of ChatGPT's results were blurry messes). Decision: the owner will draw the train big on a flat green background, and Claude will cut it out, shrink it and place it on the viaduct behind the parapet. The owner does it LAST: first Add 2 unicorn, Add 3 coos, Add 4 haggis from the plain gold picture, then the train.
Scene 5 Add 2 (owner, 2026-12-16): the unicorn picture is approved ("perfect"): reference/badges/golden-ticket-5-add2.png, small white unicorn behind the wall right of the cottage. Next: Add 3 coos, Add 4 haggis, then the train placed by Claude.
Scene 5 Add 3 try 1 (owner, 2026-12-16; reference/badges/golden-ticket-5-add3.png): the coo on the far left is great; the other two are in the wrong place (one in a tree). Fix: keep that coo, put the other two on the open grass low on the left, in front of the trees.
Scene 5 Add 3 try 2 (owner, 2026-12-16; reference/badges/golden-ticket-5-add3b.png): two coos now on the open grass, well placed, but one has been lost (three wanted). Next: ask for one more on the grass between them.
Scene 5 Add 3 try 3 (owner, 2026-12-16; reference/badges/golden-ticket-5-add3c.png): calf added in front of the right-hand cow; the owner says it got that wrong (reason being asked).
Scene 5 coos (owner, 2026-12-16): the calf could not be done, so the scene keeps just TWO Highland coos on the grass (reference/badges/golden-ticket-5-add3b.png is the approved picture). Next: Add 4 haggis from that picture, then the train placed by Claude.
Scene 5 Add 4 try 1 (owner, 2026-12-16; reference/badges/golden-ticket-5-add4.png): haggis by the barrel was sad and too obvious; it should be HIDDEN. New plan: hidden in the big heather bush bottom-left, only face and cap showing, happy and curious. That try also grew a small extra animal by the coos, so the next one starts from the two-coo picture (add3b).
Scene 5 method (owner, 2026-12-16): ChatGPT loses picture quality with each edit, so scene 5 is built by Claude from the ORIGINAL plain gold picture (scene 4): small patches are cut from the approved edits (unicorn from add2, two coos from add3b, haggis and train from their own pictures) and pasted onto the original with soft edges. Needs the plain gold picture saved as reference/badges/golden-ticket-4.png (the owner is to send it again).
Scene 5 Add 4 try 2 (owner, 2026-12-16; reference/badges/golden-ticket-5-add4b.png): the haggis hidden in the bottom-left heather, with a tam o shanter cap, is liked. The heather around it lost quality, so only a small patch around the haggis (about x 90-200, y 790-880 of 1672x941) will be pasted onto the original gold picture.
Golden Ticket scenes (owner, 2026-12-16): scenes 1 (empty stands), 2 (bronze), 3 (silver) and 4 (gold, no train) received and saved as reference/badges/golden-ticket-1..4.png; web copies made, clock patched from scene 1 (silver 12 restored, checked). Scene 5 is built by scripts/build-golden-scene-5.mjs from scene 4 plus soft-edged patches (unicorn from add2, two coos from add3b, haggis from add4b) into reference/badges/golden-scene-5-build.png, WITHOUT the train. Still needed: the big train picture on flat green, then the final golden-ticket-5.png. The placeholder stays until scene 5 exists.
Scene 5 train (owner, 2026-12-16): scene 5 build checked and approved by the owner. Next the owner draws the Black 5 on its own, big, on flat green, in a new chat (prompt in reference/badge-prompts.md); coaches are done separately afterwards.
Scene 5 coaches (owner, 2026-12-16): drawn as a separate picture, four BR Mark 1 coaches in a line on flat green (prompt saved), placed behind the Black 5 by Claude.
Scene 5 train pictures (owner, 2026-12-16): Black 5 with tender and four BR Mark 1 coaches received on flat green, saved as reference/badges/golden-train-loco.png and golden-train-coaches.png. Claude keys out the green (including gaps between spokes), fills the green cab window, joins coaches behind the tender and places the train on the left viaduct span of scene 5.
Scene 5 finished (2026-12-16): scripts/build-golden-train.mjs keys the green out of the Black 5 and coaches, scales the coaches to the engine, shrinks the train to about 470 px on the left of the viaduct and puts the parapet wall in front of the wheels, writing reference/badges/golden-ticket-5.png. All five scenes now exist, so the Golden Ticket loses its placeholder flag. Dev website not yet updated; owner to check the picture first.
Scene 5 train angle (owner, 2026-12-16): the train was at slightly the wrong angle; the viaduct deck rises about 1 degree to the right, so the train is now tilted 1 degree to match (build-golden-train.mjs argument 5) and the parapet is restored along the slope.
Scene 5 train (owner, 2026-12-16): too big and on the wrong side of the parapet. Now about 340 px long (was 470), sunk so the parapet wall hides the wheels and underframe, tilted 1 degree. Command: node scripts/build-golden-train.mjs 520 241 340 1.0 234.
Clock hands (owner, 2026-12-16): the live hands should be drawn in the scene style, not plain lines. Owner will get an hour hand, a minute hand and a centre cap from ChatGPT on flat green (prompt saved; reference crop reference/badges/for-chatgpt/clock-reference.png). Claude keys out the green, and the website rotates the pictures to the real time. Replaces the plain SVG hands in web/site/profile.ts once the pictures arrive.
Clock hands (2026-12-16): the owner supplied the hands on flat green (reference/badges/clock-hands.png). scripts/make-clock-hands.mjs cuts them into web/site/badges/clock-hour.png, clock-minute.png and clock-cap.png (pivot at centre of each). web/site/profile.ts draws them as rotated images over the blank clock and turns them each minute; the minute hand reaches 0.8 of the clock radius. Checked on scene 1 at 10:10: they sit well. Not yet on the dev website.
Profile ticket size (owner, 2026-12-16, 1920x1080 screen): tickets were small. Milestone and Golden tickets now 340 px (was 210), place tickets 210 (was 170), pop-up tickets 420, page width 1240 (was 1040).
Ticket pop-up (owner, 2026-12-16): the opened ticket is now centred and bigger: pop-up 600 px wide, ticket 520 px, title and text centred (profile.css, profile.ts).
Ticket sizes (owner, 2026-12-16): Golden Ticket 480 px on the page (others 340), place and special tickets 260 px (was 210).
Ticket pop-up (owner, 2026-12-16): much bigger and no scrolling: the pop-up gets a "wide" class (up to 1100 px) and the ticket is sized from the window height so it fits; replaces the earlier :has() rule, which the browser did not apply.
Ticket groups order (owner, 2026-12-16): Special badges, Scotland, England, London, Wales, Northern Ireland, Ireland, Europe. London kept (4 tickets) and placed after England; Europe is new and empty for now (shows No tickets here yet).
Ticket groups (owner, 2026-12-16): London is part of England, so there is no London group; its four tickets are in England. Order: Special badges, Scotland, England, Wales, Northern Ireland, Ireland, Europe.
Open ticket (owner, 2026-12-16): the pop-up is almost as wide as the three milestone cards (up to 1260 px; ticket sized from window height minus 250 px); Golden Ticket scene pictures now made 1300 px wide (were 800) so the big view stays sharp.
Phone pop-up (owner, 2026-12-16): the ticket pop-up ran off the right edge on a phone (padding was added to the width) and was too big. Fixed: border-box sizing, and on screens under 700 px the pop-up is 40 px narrower than the screen, the ticket 88 percent of it, and the text smaller.
Golden Ticket brightness (owner, 2026-12-16): the gold scenes (4 and 5) were about 2 percent lighter than scenes 1 to 3, which showed as a lighter strip where scenes meet. scripts/make-badge-pictures.mjs now matches each scene to scene 1 over areas that are the same in every scene (sky and platform); all five now average within about 1 level (173-181).
Golden Ticket scenes (owner, 2026-12-16): only the medal should change from the base. scripts/build-golden-scenes.mjs now builds scenes 2, 3 and 4 from scene 1 by pasting only the medal shapes (found by their difference from the empty cushions) cut from the ChatGPT originals, which are kept in reference/badges/original/. Scene 5 is rebuilt from the cleaned scene 4 plus the unicorn, coos, haggis patches (colour-matched to the base) and the train. Brightness gain is now 1.000 for all five. Order: build-golden-scenes.mjs, build-golden-scene-5.mjs, build-golden-train.mjs, make-badge-pictures.mjs.
Golden Ticket example (owner, 2026-12-16): until real tracking exists (step 6) the Golden Ticket shows a RANDOM level (none, bronze, silver or gold) for each of the three medals on every reload, so every combination can be seen. ?golden=none|bronze|silver|gold|mixed still picks one on purpose; ?golden=real shows the real zero counts. Remove the random default when tracking is added.
Unicorn (owner, 2026-12-16): the ticket punched-out notch hid the unicorn at the right edge of scene 5, so it is now cut out of the unicorn picture by colour (holes filled) and set behind the low stone wall to the LEFT of the cottage (scripts/build-golden-scene-5.mjs).
Ticket outline (owner, 2026-12-16): smoother edge. The ticket outline now has softly rounded corners at the four corners and where each notch meets the edge (curves of radius about 6 and 5), with rounded stroke joins (TICKET in web/site/profile.ts).
Ticket edge (owner, 2026-12-16): less jagged. Rounded corners were not what was wanted; the stair-steps along the curved notches are now softened: the picture is cut with a mask (not a clip) and the outline is drawn twice (faint wider line under a solid one). Checked by rendering in Edge at 125 percent scaling.
Ticket edge (owner, 2026-12-16): the faint second line looked like a double edge, so it is removed; the outline is one solid 3-unit line, and the picture keeps the softer mask.
Unicorn (owner, 2026-12-16): it looks hidden behind a bush, being small and white against foliage. Blowing up the small drawing only blurs it, so the owner will draw a big unicorn (head, neck and upper body) on flat green, and Claude will cut it out and set it behind the wall left of the cottage.
Unicorn try 1 (owner, 2026-12-16; reference/badges/unicorn-try1.png): the big unicorn was girly and not realistic (pink nose, eyelashes, cartoon face). New prompt asks for a realistic heraldic Scottish unicorn: white horse head, grey-white muzzle, natural eye, heavy mane, small beard, golden spiralled horn.
Unicorn try 2 (owner, 2026-12-16; reference/badges/unicorn-try2.png): the realistic one is too real (photographic). Aim: between try 1 (girly cartoon) and try 2 (photo): storybook style matching the station picture, horse proportions, simplified shapes, outlines, flat soft colour.
Unicorn try 3 (owner, 2026-12-16; reference/badges/unicorn-try3.png): the storybook style is about right, but the beard must go (no beard on the unicorn). Asked ChatGPT to remove only the beard.
Unicorn (owner, 2026-12-16): final unicorn picture saved as reference/badges/unicorn.png (storybook style, no beard; tries 1-3 kept). build-golden-scene-5.mjs cuts it out of the flat green, makes it 84 px tall, sets it behind the stone wall left of the cottage (centre x 1360, bottom y 474) and puts the wall back in front. Dev site updated.
Unicorn size (owner, 2026-12-16): 84 px was far too big; now 54 px tall (centre x 1360, bottom y 472).
Unicorn (owner, 2026-12-16): the owner asked whether ChatGPT can add the unicorn to the scene so it matches the painted style. Prompt saved. If ChatGPT does it well, Claude cuts only the unicorn patch from that picture and pastes it onto the base (as for the coos), instead of the green cut-out.
Unicorn (owner, 2026-12-16): owner wants a from-scratch prompt (text only, no unicorn picture attached). Saved in reference/badge-prompts.md.

## Step 3, line drawing and reshaping (owner decisions, 2026-12-16)
- Draw a new line: click points along the route (straight pieces between points), double-click or Enter to finish, Esc to cancel.
- Reshape a selected line: drag its points; click on the line to add a point; select a point and Delete (or right-click) to remove it; Split the line at a chosen point into two lines.
- Snapping: new and dragged points snap to nearby line ends and points of existing lines so joins are exact; hold Alt to turn snapping off.
- All of these are recorded as change notes in edits.json, with undo and redo, like the first slice. Publishing edits to the website stays a separate later button.
Firestore rules (owner, 2026-12-16): the owner published firestore.rules in the Firebase console (opening switches and the Miles/Kilometres units now allowed). Checks on the dev site still to be confirmed: units stay after reload, an opening switch stays, sign out and in works. The rules tests (npm run test:rules) could not run: the Firebase CLI is not installed on this PC.
Profile units (owner, 2026-12-16): the Miles/Kilometres buttons on the profile page now save to the account (saveUnits), the same field the settings page uses; before, they only changed the view. Error shown under the totals if saving fails.
First trip abroad (owner, 2026-12-16): until the first trip abroad is earned, the blank flag on the picture shows a ring of twelve gold stars on blue (chosen from four ideas). make-badge-pictures.mjs draws it onto the picture; the website draws the real flag of the country reached over it later, in step 6. reference/badges/abroad.png stays the original blank-flag picture.

## Country and capital tickets (owner decisions, 2026-12-16)
- Every country with rail lines on the map gets a "country visited" ticket, earned when you visit any station in it: Scotland, England, Wales, Northern Ireland, Ireland, Isle of Man, France, Belgium, Netherlands, Luxembourg, Germany, Switzerland, Austria, Liechtenstein, Denmark, Norway, Sweden, Italy, Spain, Czechia, Poland, Slovenia, Croatia (23; Andorra has no railway and the Channel Islands none in the data).
- Capital tickets for every capital that is on the map: Douglas, Paris, Brussels, Amsterdam, Luxembourg City, Berlin, Bern, Vaduz, Copenhagen, Oslo, Prague and Ljubljana. London, Edinburgh, Cardiff, Belfast and Dublin already have tickets. Rome, Madrid, Vienna, Stockholm, Warsaw and Zagreb are off the map, so they wait until the map reaches them.
- The picture for each country sums up the whole country (cartoon style, like the other tickets), and the flag is ALWAYS in the same place and the same size in every country picture.
- Where they sit on the profile page: each UK nation's and Ireland's country ticket comes first in its own group; every other country, each followed by its capital, is in the Europe group (the Isle of Man is there for now).
- All 35 new tickets use the shared placeholder picture until the owner's pictures arrive.
- Plan for the flag: so ChatGPT does not have to draw flags (it gets them wrong), the pictures leave a blank flag on a pole in a fixed spot and the real flag is drawn in by us, the same way as the First trip abroad ticket. Position and size still to be confirmed with the owner.
Swiss narrow gauge (owner, 2026-12-16): owner asked for all Swiss narrow gauge railways to be added. Running as a background fork; the real website only gets it when the owner publishes from the PC app (ask first).
Capitals group (owner, 2026-12-16): capitals have their own group, Capitals, after Ireland and before Europe: Edinburgh, Cardiff, Belfast, Dublin (moved from their nations) plus the 12 new ones. The four London tickets stay in England. Europe now holds the countries only.
Capitals group (owner, 2026-12-16, replaces the note above): Edinburgh, Cardiff, Belfast and Dublin show in BOTH their nation group and Capitals (field "also" in badges.json); the other capitals are only in Capitals. Counted once for the progress totals.
Total badge progress bar (owner, 2026-12-16): an "All badges" bar under the Places and special badges heading shows tickets earned of all tickets, each counted once (a capital shown in two groups counts once), with a percentage.
London ticket (owner, 2026-12-16): a "London" ticket sums up the whole capital, shown in England (first) and in Capitals. It is earned when all four other London tickets are earned (field "requires" in badges.json, isEarned in src/profile/badges.ts). Counts once in the All badges bar. Placeholder picture until the owner makes it.
Order (owner, 2026-12-16): tickets are in alphabetical order within every group (placesIn sorts by name).
Narrow gauge tickets (owner, 2026-12-16): a Narrow gauge group after Europe with one ticket for each narrow gauge railway: the two main Welsh ones (Ffestiniog Railway, Welsh Highland Railway; also shown in Wales) and nine Swiss ones (Rhaetian Railway, Matterhorn Gotthard Bahn, Zentralbahn, Montreux Oberland Bernois, Appenzeller Bahnen, transN, Travys, Transports Publics du Chablais, Transports publics fribourgeois). Earned by travelling on any part of that railway. The Swiss list is to be checked against what the map import finds. Placeholder pictures. Group choice and rule were my recommended defaults because the owner cleared the question; owner may change them.
Country pictures layout (owner, 2026-12-16, from a mock-up): the country flag sits at the TOP CENTRE of every country picture, same place and size each time, with a surround either side of it; the rest of the picture is custom (sums up the whole country). The flag and surround are drawn by us, not ChatGPT, so ChatGPT leaves the top-centre empty. The style of the surround is being chosen from three previews (navy banner, wooden board, gold frame between poles). The owner called the placeholder picture "very bad".
Flag surround (owner, 2026-12-16): gold frame between two wooden poles with gold knobs (option 3), at the top centre of every country picture.
Country pictures (owner, 2026-12-16): built. Each country ticket has a "flag" field (code from the flag-icons package, now a dev dependency). make-badge-pictures.mjs draws the real flag (150 x 112 at the top centre of the 800 px picture) in the chosen gold frame between two poles over the owner picture reference/badges/country-<id>.png, or over the shared placeholder until it exists; ChatGPT leaves the top centre empty (prompt in reference/badge-prompts.md). The Isle of Man is in the Europe group for now.
Flag surround (owner, 2026-12-16, replaces the gold frame choice): the owner wants a nicer, curved piece either side of the flag, drawn by ChatGPT, not too big (plenty of room for the rest of the picture), and the flag TOUCHING THE TOP EDGE. It is made once as reference/badges/flag-surround.png (prompt in reference/badge-prompts.md: navy and gold curved wings either side of a flat magenta 4:3 hole on flat green). make-badge-pictures.mjs keys the green, fits each real flag into the hole (100 px wide on an 800 px picture, top of the flag at the top edge, centred) and draws the surround over it. The gold frame between poles stays only as a stand-in until that file exists.
Flag surround (owner, 2026-12-16): the first prompt was "too over the top". The curved piece each side must MEET THE BOTTOM CORNERS of the flag and go NO LOWER than the flag bottom: it fills the space between the top edge and the flag bottom corners, a gentle concave curve, navy with gold trim, holder about twice the flag width and exactly as tall. Prompt in reference/badge-prompts.md replaced.
Flag surround (owner, 2026-12-16): ChatGPT first try had the right layout (curves meet the flag bottom corners, nothing lower, saved as reference/badges/flag-surround-try1.png) but the owner said it is "very plain, it should be much nicer for countries". New richer prompt (navy velvet folds, gold rope trim, stars, rosettes, same layout) saved in reference/badge-prompts.md.
Flag surround second try (owner, 2026-12-16): the velvet and gold look is liked ("nice") but "the scale is off" (the magenta rectangle was tall, about 0.88:1, not 4:3) and the top must be FLAT like the owner mock-up (the pieces were rounded and bulged outwards). New prompt: landscape 4:3 rectangle, each piece flat along the top edge, straight inner edge, concave outer curve ending in a point at the flag bottom corner, holder only about 1.6 times the flag width. The script will also squash a taller-than-4:3 hole to 4:3 as a safety net (to do).
Golden Ticket extras (owner, 2026-12-16): the extras now appear by TICKET level (the lowest medal) and stay: Highland coos at bronze, unicorn at silver, haggis and Black 5 train at gold. Scene 5 is no longer a scene picture: there are four scenes (1 empty, 2 bronze, 3 silver, 4 gold) and four small see-through extra pictures (golden-extra-coos/unicorn/haggis/train.webp) cut out by scripts/make-golden-extras.mjs from the build stages and drawn over the scenery by web/site/golden.ts (positions in src/profile/golden-extras.json). Build order: build-golden-scenes, build-golden-scene-5, build-golden-train (520 241 340 1.0 234), make-golden-extras, make-badge-pictures.
Golden Ticket extras order changed (owner, 2026-12-16): "Actually coos at silver". Now the unicorn appears at bronze, the Highland coos at silver, the haggis and train at gold (I swapped the coos and unicorn; each stays once it has appeared).
Golden Ticket extras (owner, 2026-12-16, final): the unicorn stays at silver, so silver brings in BOTH the Highland coos and the unicorn; bronze has no extra; the haggis and the train arrive at gold. Each stays once it has appeared.
Flag surround third try (owner, 2026-12-16): the outer edge of each piece must CURVE TWICE (an S-shaped ogee: level at the top outer end, steep in the middle, level again into the flag bottom corner), as in the owner mock-up; the owner sent a pink S-line to show it. The velvet, gold rope, rosettes and flat top are liked. Prompt updated in reference/badge-prompts.md.
Flag surround style (owner, 2026-12-16): the glossy, realistic velvet and gold picture "does not fit in with the rest of the pictures". The holder must be in the same flat, bright cartoon style as the rest of the set (clean dark outlines, simple cel shading, chunky cartoon rope, flat stars and rosette, few big details so it reads when shrunk). Prompt updated; keeps the S-curve and flat top.
Flag holder accepted (owner, 2026-12-16): the cartoon holder from ChatGPT is saved as reference/badges/flag-surround.png and now draws on all 23 country tickets (193 x 76 px on an 800 px picture, flag 100 x 75, the holder squashed to make the flag 4:3). The first try is kept as flag-surround-try1.png. Country scene prompts for Switzerland and Germany written (more countryside than city, with typical buildings, top-centre 30 x 25 percent left empty).
Country pictures received (owner, 2026-12-16): Switzerland (reference/badges/country-switzerland.png: Matterhorn, red metre-gauge panoramic train on a stone viaduct, chalet, church, Chillon-style castle, cows, flowers) and Germany (country-germany.png: Neuschwanstein-style castle, half-timbered village with onion-dome church, ICE, Rhine, Rhine castle, vineyards, hay bale). Both have plenty of empty sky at the top centre; the flag holder is drawn on them by make-badge-pictures.mjs and their placeholder flag is removed. 2 of 23 country pictures done.
Country prompts (owner, 2026-12-16): the owner liked the Switzerland and Germany pictures and asked for prompts for Scotland, England, Wales, Northern Ireland and Ireland; written in reference/badge-prompts.md in the same style (countryside with typical buildings, one local train, top-centre sky left empty).
Countries group (owner, 2026-12-16): the Europe group is now called Countries and holds all 23 countries including Scotland, England, Wales, Northern Ireland and Ireland (those five also stay in their own groups, via "also"). In each nation group (Scotland, England, Wales, Northern Ireland, Ireland) the country flag ticket is the FIRST ticket, then the rest alphabetically. Capitals and Narrow gauge unchanged.
Country picture trains (owner, 2026-12-16): trains must be accurate for each country; Wales is a Class 150 Sprinter in Transport for Wales colours (replaces the narrow-gauge steam train). Others: Scotland Class 156 in ScotRail navy, England Class 800 intercity, Northern Ireland NIR Class 3000, Ireland Irish Rail 22000 Class. Switzerland (Rhaetian-style red panoramic) and Germany (ICE) were accepted as drawn. Prompts rewritten in reference/badge-prompts.md.
Country pictures received (owner, 2026-12-16): Scotland, England, Wales (Class 150), Northern Ireland and Ireland saved as reference/badges/country-<name>.png, all with clear sky at the top centre; the flag holder is drawn on them. 7 of 23 country pictures done (Switzerland, Germany, Scotland, England, Wales, Northern Ireland, Ireland).
Swiss narrow gauge tickets (owner, 2026-12-16): the owner wants BOTH companies and lines: one ticket per named LINE or route (Arosa line and Bernina line added now) AND the company tickets kept (the nine already added). The full list of lines is to come from the map import fork (it was asked to list every named Swiss narrow-gauge line it found); then Albula, Vereina, Davos, Zermatt, Golden Pass, Brunig, Gornergrat, Jungfrau, Wengernalp, Appenzell and others get tickets if the map has them. Welsh ones (Ffestiniog and Welsh Highland) are already lines.
Swiss narrow gauge (owner, 2026-12-16, replaces the previous note): drop the company tickets, just the LINES. The nine company tickets are removed; Arosa line and Bernina line stay, more lines to come from the map import fork. Prompts for the Arosa line (Langwies Viaduct) and Bernina line (Brusio Spiral Viaduct, Piz Palu) written in reference/badge-prompts.md.
Arosa line and Bernina line pictures received (owner, 2026-12-16): reference/badges/arosa-line.png (Langwies Viaduct, red Capricorn-style train, cow, chalet) and bernina-line.png (Brusio Spiral Viaduct, Bernina Express style train, church, Piz Palu); both tickets now show them. Everything committed and pushed (owner: "commit everything"), including the Swiss importer changes still in progress.

Swiss narrow gauge import (2026-12-17, importer change in commit 1a89315): in the Swiss passenger area, narrow-gauge lines marked for tourism (Gornergrat, Jungfrau, Wengernalp, Pilatus, Brienz Rothorn, Schynige Platte, Murren and the like) are ordinary thin narrow-gauge lines, not heritage; open narrow-gauge heritage railways (Furka steam, Blonay-Chamby, the Rhine valley museum line) and their stations are kept. Funiculars, trams, sidings, freight and standard-gauge heritage lines stay out. Switzerland-only results: national track 5,352 km to 5,413 km, plus 35 km of heritage; stations 1,743 to 1,777, plus 14 heritage. The full re-import did not finish (the German and Italian downloads were too slow); the map data changes when the PC app's map update is run and published, and the owner is asked before the real website gets it. Left out on purpose: funiculars (about 460 ways), the short street-tram sections of a few narrow-gauge railways, and standard-gauge heritage railways.
Narrow gauge tickets (owner, 2026-12-17): one ticket per named Swiss narrow-gauge LINE found in the data, 35 added (Albula, Davos, Vereina, Surselva, Glacier Express, Zermatt, Furka steam, Gornergrat, Brunig, Engelberg, GoldenPass, Lenk, Rochers-de-Naye, Blonay-Chamby, four Aigle/Bex lines, Mont-Blanc Express, Martigny-Le Chable, three Appenzell lines, Berner Oberland, Wengernalp, Jungfrau, Schynige Platte, Lauterbrunnen-Murren, Brienz Rothorn, Pilatus, Monte Generoso, Gruyere, Yverdon-Sainte-Croix, Centovalli, Lugano-Ponte Tresa) plus Arosa and Bernina, and the two Welsh lines. All on the placeholder picture until the owner makes them.

Operators used ticket redesign (owner, 2026-12-17; the MILESTONE ticket, not the totals-box pictures, which stay): bronze = CrossCountry Class 220, silver = TransPennine Express Class 802, gold = ScotRail HST; nothing (empty station) when no operators have been used. Setting: an Edinburgh Waverley inspired station. Built like the Golden Ticket: whole-scene pictures with identical scenery, the new train cut out of each by comparing pictures and stacked, so each level adds one train (bronze shows 1 train, silver 2, gold 3; this is how "one train for each level" is read, to be confirmed). A platform sign shows the number of operators used and a digital clock shows the real time, both drawn by the app using digits drawn by ChatGPT (digit sheet 0-9 and a colon on flat green). Prompts written 2026-12-17 in reference/badge-prompts.md; nothing built until the pictures arrive.

Operators ticket order confirmed (owner, 2026-12-17): bronze = 1 train (TransPennine Express Class 802), silver = 2 trains (adds CrossCountry Class 220), gold = 3 trains (adds ScotRail HST); the 220 and 802 are swapped from the first list. Stacking confirmed.

Operators ticket layout (owner, 2026-12-17, replaces the earlier train order): one picture, camera directly side-on and level, three tracks one behind another, trains level with each other, facing right. Nearest and furthest LEFT = ScotRail HST, behind it and a little right = CrossCountry Class 220, furthest away and furthest RIGHT = TransPennine Class 802; only the noses of the two behind show past the nearer trains. The levels appear in the swapped order so that each train is complete when it appears: bronze = HST (1 train), silver = adds the 220 (2 trains), gold = adds the 802 (3 trains). Empty station at 0 operators. Layout mockup: scratchpad mock-operators-3.png.

Android app, first build (owner approved 2026-12-17, ahead of its place in the step list because the owner will be away from the PC): a real installable app file (APK) made with Capacitor that opens the website inside it (not Google Play). Two apps from one project (flavours): "Rail Map" (opens the real site, for the owner and friends) and "Rail Map Dev" (its own name and orange icon, installs next to the real one, opens the dev/test copy of the site and lets in only the owner: sign-in with the owner account and authenticator code before any page shows; this is a courtesy lock, the database rules are the real protection). Offline: a service worker, switched on only inside the app, saves the pages, the map, the land, fonts and badge pictures on the phone and keeps the last published map when there is no signal. The profile page's own data (badges, totals) needs a signal for now; saving changes offline and syncing later comes with tracking (step 6). Location only while the app is open. The owner has WiFi most of the time. Signing key and the build tools are never in the repository: key in %APPDATA%\Rail Map\android-signing, JDK 21 and Android SDK in %USERPROFILE%\android-tools. Build with `npm run android:build` (apps go to release/android). Friends get the signed real app; the dev app file is never shared.
Android app names (owner, 2026-12-17): "SHS Rail Map" (real app) and "SHS Rail Map - Dev" (owner-only dev app). The icon is baked into the app file, so changing the icon, name or permissions needs one new app file; website changes never do. Icons: the owner makes one picture with ChatGPT (prompt in reference/badge-prompts.md); the dev icon is made from it by script (orange tint and DEV band).
Android app icon (owner, 2026-12-17): chosen picture saved as reference/badges/app-icon.png (British countryside, blue train on a curved track, red map pin, Highland coo). The dev app's icon is the same picture with a DEV banner (ChatGPT edit, reference/badges/app-icon-dev.png once received).
Sign-in methods on the settings page (owner request, 2026-12-17): "How you sign in" shows the account's sign-in methods and email. An account that joined with Google can add an email and password to the SAME account (Google confirms it is them first), so the owner status and every record stay. With a password it can change the password, change the email (a link is sent to the new address, the email changes when it is opened), and stop using Google sign-in; removing Google asks for the password first, which proves it works so nobody is locked out. Each change asks for a fresh sign-in and the authenticator code. Google sign-in stays on the site for other people. Built in web/site/account/sign-in-methods.ts; to be tried by the owner on the dev site (cannot be tried without the owner's own sign-in).

### Android download page (confirmed 2026-12-17)
- The real site has a page at `/mobile` with the download for the regular app (`rail-map.apk`, copied from `release/android/` by the web build when it exists) and short install steps, plus a "Back to the map" button. Nothing links to it yet: reached only by typing the address. The dev app is never offered there. The app file must be rebuilt (`npm run android:build`) before a deploy for the download to be the latest one.

### Logos, Google removed, unpublish (owner, 2026-12-17)
- The owner confirmed the email-and-password switch worked. Google sign-in is removed from the site (sign-in, invite and admin pages, the pop-up code and its security-header allowances). The settings page still has "Stop using Google sign-in" for an account that still has Google linked. The owner should also switch the Google provider off in the Firebase console (theirs to do).
- Logos: the PC app uses the dev picture (window and installer icon, `assets/icons/dev-512.png`). The website logo change was tried and put back to the original small favicon and plain header (owner, 2026-12-17: it did not work); new simpler website logos from ChatGPT are still wanted later.
- Station dots in the key are 15 px, both kinds the same size (website and PC app); in dark mode the key's station dot is filled with the line colour.
- No unpublish action (owner decided to leave the real website as it is, 2026-12-17).
- Android updates: page and map changes arrive by themselves; a new app file is needed only for icon, name, permission or address changes. An in-app "update available" message is not needed now (the owner asked; answer given).

Operators ticket layout, latest (owner, 2026-12-17, replaces the three-track layout above): the three trains are at the SAME HEIGHT (same ground line), side-on, facing right, overlapping, with each front a bit further right than the one in front of it. Nearest/leftmost = ScotRail HST, then CrossCountry 220, furthest right = TransPennine 802; only the noses of the two behind show. Levels unchanged (bronze HST, silver adds 220, gold adds 802). Method: each train is drawn ALONE by ChatGPT, side-on, on flat bright green, then cut out by script and placed on the approved empty station picture (operators-ticket-0.png), so the position, height and overlap are mine to control. The earlier three-trains-in-one-picture tries are abandoned.
Operators ticket method, corrected (owner, 2026-12-17): the single-train-pictures idea is dropped; ChatGPT must do the whole picture as one (all three trains, same height, staggered fronts). The lower levels are then made by removing trains from that picture in the same chat (gold = all three, silver = without the 802, bronze = HST only), and the empty station already exists.
Operators ticket picture, refinements (owner, 2026-12-17): the near-final ChatGPT try had the right station and layout but trains shared one pair of rails and the textures were grainy. Now: THREE separate tracks packed tightly together, each train on its own rails, wheel lines looking level (tiny step up per track), clean flat colours with no grain or grime, and Scottish countryside (hills, mountains, loch, pines) through the arched windows. Reference photos for ChatGPT are in reference/badges/for-chatgpt/operators-trains/ (hst-scotrail-coaches-1..3.jpg, class-220.png, class-802.png).
Operators ticket picture (owner, 2026-12-17): trains must be BIG and close, the nearest running right up to the near platform edge (lower half of the picture), not squished into a thin band far from it; tracks a small step apart behind it.
Operators ticket picture (owner, 2026-12-17): back to ONE track with all three trains at the same height (stepped tracks drifted); solid wall with glazed arched windows showing Scottish countryside; the nearest train stops beside the platform (below the platform edge), never on it; clean flat textures; keep the liveries apart.
Operators ticket gold picture ACCEPTED (owner, 2026-12-17): reference/badges/operators-ticket-gold.png (all three trains on one track at the same height, glazed arched windows with Scottish hills, empty OPERATORS panel and clock box). It replaces the earlier empty-station picture operators-ticket-0.png as the base: the other levels are edits of this picture in the same chat (silver = remove the 802, bronze = remove the 802 and the 220, empty = remove all three), then the trains are cut out by comparing pictures.
Operators ticket gold picture NOT final after all (owner, 2026-12-17): in operators-ticket-gold.png the 220 and 802 sit on higher rails than the HST (the picture shows several pairs of rails), and the sign and clock hang from the roof; ChatGPT ignored the fix edit. New whole prompt: exactly ONE track (two rails in the whole picture) with every wheel of all three trains on it, and the OPERATORS sign and the clock box mounted flat on the sandstone wall (a blank stone pier in the centre), not hanging from the roof. operators-ticket-gold.png is kept only as a reference.
Operators ticket picture (owner, 2026-12-17): the 220 must have NO large X or line pattern on its maroon end (plain maroon, yellow-orange front, hot-pink doors).
Operators ticket picture, new layout (owner, 2026-12-17, after the near-platform try went backwards): the platform is BEHIND the trains with its surface at the bottom of the train doors (76% down); in front of the trains is one track drawn side-on as ONE horizontal rail line (87% down), all wheels on it, all three trains the same height (roofs 46%, wheels 87%); no near platform. Noses at 63%, 82% and 98% of the width (HST, 220, 802). Sign and clock flat on a blank wall panel in the centre. Prompt is fully dimensioned. If ChatGPT still cannot hold one height, the trains get aligned by script instead (tell the owner first).
Operators ticket picture, final approach (owner, 2026-12-17: "a prompt that works with EVERYTHING I have asked for and corrected"): the NEAR platform wall hides the wheels, bogies and rails (its top edge is at the bottom of the train doors, platform surface not seen from above, yellow line on the coping), so no rails or wheels are drawn at all; this removes the shared-rails and different-heights problems. Three trains overlapping, same floor line, noses staggered; sign and clock flat on a blank central wall panel; glazed arched windows with Scottish countryside; plain maroon 220 (no X); clean flat textures; three uploads only (hst-scotrail.jpg = the three HST photos stacked, class-220.png, class-802.png in reference/badges/for-chatgpt/operators-trains/).
Operators ticket picture (owner, 2026-12-17, after the near-platform-wall try): the top half (roof, wall, glazed windows with Scottish hills, sign and clock flat on the wall) was GOOD and is kept word for word. Bottom corrected: a paved PLATFORM seen from slightly above (not a wall), its far edge with the yellow line at the bottom of the train doors, hiding wheels and rails; all three trains cut off at that one line (no floating 802) with the roofs on one line too.
Operators ticket gold picture, near-final (owner, 2026-12-17): reference/badges/operators-ticket-gold-try5.png has the right station (glazed windows with Scottish hills, sign and clock flat on the wall), a paved platform seen from slightly above hiding the wheels, and the three trains at one floor line. Only the HST's skyline pattern is wrong: real livery = solid navy front and lower side, pale silver-grey upper panel behind the cab door with a ragged torn navy skyline of spires and towers rising from below, thickest by the cab door and fading towards the rear; the power car has NO passenger windows, only a tall black ribbed vent grille. A fix prompt was given; if it fails, fix by script.
ScotRail HST livery reference (owner, 2026-12-17): a model picture of the real livery, saved as reference/train-photos/hst-scotrail-model.png and reference/badges/for-chatgpt/operators-trains/hst-model.png (the bottom power car faces right). Power car: dark navy cab end with yellow front; a big navy silhouette of Edinburgh Castle on its rock (Scott Monument and city towers) rising from the navy behind the cab door; then a pale silver-grey panel with a small light-blue fading skyline of Scottish landmarks (statue, spire, tower, Glasgow buildings) along its bottom; a large black louvred vent grille in the middle; behind it more pale panel with a black angled window and a door at the rear end; dark grey roof with black vents; black underframe and bogies; no text in our picture. The ChatGPT edit prompt made the picture worse, so the whole picture is generated again with this model as the HST reference (uploads: hst-model.png, class-220.png, class-802.png).
PC app icons (owner, 2026-12-17): the program/installer icon (taskbar for the installed app, desktop shortcut) is the dev picture (`assets/icons/dev-512.png`); the tiny icon in the window's title bar is the website's favicon (`assets/icons/site-256.png`, made from web/site/favicon.svg). Takes effect when the PC app is next started (installed copy: after a new installer).
Website logo v2 (owner approved, 2026-12-17): made by script from the real app icon (reference/badges/app-icon.png cropped to the train and pin, coo left out), `assets/icons/site-real-160.png`, and the dev one with an orange DEV band, `site-dev-160.png`. The web build copies the right one as `icon.png` (dev test site = dev logo, real site = real logo) for the tab icon and a 34 px logo before "SHS Rail Map" in the main header. Android icons unchanged. The PC app's title-bar icon (`site-256.png`) is the real logo. On the dev test site now; real site only gets it at the next real deploy (ask first).
Website tab icon put back (owner, 2026-12-17): the new logo is too small in the browser address/tab; the tab icon is the original `favicon.svg` again. The new logo stays only as the header logo before "SHS Rail Map".

### Country gaps and the map edge (owner, 2026-12-17)
- Thin dark slivers of sea showed between neighbouring countries, most along Italy's border. Cause: Italy, Spain, Andorra, Sweden, Czechia, Poland, Slovenia and Croatia are outlines from OpenStreetMap's search service (a different source from the boundary relations of the other countries), so their borders never matched the neighbours'. A line stroke over the join was tried and rejected (it bled one colour over its neighbour). Proper fix, in the data: those outlines are grown by 2 km (`grow` in `src/import/geo.ts`, `OVERLAP` in `scripts/make-land.ts`, also applied to the existing `assets/land/countries.geojson`) and are drawn first, so the neighbours cover the overlap: no gap and no bleeding. No extra map layer.
- PC app: you can now scroll 1.5 degrees past the edge of the map's data, and an orange dashed line marks the edge itself (`PAST` and `EDGE` in `src/desktop/renderer.ts`). The website's limits are unchanged.
- Italy and most neighbours are still read as main lines only (Switzerland all passenger lines); a minor line crossing into Italy can still stop at the border. Not changed.

### Editor changes (owner, 2026-12-17, after trying the editing tests: all worked)
- Hold **Ctrl** (not Alt) to turn snapping off while drawing or dragging a point.
- Lines being edited are coloured, each its own colour (a palette of twelve, chosen from the change that made the line, so a line you modify changes colour), so it is obvious what is being edited. A **Save** button in the edit bar (shows how many changes are unsaved) marks everything so far as saved and the lines go back to grey. Changes are still written to the edits file as they are made, so nothing is lost if the app closes; Save only changes the colouring. The saved mark is kept in the edits file (`saved`). Colours show only while editing is open. Built in `src/edit/log.ts` (`save`, `unsaved`, `fresh`) and `src/desktop/edit.ts`.

Operators ticket (owner, 2026-12-17): the trains no longer appear one by one as operators are used (bronze HST, silver 220, gold 802 is DROPPED). After many ChatGPT attempts at the stage pictures the owner chose to ditch it. What the ticket shows instead is still to be decided. The finished three-train picture (`reference/badges/operators-ticket-final.png`) and the empty station (`operators-ticket-empty.png`) are kept; the stage-building script `scripts/make-operators-ticket.mjs` stays but is not needed.
Operators ticket (owner, 2026-12-17): two pictures only. No operators used = the empty station (`operators-ticket-empty.png`); once any operator is used = the three-train picture (`operators-ticket-final.png`). The count of operators is drawn on the OPERATORS sign and a live clock on the black board.

Profile page (owner, 2026-12-17): the "Your totals" boxes (Stations, Track travelled, Operators used, with their pictures and the "Percentages of" choice) are DROPPED from the profile page. Milestone tickets, the Golden Ticket and the place badges stay. The Distance in miles/km choice stays (the milestones use it). The old totals and Operators pictures are still in `web/site/badges` and `src/profile/badges.ts` but nothing shows them.

- Milestone tickets, 2026-12-17 (confirmed by the owner): the three tickets draw their numbers from digit pictures in each ticket's own style, updating with the real counts. Stations: navy digits on the platform sign, tilted 1.3 degrees to follow the board. Distance: new picture (Chiltern Class 68 with four coaches, red tail lights, headlight on the roof off) with black milepost lettering, "1,000 MILES" or "KM" following the units choice. Operators: empty station at 0 operators, the three-train picture from the first operator; amber seven-segment count on the OPERATORS sign and a live clock (refreshed each minute) on the board below. Built by `scripts/make-ticket-art.mjs` (inputs in reference/badges) and drawn by `src/profile/ticket-art.ts`.
