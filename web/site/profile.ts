// Your profile: totals, milestone tickets and place badges. There is no tracking yet (step 6), so every
// figure is zero and every ticket is greyed; the page is laid out and ready for the figures.
import { doc, getDoc } from 'firebase/firestore/lite';
import { onAuthStateChanged } from 'firebase/auth';
import { getMember, type Member } from '../../src/accounts/data.ts';
import {
  asUnits, distanceText, KM_PER_MILE, milestoneLevel, MILESTONES, operatorsPicture, percentText, pictureOf, PLACEHOLDER, placesIn, SECTIONS, shownNumber,
  type Level, type Milestone, type Place, type Units,
} from '../../src/profile/badges.ts';
import { clockAngles, exampleCounts, GOLDEN, goldenLevels, goldenScenes, STANDS } from '../../src/profile/golden.ts';
import { assembleGolden } from './golden.ts';
import { el, show } from './account/dialog.ts';
import { auth, db, message } from './account/firebase.ts';
import { readMode, remembersMode, storeMode } from './memory.ts';

const main = document.getElementById('profile')!;
document.documentElement.dataset.mode = readMode();

/** What tracking will fill in. Until step 6 everything is zero. */
const COUNTS = { stationsVisited: 0, stationsPassed: 0, miles: 0, operators: 0, places: new Set<string>() };

const EDGE: Record<Level, string> = { none: '#aab4be', bronze: '#c07a45', silver: '#c3cdd5', gold: '#e9bb3e' };
const TICKET = 'M8 8 H232 V54 A16 16 0 0 0 232 86 V132 H8 V86 A16 16 0 0 0 8 54 Z';
let uniqueId = 0;

const markup = (html: string, tag: 'div' | 'span' = 'div') => el(tag, { innerHTML: html });
const picture = (name: string) => `<image href="badges/${name}.webp" x="8" y="8" width="224" height="124" preserveAspectRatio="xMidYMin slice"/>`;

/** A ticket as the app draws it: the picture inside the notched outline, greyed with a padlock if not earned. */
function ticketSvg(art: string, width: number, edge: string, locked: boolean): string {
  const id = `t${uniqueId++}`;
  const body = locked
    ? `<filter id="g${id}"><feColorMatrix type="saturate" values="0"/></filter><g filter="url(#g${id})">${art}</g><rect width="240" height="140" fill="#fff" opacity=".35"/>`
      + `<g transform="translate(16 96)"><rect x="0" y="10" width="22" height="17" rx="3" fill="#5f6d7a"/><path d="M4 10 V6 A7 7 0 0 1 18 6 V10" fill="none" stroke="#5f6d7a" stroke-width="3"/><circle cx="11" cy="18" r="2.4" fill="#fff"/></g>`
    : art;
  return `<svg width="${width}" viewBox="0 0 240 140" role="img"><clipPath id="${id}"><path d="${TICKET}"/></clipPath><g clip-path="url(#${id})">${body}</g><path d="${TICKET}" fill="none" stroke="${edge}" stroke-width="3"/></svg>`;
}

/**
 * The three medal counts the Golden Ticket works from. Until tracking exists (step 6) the page shows an example: a mixed state
 * (stations gold, distance silver, operators bronze), or one chosen with ?golden=none|bronze|silver|gold|mixed for testing,
 * or ?golden=real for the real (zero) counts.
 */
function goldenCounts() {
  const example = exampleCounts(new URLSearchParams(location.search).get('golden') ?? 'mixed');
  return { counts: example ?? { stations: COUNTS.stationsVisited, distance: COUNTS.miles, operators: COUNTS.operators }, example: !!example };
}

const LETTER: Record<Level, string> = { none: '\u2013', bronze: 'B', silver: 'S', gold: 'G' };
const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

/** The small round level marker in the corner of the Golden Ticket. */
const levelMarker = (level: Level) => `<circle cx="214" cy="26" r="12" fill="${EDGE[level]}" stroke="#fff" stroke-width="2"/>`
  + `<text x="214" y="31" font-size="13" font-weight="800" fill="#2a2a2a" text-anchor="middle" font-family="system-ui">${LETTER[level]}</text>`;

