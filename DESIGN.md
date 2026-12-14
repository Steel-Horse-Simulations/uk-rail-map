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
- The map extends east to take in Eurostar's destinations as far as Germany:
  Paris, Belgium, the Netherlands, Luxembourg, and Cologne to Dortmund. The
  website does not scroll further. These countries go into the computer app
  and the test website now, and reach the real site only when published.
- Zoomed out, wide screens see past that edge. On the website the map **fades
  away towards the right only**, gone by about Hamburg. The data carries on only
  a station or two past that (to about 11°E, taking in Hamburg, Oslo, Aarhus and
  Würzburg). The computer app has no fade and can be dragged and zoomed to
  everywhere there is data, so services can be added that run into the fade.
- Boxes at the east say where the lines go, like the ferry boxes. Zoomed out
  there is one list for each country; closer in they split, until at full zoom
  each line has its own box. A box with one destination reads "To Oslo", one with
  more lists them under "Trains to". "Where lines go" switches them off.
- The names are written by hand for now (`src/map/line-ends.ts`) and are to fill
  themselves in from the services once services are added (step 4).
- On the real website a country's boxes appear only when that country has been
  published. Everything beyond the French corner is **main lines and main
  stations only**, imported automatically with no upkeep.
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
- All former railways are imported. Disused lines whose track or route is still
  there show by default; removed lines are behind a toggle.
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
| Disused, track or route still there | Lighter grey | Yes |
| Removed | Faint thin grey | No |

- It stays grey after services are added.
- Under-construction style: `reference/screenshots/under-construction-style.png`.
- Separate on/off switches: heritage, metro, tram, disused, removed, under
  construction, closed stations, miniature (off by default).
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

### Station names

- Placed automatically; the owner can move any of them.
- Operator's colour if one operator calls, black if several, grey if unserved.

## 5. Operators, routes and services

### Operators

- Every operator can be added, with a main country, other countries served and a
  colour.
- Countries group the menus, filter the website and break down statistics.
- Each operator has a default service type, which a service can override.

### Routes and sections

- A **route** is built from smaller **sections**, e.g. East Coast Main Line =
  Edinburgh to Newcastle + Newcastle to York + and so on.
- A section is made by picking its two end stations; the app follows the track. Add
  a "via" point if it picks the wrong way.
- A section can be used in more than one route, and a fix applies everywhere.

### Services

- Every railway service is to be added, by hand. (The owner may add more detail.)
- A service is assigned to routes, then narrowed to sections within them.
- Each station is marked **passed**, **stop**, **pick-up only** or **set-down only**.
- Entered once for both directions, except where marked one-way or where a stop
  differs. Pick-up only flips to set-down only on the return (and the reverse),
  and can be changed.
- Every distinct stopping pattern is its own service. A tick box marks it rare;
  rare services are hidden behind a toggle that everyone can use.
- Shows in the operator's colour, with an optional own colour. Switching the
  own-colour toggle off shows the operator colour.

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
- Buses: major connections, chosen by the owner. Dotted line. Stops are placed by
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
- Usernames are unique and fixed; only the owner can change one.
- A short privacy note, and a way to delete an account.
- Deleting or removing an account erases its records at once. The username stays
  reserved until the owner releases it on the admin page.
- Two-step sign-in with an authenticator app (not text messages): required for
  the owner, optional for everyone else. The owner does not need Google sign-in.
- Until the first publish, the site shows a plain "Coming soon" page.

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
  circle. Passed through: dashed circle. Neither: empty circle. (Option A in
  `reference/previews/progress-view.html`.)
- Statistics: stations visited and passed through with percentages; distance and
  percentage of track per route; operators and services used; by country, and by
  year where dated.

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

## 11. Android app

- For the owner and invited friends, using the website login.
- View the map; update your own real-world and TSW tracking.
- Downloaded from the website, not Google Play. The app says when there is an update.
- Works without a signal and syncs later.
- Location: shows where you are and offers to tick a nearby station, only while the
  app is open.

## Editing lines and stations (step 3, approved)

Built after the website. Picture: `reference/previews/edit-mode.html`.

- An **Edit** button shows the tools. Changes save automatically, with undo, redo
  and a list of changes where any one can be found or put back.
- Lines: draw, delete, drag points, redraw a stretch, split, set kind and state.
  Drawing snaps to lines, stations and the real track from OpenStreetMap.
- Stations: add, remove, move (sticks to lines; a key places freely), rename, set
  kind, state and request stop, link or unlink two dots. Stations move with a
  reshaped line.
- Update keeps the owner's version and lists what OpenStreetMap changed.
- Operators follow after this.
