// Your profile: totals, milestone tickets and place badges. There is no tracking yet (step 6), so every
// figure is zero and every ticket is greyed; the page is laid out and ready for the figures.
import { doc, getDoc } from 'firebase/firestore/lite';
import { onAuthStateChanged } from 'firebase/auth';
import { getMember, saveUnits, type Member } from '../../src/accounts/data.ts';
import {
  asUnits, isEarned, PLACES, distanceText, KM_PER_MILE, milestoneLevel, MILESTONES, operatorsPicture, percentText, pictureOf, PLACEHOLDER, placesIn, SECTIONS, shownNumber,
  type Level, type Milestone, type Place, type Units,
} from '../../src/profile/badges.ts';
import { clockAngles, exampleCounts, GOLDEN, goldenLevels, goldenExtras, goldenProgress, goldenScenes, STANDS } from '../../src/profile/golden.ts';
import { assembleGolden } from './golden.ts';
import { el, show as showDialog } from './account/dialog.ts';
import { auth, db, message } from './account/firebase.ts';
import { readMode, remembersMode, storeMode } from './memory.ts';
import { devGate } from './account/dev-gate.ts';
import './offline.ts';

await devGate();
const main = document.getElementById('profile')!;
document.documentElement.dataset.mode = readMode();

/** What tracking will fill in. Until step 6 everything is zero. */
const COUNTS = { stationsVisited: 0, stationsPassed: 0, miles: 0, operators: 0, places: new Set<string>() };

const EDGE: Record<Level, string> = { none: '#aab4be', bronze: '#c07a45', silver: '#c3cdd5', gold: '#e9bb3e' };
// The ticket outline: a notch in each side, with every corner softly rounded (small curves where the notch meets the edge and at the four corners).
const TICKET = 'M14 8 H226 Q232 8 232 14 V49 Q232 54 227.06 54.78 A16 16 0 0 0 227.06 85.22 Q232 86 232 91 V126 Q232 132 226 132 H14 Q8 132 8 126 V91 Q8 86 12.94 85.22 A16 16 0 0 0 12.94 54.78 Q8 54 8 49 V14 Q8 8 14 8 Z';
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
  // The picture is cut with a mask (softer than a clip, so no stair-steps along the curves) and the edge is one clean line.
  return `<svg width="${width}" viewBox="0 0 240 140" role="img"><mask id="${id}"><path d="${TICKET}" fill="#fff" stroke="#fff" stroke-width="0.6"/></mask><g mask="url(#${id})">${body}</g>`
    + `<path d="${TICKET}" fill="none" stroke="${edge}" stroke-width="3" stroke-linejoin="round"/></svg>`;
}

/**
 * The three medal counts the Golden Ticket works from. Until tracking exists (step 6) the page shows an example: a random level for each medal on every reload (so every picture can be seen), or one chosen with
 * ?golden=none|bronze|silver|gold|mixed|random for testing,
 * or ?golden=real for the real (zero) counts.
 */
function goldenCounts() {
  const example = exampleCounts(new URLSearchParams(location.search).get('golden') ?? 'random');
  return { counts: example ?? { stations: COUNTS.stationsVisited, distance: COUNTS.miles, operators: COUNTS.operators }, example: !!example };
}

/** Opens a ticket in the big, centred pop-up. */
const show: typeof showDialog = (title, parts, onClose) => {
  showDialog(title, parts, onClose);
  document.querySelector('dialog.account')?.classList.add('wide');
};

const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

/** The clock hands: small pictures in the scene's style (made by scripts/make-clock-hands.mjs), each with its pivot at its centre. */
const HANDS = { minute: { w: 27, h: 240 }, hour: { w: 27, h: 142 }, cap: { w: 23, h: 23 } };

