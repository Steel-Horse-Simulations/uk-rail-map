# Open items

Move an item to `DESIGN.md` once the owner confirms it.

## Build order (approved)

Building has not been given the go-ahead. Each step ends with a test checklist.

1. Computer app views the imported map
2. Website with that map, publishing from the computer app, invites and login
3. Editing stations and operators
4. Sections, routes and services, line ordering, zoom stages
5. Buses and ferries
6. Tracking, friends and statistics
7. Train Sim World view
8. Android app

## Needed later

- The exact French area: fix it as a set rectangle, since what shows when fully
  zoomed out varies with screen shape.

- The domain name itself (at website setup).
- Zoom switching points (tune on the working map).
- Any further detail about services from the owner.

## Build notes

- Any admin key is a server-side secret, never in the repository.
- Invite-only access has to be enforced by the database rules, not just the page.
- Following roads needs road data, though roads are not drawn.
- Merging parallel tracks is the main risk in the first version.
- Map pieces must fit Cloudflare Pages limits (25 MiB a file, 20,000 files).
- Android developer verification goes global in 2027. A free limited account covers
  20 devices (possibly 50, unconfirmed); a full one costs $25 and needs ID.
