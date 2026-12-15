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
- Operators used: bronze 3, silver 5, gold 10.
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