/** The clock hands, drawn over the blank clock face in the picture; they are moved each minute (see turnHands). */
function handsSvg(aspect: number): string {
  const { x, y, radius } = GOLDEN.clock;
  const cx = 8 + 224 * x;
  const cy = 8 + 224 * aspect * y;
  const r = 224 * radius;
  const { hour, minute } = clockAngles(new Date());
  const hand = (kind: string, length: number, width: number, angle: number) =>
    `<line data-hand="${kind}" data-cx="${cx}" data-cy="${cy}" x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - length}" stroke="#1d1d1d" stroke-width="${width}" stroke-linecap="round" transform="rotate(${angle} ${cx} ${cy})"/>`;
  return hand('hour', r * 0.55, r * 0.14, hour) + hand('minute', r * 0.82, r * 0.09, minute) + `<circle cx="${cx}" cy="${cy}" r="${r * 0.08}" fill="#1d1d1d"/>`;
}

let hands = 0;
/** Turns every clock hand on the page to the real time now, and again each minute. */
function turnHands() {
  const { hour, minute } = clockAngles(new Date());
  document.querySelectorAll<SVGLineElement>('line[data-hand]').forEach((line) =>
    line.setAttribute('transform', `rotate(${line.dataset.hand === 'hour' ? hour : minute} ${line.dataset.cx} ${line.dataset.cy})`));
  if (!hands) hands = window.setInterval(turnHands, 60_000);
}

/**
 * The Golden Ticket: its picture is three strips cut from the scene pictures that match each medal (left stations, middle
 * distance, right operators), its edge and corner marker turn bronze, silver or gold with its LOWEST medal, and the clock
 * in the picture shows the real time. The shared placeholder shows while the pictures load or if one is missing.
 */
function goldenButton(p: Place): HTMLElement {
  const { counts, example } = goldenCounts();
  const levels = goldenLevels(counts);
  const level = levels.ticket;
  const b = el('button', { type: 'button', className: 'ticket', ariaLabel: `${p.name}: ${level === 'none' ? 'how to unlock' : `${level} level`}` });
  let art = picture(PLACEHOLDER) + levelMarker(level);
  const holder = markup('');
  const redraw = () => { holder.innerHTML = ticketSvg(art, 170, EDGE[level], level === 'none'); };
  redraw();
  const medals = STANDS.map((s) => `${capital(s)} ${levels[s] === 'none' ? 'no medal' : levels[s]}`).join(', ');
  b.append(holder, el('div', { className: 'name' }, p.name),
    el('div', { className: 'small' }, level === 'none' ? 'No medal yet' : `${capital(level)} level`),
    el('div', { className: 'small' }, medals + (example ? ' (example)' : '')));
  assembleGolden(goldenScenes(levels)).then((made) => {
    if (!made) return;
    art = `<image href="${made.url}" x="8" y="8" width="224" height="${224 * made.aspect}" preserveAspectRatio="xMidYMin slice"/>` + handsSvg(made.aspect) + levelMarker(level);
    redraw();
    turnHands();
  });
  b.addEventListener('click', () => show(p.name, [
    markup(ticketSvg(art, 240, EDGE[level], level === 'none')),
    el('p', {}, level === 'none' ? 'Not earned yet. How to unlock:' : `${capital(level)} level. How it works:`),
    el('p', {}, p.unlock),
    el('p', { className: 'soft' }, `${medals}. The ticket is only ever as high as its lowest medal.`),
  ]));
  return b;
}

/** The number the app writes on each milestone picture. */
function milestoneArt(m: Milestone, level: Level): string {
  const n = shownNumber(m, level).toLocaleString('en-GB');
  const base = picture(m.picture);
  const text = (x: number, y: number, size: number, fill: string, content: string) =>
    `<text x="${x}" y="${y}" font-size="${size}" font-weight="800" fill="${fill}" text-anchor="middle" font-family="system-ui">${content}</text>`;
  if (m.id === 'stations') return base + text(169.7, 72.6, 12, '#1c2f6b', n);
  if (m.id === 'distance') {
    return base + `<path d="M192 110 V93 Q192 83 207 83 Q222 83 222 93 V110 Z" fill="#fdfbf4" stroke="#111" stroke-width="1.6"/>`
      + text(207, 99, 10, '#111', n) + text(207, 107, 6, '#111', 'MILES');
  }
  return base + `<path d="M92 8 V16 M148 8 V16" stroke="#111" stroke-width="1.6"/><rect x="78" y="16" width="84" height="22" rx="3" fill="#fdfbf4" stroke="#111" stroke-width="1.6"/>`
    + text(120, 31, 11, '#1c2f6b', `${n} OPERATORS`);
}