/** The clock hands, drawn over the blank clock face in the picture; they are moved each minute (see turnHands). */
function handsSvg(aspect: number): string {
  const { x, y, radius } = GOLDEN.clock;
  const cx = 8 + 224 * x;
  const cy = 8 + 224 * aspect * y;
  const unit = (224 * radius * 0.8) / 120;                 // the minute hand's half length is 120 picture pixels and reaches 0.8 of the clock radius
  const { hour, minute } = clockAngles(new Date());
  const piece = (name: 'minute' | 'hour' | 'cap', angle: number) => {
    const w = HANDS[name].w * unit, h = HANDS[name].h * unit;
    const turn = name === 'cap' ? '' : ` data-hand="${name}" data-cx="${cx}" data-cy="${cy}" transform="rotate(${angle} ${cx} ${cy})"`;
    return `<image href="badges/clock-${name}.png" x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}"${turn}/>`;
  };
  return piece('hour', hour) + piece('minute', minute) + piece('cap', 0);
}

let hands = 0;
/** Turns every clock hand on the page to the real time now, and again each minute. */
function turnHands() {
  const { hour, minute } = clockAngles(new Date());
  document.querySelectorAll<SVGImageElement>('image[data-hand]').forEach((hand) =>
    hand.setAttribute('transform', `rotate(${hand.dataset.hand === 'hour' ? hour : minute} ${hand.dataset.cx} ${hand.dataset.cy})`));
  if (!hands) hands = window.setInterval(turnHands, 60_000);
}

/**
 * The Golden Ticket: its picture is three strips cut from the scene pictures that match each medal (left stations, middle
 * distance, right operators), its edge turns bronze, silver or gold with its LOWEST medal, and the clock
 * in the picture shows the real time. The shared placeholder shows while the pictures load or if one is missing.
 */
