// Your own account: light or dark, two-step sign-in, signing out and deleting.
import { deleteUser, onAuthStateChanged, type User } from 'firebase/auth';
import { getMember, removeMember, saveOpening, saveTheme, saveUnits, type Member, type Theme, type Units } from '../../src/accounts/data.ts';
import { OPENING_SWITCHES, SWITCHES, type Opening, type OpeningId } from '../../src/map/layers.ts';
import { button, complaint, el, show } from './account/dialog.ts';
import { auth, db, message } from './account/firebase.ts';
import { readMode, storeMode } from './memory.ts';
import { hasTwoStep, setUpTwoStep, turnOffTwoStep } from './account/two-step.ts';
import { signInMethods } from './account/sign-in-methods.ts';
import { devGate } from './account/dev-gate.ts';
import './offline.ts';

await devGate();
const main = document.getElementById('settings')!;
const says = complaint();
let deleting = false;

function apply(theme: Theme) {
  storeMode(theme);
  document.documentElement.dataset.mode = theme;
}
apply(readMode());

function askDelete(user: User, member: Member) {
  const asks = complaint();
  show('Delete your account?', [
    el('p', {}, 'Everything held about you is erased at once, and this cannot be undone. Your username stays reserved.'),
    asks.line,
    button('Delete for good', async () => {
      // Removing the sign-in needs a recent one, so check before erasing anything.
      if (Date.now() - Date.parse(user.metadata.lastSignInTime ?? '') > 5 * 60 * 1000) {
        throw Object.assign(new Error(), { code: 'auth/requires-recent-login' });
      }
      localStorage.removeItem('signedIn');
      deleting = true;
      await removeMember(db, member);
      await deleteUser(user);
      main.replaceChildren(el('p', {}, 'Your account has been erased.'));
      show('Account deleted', [el('p', {}, 'Your account has been erased.')]);
    }, asks, 'danger'),
  ]);
}

// What each switch is called on this page, and a line of help where it needs one.
const OPENING_TEXT: Record<OpeningId, [label: string, help?: string]> = {
  heritage: ['Heritage railways', 'Drawn at half width'],
  disused: ['Disused lines', 'Former railways, drawn in a lighter grey'],
  removed: ['Removed lines'],
  metro: ['Metro and light rail'],
  tram: ['Trams'],
  construction: ['Under construction and yet to open', 'Stations yet to open are drawn as a dashed ring'],
  closed: ['Closed stations'],
};

function draw(user: User, member: Member) {
  // What the map shows when it opens: the usual starting point, then what this person chose.
  const opening: Opening = Object.fromEntries(OPENING_SWITCHES.map((id) =>
    [id, member.opening?.[id] ?? SWITCHES.find((s) => s.id === id)!.on]));
  const startsOn = (id: OpeningId) => {
    const [label, help] = OPENING_TEXT[id];
    const box = el('input', { type: 'checkbox', checked: !!opening[id] });
    box.addEventListener('change', () => {
      opening[id] = box.checked;
      member.opening = { ...opening };
      says.line.textContent = '';
      saveOpening(db, user.uid, opening).catch((error) => { says.line.textContent = message(error); });
    });
    return el('label', { className: 'choice' }, box, help ? el('span', {}, label, el('small', { className: 'soft' }, ` · ${help}`)) : label);
  };
  const theme = (value: Theme, label: string) => {
    const radio = el('input', { type: 'radio', name: 'theme', checked: document.documentElement.dataset.mode === value });
    radio.addEventListener('change', () => {
      apply(value);
      says.line.textContent = '';
      saveTheme(db, user.uid, value).catch((error) => { says.line.textContent = message(error); });
    });
    return el('label', { className: 'choice' }, radio, label);
  };
  const units = (value: Units, label: string) => {
    const radio = el('input', { type: 'radio', name: 'units', checked: (member.units ?? 'miles') === value });
    radio.addEventListener('change', () => {
      member.units = value;
      says.line.textContent = '';
      saveUnits(db, user.uid, value).catch((error) => { says.line.textContent = message(error); });
    });
    return el('label', { className: 'choice' }, radio, label);
  };
  const on = hasTwoStep(user);
  main.replaceChildren(
    el('h2', {}, member.username),
    el('p', { className: 'soft' }, user.email ?? ''),
    el('h2', {}, 'Light or dark'),
    theme('light', 'Light'),
    theme('dark', 'Dark'),
    el('h2', {}, 'Distance'),
    el('p', { className: 'soft' }, 'How your profile shows distance travelled.'),
    units('miles', 'Miles'),
    units('km', 'Kilometres'),
    el('p', {}, el('a', { href: 'profile' }, 'Go to your profile')),
    el('h2', {}, 'Map: what is on when the map opens'),
    el('p', { className: 'soft' }, 'Switches on the map itself last until you close it.'),
    ...OPENING_SWITCHES.map(startsOn),
    ...signInMethods(user, () => draw(user, member)),
    el('h2', {}, 'Two-step sign-in'),
    el('p', {}, `Two-step sign-in is ${on ? 'on' : 'off'}.`),
    on
      ? button('Turn off two-step sign-in', async () => { await turnOffTwoStep(user); draw(user, member); }, says)
      : button('Set up two-step sign-in', () => setUpTwoStep(user, () => location.reload()), says),
    el('h2', {}, 'Account'),
    // The map then says that you have been signed out.
    button('Sign out', () => auth.signOut(), says),
    button('Delete my account', async () => askDelete(user, member), says, 'danger'),
    says.line,
    el('p', {}, el('a', { href: 'privacy' }, 'Privacy note')),
  );
}

onAuthStateChanged(auth, async (user) => {
  if (deleting) return;
  if (!user) return location.replace('./');
  try {
    const member = await getMember(db, user.uid);
    // The map sorts out an account that has gone.
    if (!member) return location.replace('./');
    localStorage.setItem('signedIn', '1');
    if (member.theme) apply(member.theme);
    draw(user, member);
  } catch (error) {
    main.replaceChildren(el('p', { className: 'error' }, message(error)));
  }
});