/** A totals box: a picture across the whole box, faded where the text sits. */
function tile(art: string, viewBox: string, label: string, big: string, small: string): HTMLElement {
  const box = el('div', { className: 'tile' });
  box.append(markup(`<svg class="art" viewBox="${viewBox}" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">${art}</svg><div class="fade"></div>`),
    el('span', {}, label));
  if (big) box.append(el('b', {}, big));
  if (small) box.append(el('span', { className: 'pc' }, small));
  // The wrapper div only held the markup: lift its children into the box.
  const wrapper = box.firstElementChild!;
  wrapper.replaceWith(...wrapper.childNodes);
  return box;
}

/** The units the account has saved (chosen on the settings page), miles until then. */
async function savedUnits(uid: string): Promise<Units> {
  try {
    return asUnits((await getDoc(doc(db, 'users', uid))).data()?.units);
  } catch {
    return 'miles';
  }
}

/** The page address of a group of tickets, such as #northern-ireland. */
const sectionId = (name: string) => `group-${name.toLowerCase().replace(/[^a-z]+/g, '-')}`;

const AREAS = ['The UK', 'England', 'Scotland', 'Wales', 'Northern Ireland', 'Ireland', 'Everything'];

function draw(member: Member, saved: Units) {
  let units = saved;
  let area = AREAS[0];
  const totals = el('div', { className: 'tiles' });
  const milestones = el('div', { className: 'cards' });

  const showTotals = () => {
    const distance = distanceText(COUNTS.miles, units);
    const stationsArt = `<image href="badges/totals-stations.webp" width="1983" height="793"/>`
      + `<g font-family="ui-monospace,Consolas,monospace" font-weight="700" fill="#ffb02e" text-anchor="middle"><text x="1462" y="360" font-size="76">VISITED ${COUNTS.stationsVisited}</text><text x="1462" y="462" font-size="76">PASSED  ${COUNTS.stationsPassed}</text></g>`;
    const milesArt = `<image href="badges/totals-miles.webp" width="1983" height="793"/>`
      + `<g font-family="system-ui,Segoe UI,Arial" font-weight="800" fill="#111" text-anchor="middle"><text x="1647" y="530" font-size="${units === 'km' ? 62 : 80}">${distance.number}</text><text x="1647" y="585" font-size="36">${distance.unit}</text></g>`;
    const opsArt = `<image href="badges/${operatorsPicture(COUNTS.operators)}.webp" width="2000" height="667"/>`;
    const of = area === 'Everything' ? 'everything' : area;
    totals.replaceChildren(
      tile(stationsArt, '0 0 1983 793', 'Stations', '', `${percentText(COUNTS.stationsVisited, 0)} of ${of} visited`),
      tile(milesArt, '0 0 1983 793', 'Track travelled', '', `${percentText(COUNTS.miles, 0)} of ${of}`),
      tile(opsArt, '0 0 2000 667', 'Operators used', String(COUNTS.operators), ''),
    );
  };

  const amount = (miles: number) => units === 'km' ? `${Math.round(miles * KM_PER_MILE).toLocaleString('en-GB')} km` : `${miles.toLocaleString('en-GB')} miles`;
  const count = (m: Milestone) => ({ stations: COUNTS.stationsVisited, distance: COUNTS.miles, operators: COUNTS.operators })[m.id as 'stations'] ?? 0;
  const how = (m: Milestone) => {
    const at = (n: number) => m.id === 'distance' ? amount(n) : `${n.toLocaleString('en-GB')} ${m.unit}`;
    return `Bronze at ${at(m.bronze)}, silver at ${at(m.silver)}, gold at ${at(m.gold)}.`;
  };
  const showMilestones = () => milestones.replaceChildren(...MILESTONES.map((m) => {
    const n = count(m);
    const { level, next, percent } = milestoneLevel(m, n);
    const card = el('button', { type: 'button', className: 'card ticket', ariaLabel: `${m.title}: how to unlock` });
    const progress = m.id === 'distance' ? amount(n) : `${n} so far`;
    const aim = next ? `${next[0][0].toUpperCase()}${next[0].slice(1)} at ${m.id === 'distance' ? amount(next[1]) : next[1]}.` : 'All levels earned.';
    card.append(markup(ticketSvg(milestoneArt(m, level), 210, EDGE[level], level === 'none')),
      el('div', { className: 'name' }, m.title),
      el('div', { className: 'small' }, level === 'none' ? 'No medal yet' : `${level[0].toUpperCase()}${level.slice(1)} earned`),
      el('div', { className: 'bar' }, el('i', { style: `width:${percent}%` })),
      el('div', { className: 'small' }, `${progress}. ${aim}`));
    card.addEventListener('click', () => show(m.title, [
      markup(ticketSvg(milestoneArt(m, level), 240, EDGE[level], level === 'none')),
      el('p', {}, how(m)),
      el('p', { className: 'soft' }, `${progress}.`),
    ]));
    return card;
  }));

  const placeButton = (p: Place) => {
    // Once the owner's scene pictures are in (the ticket is no longer marked placeholder), the Golden Ticket is drawn specially.
    if (p.id === GOLDEN.id && !p.placeholder) return goldenButton(p);
    const earned = COUNTS.places.has(p.id);
    const b = el('button', { type: 'button', className: 'ticket', ariaLabel: `${p.name}: ${earned ? 'earned' : 'how to unlock'}` });
    b.append(markup(ticketSvg(picture(pictureOf(p)), 170, earned ? '#fff' : EDGE.none, !earned)),
      el('div', { className: 'name' }, p.name), el('div', { className: 'small' }, earned ? 'Earned' : 'Not travelled yet'));
    b.addEventListener('click', () => show(p.name, [
      el('img', { className: earned ? 'whole' : 'whole locked', src: `badges/${pictureOf(p)}.webp`, alt: p.name }),
      el('p', {}, earned ? 'Earned.' : 'Not earned yet. How to unlock:'),
      el('p', {}, p.unlock),
      ...(p.placeholder ? [el('p', { className: 'soft' }, 'The picture for this ticket is still to come.')] : []),
    ]));
    return b;
  };

  const choose = el('select', { ariaLabel: 'Percentages of' }, ...AREAS.map((a) => el('option', { value: a }, a)));
  choose.addEventListener('change', () => { area = choose.value; showTotals(); });
  const unitButton = (value: Units, text: string) => {
    const b = el('button', { type: 'button' }, text);
    b.setAttribute('aria-pressed', String(units === value));
    b.addEventListener('click', () => {
      units = value;
      seg.querySelectorAll('button').forEach((x, i) => x.setAttribute('aria-pressed', String((i === 0) === (units === 'miles'))));
      showTotals();
      showMilestones();
    });
    return b;
  };
  const seg = el('span', { className: 'seg' }, unitButton('miles', 'Miles'), unitButton('km', 'Kilometres'));

  showTotals();
  showMilestones();
  main.replaceChildren(
    el('div', { className: 'who' },
      el('div', {}, el('b', {}, member.username), el('div', { className: 'small' }, `Joined ${member.joinedAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`)),
      el('div', { className: 'controls' }, el('label', {}, 'Percentages of', choose), el('span', {}, 'Distance in', seg))),
    el('h3', {}, 'Your totals'),
    totals,
    el('p', { className: 'small' }, 'Nothing is tracked yet, so every figure is zero. Your settings page chooses miles or kilometres; the buttons above only change this view.'),
    el('h3', {}, 'Milestones'),
    milestones,
    el('p', { className: 'small' }, 'Bronze, silver and gold show in the ticket\u2019s edge. Tap a ticket to see how to unlock it.'),
    el('h3', {}, 'Places and special badges'),
    el('nav', { className: 'jump', ariaLabel: 'Jump to a group of tickets' }, ...SECTIONS.map((s) => el('a', { href: `#${sectionId(s)}` }, `${s} (${placesIn(s).length})`))),
    ...SECTIONS.flatMap((s) => [el('h4', { id: sectionId(s) }, s), el('div', { className: 'grid' }, ...placesIn(s).map(placeButton))]),
    el('p', { className: 'small' }, 'Earned badges are in colour. Unearned ones are grey with a padlock; tap one to see how to unlock it. A badge stays earned when a new station opens.'),
  );
}

onAuthStateChanged(auth, async (user) => {
  if (!user) return location.replace('./');
  try {
    const member = await getMember(db, user.uid);
    if (!member) return location.replace('./');
    localStorage.setItem('signedIn', '1');
    if (member.theme && remembersMode()) { storeMode(member.theme); document.documentElement.dataset.mode = member.theme; }
    draw(member, await savedUnits(user.uid));
  } catch (error) {
    main.replaceChildren(el('p', { className: 'error' }, message(error)));
  }
});