function goldenButton(p: Place): HTMLElement {
  const { counts, example } = goldenCounts();
  const levels = goldenLevels(counts);
  const level = levels.ticket;
  const b = el('button', { type: 'button', className: 'card ticket', ariaLabel: `${p.name}: ${level === 'none' ? 'how to unlock' : `${level} level`}` });
  const progress = goldenProgress(levels);
  let art = picture(PLACEHOLDER);
  const holder = markup('');
  const redraw = () => { holder.innerHTML = ticketSvg(art, 480, EDGE[level], level === 'none'); };
  redraw();
  const medals = STANDS.map((s) => `${capital(s)} ${levels[s] === 'none' ? 'no medal' : levels[s]}`).join(', ');
  b.append(holder, el('div', { className: 'name' }, p.name),
    el('div', { className: 'small' }, level === 'none' ? 'No medal yet' : `${capital(level)} earned`),
    el('div', { className: 'bar' }, el('i', { style: `width:${progress ? progress.percent : 100}%` })),
    el('div', { className: 'small' }, (progress ? `${progress.have} of 3 medals at ${progress.next}. ` : 'All levels earned. ') + medals + (example ? ' (example)' : '')));
  assembleGolden(goldenScenes(levels), goldenExtras(level)).then((made) => {
    if (!made) return;
    art = `<image href="${made.url}" x="8" y="8" width="224" height="${224 * made.aspect}" preserveAspectRatio="xMidYMin slice"/>` + handsSvg(made.aspect);
    redraw();
    turnHands();
  });
  b.addEventListener('click', () => show(p.name, [
    markup(ticketSvg(art, 900, EDGE[level], level === 'none')),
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

/** The tickets in a group on the page: the Golden Ticket is shown with the milestones instead. */
/** Every ticket counted once (a capital listed twice counts once): how many are earned, with a bar. */
function totalBar() {
  const total = PLACES.length, earned = PLACES.filter((p) => isEarned(p, COUNTS.places)).length;
  const percent = total ? Math.round((earned / total) * 100) : 0;
  return el('div', { className: 'total-badges' },
    el('div', { className: 'row' }, el('b', {}, 'All badges'), el('span', {}, `${earned} of ${total} earned (${percent}%)`)),
    el('div', { className: 'bar', role: 'progressbar', ariaLabel: 'Badges earned', ariaValueMin: '0', ariaValueMax: String(total), ariaValueNow: String(earned) }, el('i', { style: `width:${percent}%` })));
}

const shownIn = (section: string) => placesIn(section).filter((p) => p.id !== GOLDEN.id);

const AREAS = ['The UK', 'England', 'Scotland', 'Wales', 'Northern Ireland', 'Ireland', 'Everything'];

function draw(member: Member, saved: Units) {
  let units = saved;
  let area = AREAS[0];
  const totals = el('div', { className: 'tiles' });
  const milestones = el('div', { className: 'cards' });
  // The Golden Ticket sits on its own row below the three main tickets, drawn like them.
  const goldenRow = el('div', { className: 'cards golden-row' });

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
    card.append(markup(ticketSvg(milestoneArt(m, level), 340, EDGE[level], level === 'none')),
      el('div', { className: 'name' }, m.title),
      el('div', { className: 'small' }, level === 'none' ? 'No medal yet' : `${level[0].toUpperCase()}${level.slice(1)} earned`),
      el('div', { className: 'bar' }, el('i', { style: `width:${percent}%` })),
      el('div', { className: 'small' }, `${progress}. ${aim}`));
    card.addEventListener('click', () => show(m.title, [
      markup(ticketSvg(milestoneArt(m, level), 900, EDGE[level], level === 'none')),
      el('p', {}, how(m)),
      el('p', { className: 'soft' }, `${progress}.`),
    ]));
    return card;
  }));
  const showGolden = () => goldenRow.replaceChildren(...PLACES.filter((p) => p.id === GOLDEN.id).map(placeButton));

  const placeButton = (p: Place) => {
    // Once the owner's scene pictures are in (the ticket is no longer marked placeholder), the Golden Ticket is drawn specially.
    if (p.id === GOLDEN.id) return goldenButton(p);
    const earned = isEarned(p, COUNTS.places);
    const b = el('button', { type: 'button', className: 'ticket', ariaLabel: `${p.name}: ${earned ? 'earned' : 'how to unlock'}` });
    b.append(markup(ticketSvg(picture(pictureOf(p)), 260, earned ? '#fff' : EDGE.none, !earned)),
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
  const says = el('p', { className: 'error', role: 'alert' });
  const unitButton = (value: Units, text: string) => {
    const b = el('button', { type: 'button' }, text);
    b.setAttribute('aria-pressed', String(units === value));
    b.addEventListener('click', () => {
      units = value;
      seg.querySelectorAll('button').forEach((x, i) => x.setAttribute('aria-pressed', String((i === 0) === (units === 'miles'))));
      showTotals();
      showMilestones();
      // Saved to the account, so the settings page and the next visit show the same choice.
      says.textContent = '';
      saveUnits(db, member.uid, value).catch((error) => { says.textContent = message(error); });
    });
    return b;
  };
  const seg = el('span', { className: 'seg' }, unitButton('miles', 'Miles'), unitButton('km', 'Kilometres'));

  showTotals();
  showMilestones();
  showGolden();
  main.replaceChildren(
    el('div', { className: 'who' },
      el('div', {}, el('b', {}, member.username), el('div', { className: 'small' }, `Joined ${member.joinedAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`)),
      el('div', { className: 'controls' }, el('label', {}, 'Percentages of', choose), el('span', {}, 'Distance in', seg))),
    el('h3', {}, 'Your totals'),
    totals,
    el('p', { className: 'small' }, 'Nothing is tracked yet, so every figure is zero. The miles or kilometres choice above is saved to your account (you can also change it on your settings page).'),
    says,
    el('h3', {}, 'Milestones'),
    milestones,
    goldenRow,
    el('p', { className: 'small' }, 'Bronze, silver and gold show in the ticket\u2019s edge. Tap a ticket to see how to unlock it.'),
    el('h3', {}, 'Places and special badges'),
    totalBar(),
    el('nav', { className: 'jump', ariaLabel: 'Jump to a group of tickets' }, ...SECTIONS.map((s) => el('a', { href: `#${sectionId(s)}` }, `${s} (${shownIn(s).length})`))),
    ...SECTIONS.flatMap((s) => [el('h4', { id: sectionId(s) }, s),
      shownIn(s).length ? el('div', { className: 'grid' }, ...shownIn(s).map(placeButton)) : el('p', { className: 'soft' }, 'No tickets here yet.')]),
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
